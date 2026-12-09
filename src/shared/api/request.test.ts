import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));

import { request } from "@/shared/api/request";

function jsonResponse(status: number, body: unknown = {}): Response {
  return new Response(JSON.stringify(body), { status });
}

const storage = new Map<string, string>();
const fetchMock = vi.fn<typeof fetch>();
const assignMock = vi.fn();

beforeEach(() => {
  storage.clear();
  storage.set("token", "old-access-token");
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  vi.stubGlobal("window", { location: { assign: assignMock } });
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  assignMock.mockReset();
});

function authorizationOf(call: number): string | undefined {
  const init = fetchMock.mock.calls[call]?.[1];
  return (init?.headers as Record<string, string> | undefined)?.Authorization;
}

describe("request", () => {
  it("sends the token and returns the answer when it is not a 401", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, []));

    const response = await request("/patients");

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(authorizationOf(0)).toBe("Bearer old-access-token");
  });

  it("renews the access token on a 401 and repeats the request with it", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401))
      .mockResolvedValueOnce(jsonResponse(200, { token: "new-access-token" }))
      .mockResolvedValueOnce(jsonResponse(200, []));

    const response = await request("/patients");

    expect(response.status).toBe(200);
    expect(fetchMock.mock.calls[1]?.[0]).toBe("http://api.test/auth/refresh");
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({
      method: "POST",
      credentials: "include",
    });
    expect(authorizationOf(2)).toBe("Bearer new-access-token");
    expect(storage.get("token")).toBe("new-access-token");
    expect(assignMock).not.toHaveBeenCalled();
  });

  it("sends the user to the login and forgets the token when the refresh fails", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401))
      .mockResolvedValueOnce(jsonResponse(401, { error: "Session expired" }));

    await request("/patients");

    expect(storage.has("token")).toBe(false);
    expect(assignMock).toHaveBeenCalledWith("/login");
  });

  it("does not loop when the new token also gets a 401", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401))
      .mockResolvedValueOnce(jsonResponse(200, { token: "new-access-token" }))
      .mockResolvedValueOnce(jsonResponse(401));

    await request("/patients");

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(assignMock).toHaveBeenCalledWith("/login");
  });

  it("treats a refresh answer without a token as a failed refresh", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401))
      .mockResolvedValueOnce(jsonResponse(200, { somethingElse: true }));

    await request("/patients");

    expect(assignMock).toHaveBeenCalledWith("/login");
  });

  it("asks for one refresh only when two requests get a 401 at once", async () => {
    fetchMock.mockImplementation(async (url, init) => {
      if (url === "http://api.test/auth/refresh") {
        return jsonResponse(200, { token: "new-access-token" });
      }
      const headers = init?.headers as Record<string, string>;
      return headers.Authorization === "Bearer new-access-token"
        ? jsonResponse(200, [])
        : jsonResponse(401);
    });

    const [patients, appointments] = await Promise.all([
      request("/patients"),
      request("/appointments"),
    ]);

    const refreshCalls = fetchMock.mock.calls.filter(
      ([url]) => url === "http://api.test/auth/refresh",
    );
    expect(refreshCalls).toHaveLength(1);
    expect(patients.status).toBe(200);
    expect(appointments.status).toBe(200);
  });
});
