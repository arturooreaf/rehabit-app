import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { request, setUnauthorizedHandler } from "@/shared/api/request";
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

function sentHeaders(callIndex: number): Record<string, string> | undefined {
  const init = fetchMock.mock.calls[callIndex]?.[1];
  return init?.headers as Record<string, string> | undefined;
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
    expect(fetchMock).toHaveBeenCalledWith("http://api.test/patients", {
      headers: { Authorization: "Bearer old-access" },
    });
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("sends no Authorization header when there is no saved token", async () => {
    storage.clear();
    fetchMock.mockResolvedValue(status(200));

    await request("/patients");

    expect(sentHeaders(0)).toEqual({});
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
    expect(sentHeaders(1)).toEqual({ Authorization: "Bearer new-access" });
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
    expect(sentHeaders(1)).toEqual({ Authorization: "Bearer new-access" });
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
