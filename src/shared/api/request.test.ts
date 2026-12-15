import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { request } from "@/shared/api/request";
import { refreshAccessToken } from "@/shared/api/refresh-access-token";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));
vi.mock("@/shared/api/refresh-access-token", () => ({
  refreshAccessToken: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
const refreshMock = vi.mocked(refreshAccessToken);
const assignMock = vi.fn();
let storage: Map<string, string>;

function status(code: number): Response {
  return new Response(null, { status: code });
}

function sentToken(callIndex: number): string | undefined {
  const init = fetchMock.mock.calls[callIndex]?.[1];
  const headers = init?.headers as Record<string, string> | undefined;
  return headers?.Authorization;
}

beforeEach(() => {
  storage = new Map([["token", "old-access"]]);
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  vi.stubGlobal("window", { location: { assign: assignMock } });
});

afterEach(() => {
  fetchMock.mockReset();
  refreshMock.mockReset();
  assignMock.mockReset();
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

  it("does not refresh on errors other than 401", async () => {
    fetchMock.mockResolvedValue(status(500));

    const response = await request("/patients");

    expect(response.status).toBe(500);
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("an expired token is renewed and the request repeated with the new one", async () => {
    fetchMock.mockResolvedValueOnce(status(401)).mockResolvedValueOnce(status(200));
    refreshMock.mockResolvedValue("new-access");

    const response = await request("/patients");

    expect(response.status).toBe(200);
    expect(sentToken(1)).toBe("Bearer new-access");
    expect(refreshMock).toHaveBeenCalledWith("old-access");
    expect(assignMock).not.toHaveBeenCalled();
  });

  it("goes to login when the session cannot be renewed", async () => {
    fetchMock.mockResolvedValue(status(401));
    refreshMock.mockResolvedValue(null);

    await request("/patients");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(storage.has("token")).toBe(false);
    expect(assignMock).toHaveBeenCalledWith("/login");
  });

  it("refreshes only once when the repeated request is also refused", async () => {
    fetchMock.mockResolvedValue(status(401));
    refreshMock.mockResolvedValue("new-access");

    await request("/patients");

    expect(refreshMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(storage.has("token")).toBe(false);
    expect(assignMock).toHaveBeenCalledWith("/login");
  });

  it("tries to refresh even when there is no saved token", async () => {
    storage.clear();
    fetchMock.mockResolvedValueOnce(status(401)).mockResolvedValueOnce(status(200));
    refreshMock.mockResolvedValue("new-access");

    const response = await request("/patients");

    expect(response.status).toBe(200);
    expect(sentToken(1)).toBe("Bearer new-access");
  });
});
