import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { request, setUnauthorizedHandler } from "@/shared/api/request";
import { clearToken, getToken } from "@/shared/auth/token-storage";

// request and the real refresh together, to check how they share the session

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));

const fetchMock = vi.fn<typeof fetch>();
const unauthorizedMock = vi.fn();
let storage: Map<string, string>;
let answerRefresh: (response: Response) => void;

function isRefresh(url: string | URL | Request): boolean {
  return String(url).endsWith("/auth/refresh");
}

function authorizationOf(init: RequestInit | undefined): string | undefined {
  const headers = init?.headers as Record<string, string> | undefined;
  return headers?.Authorization;
}

beforeEach(() => {
  storage = new Map([["token", "old-access"]]);
  answerRefresh = () => {};
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockImplementation((url, init) => {
    if (isRefresh(url)) {
      return new Promise((resolve) => {
        answerRefresh = resolve;
      });
    }
    const isFresh = authorizationOf(init) === "Bearer new-access";
    return Promise.resolve(new Response(null, { status: isFresh ? 200 : 401 }));
  });
  setUnauthorizedHandler(unauthorizedMock);
});

afterEach(() => {
  fetchMock.mockReset();
  unauthorizedMock.mockReset();
  vi.unstubAllGlobals();
});

function refreshCalls(): number {
  return fetchMock.mock.calls.filter(([url]) => isRefresh(url)).length;
}

describe("request with the real refresh", () => {
  it("three requests refused at once share one refresh", async () => {
    const pending = Promise.all([request("/patients"), request("/patients"), request("/patients")]);
    await vi.waitFor(() => expect(refreshCalls()).toBe(1));
    answerRefresh(new Response(JSON.stringify({ token: "new-access" }), { status: 200 }));

    const responses = await pending;

    expect(responses.map((response) => response.status)).toEqual([200, 200, 200]);
    expect(refreshCalls()).toBe(1);
    expect(getToken()).toBe("new-access");
  });

  it("a logout during the refresh does not bring the token back", async () => {
    const pending = request("/patients");
    await vi.waitFor(() => expect(refreshCalls()).toBe(1));
    clearToken();
    answerRefresh(new Response(JSON.stringify({ token: "new-access" }), { status: 200 }));

    const response = await pending;

    expect(response.status).toBe(401);
    expect(getToken()).toBeNull();
    expect(unauthorizedMock).not.toHaveBeenCalled();
  });
});
