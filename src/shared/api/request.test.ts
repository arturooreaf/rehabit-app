import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError } from "@/shared/api/api-error";
import { request, requestJson, setUnauthorizedHandler } from "@/shared/api/request";
import { refreshAccessToken } from "@/shared/api/refresh-access-token";
import {
  clearToken,
  getSessionEpoch,
  saveRefreshedToken,
  setToken,
} from "@/shared/auth/token-storage";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));
vi.mock("@/shared/api/refresh-access-token", () => ({
  refreshAccessToken: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
const refreshMock = vi.mocked(refreshAccessToken);
const unauthorizedMock = vi.fn();
let storage: Map<string, string>;

function status(code: number): Response {
  return new Response(null, { status: code });
}

function jsonResponse(code: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status: code });
}

function sentInit(callIndex: number): RequestInit {
  const init = fetchMock.mock.calls[callIndex]?.[1];
  if (init === undefined) {
    throw new Error(`fetch call ${callIndex} sent no options`);
  }
  return init;
}

function sentHeader(callIndex: number, name: string): string | null {
  return new Headers(sentInit(callIndex).headers).get(name);
}

// The real refresh saves what it gets; the mock does the same so the
// storage looks like it would after a real renewal
function refreshTo(token: string | null): void {
  refreshMock.mockImplementation(async () => {
    if (token !== null) {
      saveRefreshedToken(token, getSessionEpoch());
    }
    return token;
  });
}

beforeEach(() => {
  storage = new Map([["token", "old-access"]]);
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  setUnauthorizedHandler(unauthorizedMock);
});

afterEach(() => {
  fetchMock.mockReset();
  refreshMock.mockReset();
  unauthorizedMock.mockReset();
  vi.unstubAllGlobals();
});

describe("request", () => {
  it("sends the saved token and returns the answer", async () => {
    fetchMock.mockResolvedValue(status(200));

    const response = await request("/patients");

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith("http://api.test/patients", expect.any(Object));
    expect(sentHeader(0, "Authorization")).toBe("Bearer old-access");
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("sends no Authorization header when there is no saved token", async () => {
    storage.clear();
    fetchMock.mockResolvedValue(status(200));

    await request("/patients");

    expect(sentHeader(0, "Authorization")).toBeNull();
  });

  it("does not refresh on errors other than 401", async () => {
    fetchMock.mockResolvedValue(status(500));

    const response = await request("/patients");

    expect(response.status).toBe(500);
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("an expired token is renewed and the request repeated with the new one", async () => {
    fetchMock.mockResolvedValueOnce(status(401)).mockResolvedValueOnce(status(200));
    refreshTo("new-access");

    const response = await request("/patients");

    expect(response.status).toBe(200);
    expect(refreshMock).toHaveBeenCalledWith("old-access");
    expect(sentHeader(1, "Authorization")).toBe("Bearer new-access");
    expect(unauthorizedMock).not.toHaveBeenCalled();
  });

  it("a repeated request that fails with 500 is returned as it is", async () => {
    fetchMock.mockResolvedValueOnce(status(401)).mockResolvedValueOnce(status(500));
    refreshTo("new-access");

    const response = await request("/patients");

    expect(response.status).toBe(500);
    expect(storage.get("token")).toBe("new-access");
    expect(unauthorizedMock).not.toHaveBeenCalled();
  });

  it("ends the session when it cannot be renewed", async () => {
    fetchMock.mockResolvedValue(status(401));
    refreshTo(null);

    const response = await request("/patients");

    expect(response.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(storage.has("token")).toBe(false);
    expect(unauthorizedMock).toHaveBeenCalledTimes(1);
  });

  it("refreshes only once when the repeated request is also refused", async () => {
    fetchMock.mockResolvedValue(status(401));
    refreshTo("new-access");

    await request("/patients");

    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(storage.has("token")).toBe(false);
    expect(unauthorizedMock).toHaveBeenCalledTimes(1);
  });

  it("tries to refresh even when there is no saved token", async () => {
    storage.clear();
    fetchMock.mockResolvedValueOnce(status(401)).mockResolvedValueOnce(status(200));
    refreshTo("new-access");

    const response = await request("/patients");

    expect(response.status).toBe(200);
    expect(refreshMock).toHaveBeenCalledWith(null);
    expect(sentHeader(1, "Authorization")).toBe("Bearer new-access");
  });

  it("a login that happens while the refresh fails is not cleared", async () => {
    fetchMock.mockResolvedValue(status(401));
    refreshMock.mockImplementation(async () => {
      clearToken();
      setToken("login-access");
      return null;
    });

    await request("/patients");

    expect(storage.get("token")).toBe("login-access");
    expect(unauthorizedMock).not.toHaveBeenCalled();
  });
});

describe("request options", () => {
  it("sends the method and the body as json", async () => {
    fetchMock.mockResolvedValue(status(201));

    await request("/patients", { method: "POST", body: { name: "Lucía Ferrer", age: 34 } });

    expect(sentInit(0).method).toBe("POST");
    expect(sentInit(0).body).toBe('{"name":"Lucía Ferrer","age":34}');
    expect(sentHeader(0, "Content-Type")).toBe("application/json");
  });

  it("sends no body nor Content-Type when there is no body", async () => {
    fetchMock.mockResolvedValue(status(200));

    await request("/patients");

    expect(sentInit(0).body).toBeUndefined();
    expect(sentHeader(0, "Content-Type")).toBeNull();
  });

  it("keeps the caller's headers next to the token", async () => {
    fetchMock.mockResolvedValue(status(200));

    await request("/patients", {
      body: { name: "Lucía Ferrer" },
      headers: { Accept: "application/json", "Content-Type": "application/merge-patch+json" },
    });

    expect(sentHeader(0, "Accept")).toBe("application/json");
    expect(sentHeader(0, "Content-Type")).toBe("application/merge-patch+json");
    expect(sentHeader(0, "Authorization")).toBe("Bearer old-access");
  });

  it("repeats the request with the same method, body and signal after a refresh", async () => {
    fetchMock.mockResolvedValueOnce(status(401)).mockResolvedValueOnce(status(200));
    refreshTo("new-access");
    const controller = new AbortController();

    await request("/patients", { method: "PUT", body: { age: 35 }, signal: controller.signal });

    expect(sentInit(1).method).toBe("PUT");
    expect(sentInit(1).body).toBe('{"age":35}');
    expect(sentInit(1).signal).toBe(controller.signal);
    expect(sentHeader(1, "Content-Type")).toBe("application/json");
  });

  it("an aborted request rejects without refreshing", async () => {
    fetchMock.mockRejectedValue(new DOMException("The operation was aborted", "AbortError"));
    const controller = new AbortController();
    controller.abort();

    await expect(request("/patients", { signal: controller.signal })).rejects.toThrow("aborted");
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("without auth sends no token and passes credentials through", async () => {
    fetchMock.mockResolvedValue(status(200));

    await request("/auth/login", { method: "POST", auth: false, credentials: "include" });

    expect(sentHeader(0, "Authorization")).toBeNull();
    expect(sentInit(0).credentials).toBe("include");
    expect(sentInit(0)).not.toHaveProperty("auth");
  });

  it("without auth a 401 is returned as it is and does not end the session", async () => {
    fetchMock.mockResolvedValue(status(401));

    const response = await request("/auth/login", { method: "POST", auth: false });

    expect(response.status).toBe(401);
    expect(refreshMock).not.toHaveBeenCalled();
    expect(storage.get("token")).toBe("old-access");
    expect(unauthorizedMock).not.toHaveBeenCalled();
  });
});

describe("requestJson", () => {
  const PatientNameSchema = z.object({ name: z.string() });

  it("returns the body parsed by the schema", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { name: "Lucía Ferrer", extra: true }));

    await expect(requestJson("/patients/1", PatientNameSchema)).resolves.toEqual({
      name: "Lucía Ferrer",
    });
  });

  it("throws an ApiError with the code and message of a failed response", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(404, { code: "PATIENT_NOT_FOUND", message: "Patient not found" }),
    );

    const failure = requestJson("/patients/99", PatientNameSchema);

    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({
      status: 404,
      code: "PATIENT_NOT_FOUND",
      message: "Patient not found",
    });
  });

  it("throws an ApiError instead of a json error when an ended session has no body", async () => {
    fetchMock.mockResolvedValue(status(401));
    refreshTo(null);

    await expect(requestJson("/patients", PatientNameSchema)).rejects.toMatchObject({
      status: 401,
    });
    expect(unauthorizedMock).toHaveBeenCalledTimes(1);
  });

  it("rejects a body with an unexpected shape", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { name: 7 }));

    await expect(requestJson("/patients/1", PatientNameSchema)).rejects.toBeInstanceOf(z.ZodError);
  });
});
