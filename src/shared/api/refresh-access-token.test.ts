import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { refreshAccessToken } from "@/shared/api/refresh-access-token";
import {
  clearToken,
  getToken,
  saveRefreshedToken,
  getSessionEpoch,
  setToken,
} from "@/shared/auth/token-storage";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));

const fetchMock = vi.fn<typeof fetch>();
let storage: Map<string, string>;

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

beforeEach(() => {
  storage = new Map([["token", "old-access"]]);
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("refreshAccessToken", () => {
  it("returns and saves the new access token and sends the refresh cookie", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { token: "new-access" }));

    await expect(refreshAccessToken("old-access")).resolves.toBe("new-access");
    expect(getToken()).toBe("new-access");
    expect(fetchMock).toHaveBeenCalledWith("http://api.test/auth/refresh", {
      method: "POST",
      credentials: "include",
    });
  });

  it("restores a session when there is no saved token", async () => {
    storage.clear();
    fetchMock.mockResolvedValue(jsonResponse(200, { token: "new-access" }));

    await expect(refreshAccessToken(null)).resolves.toBe("new-access");
    expect(getToken()).toBe("new-access");
  });

  it("returns null when the session has ended", async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { error: "Session expired" }));

    await expect(refreshAccessToken("old-access")).resolves.toBeNull();
    expect(getToken()).toBe("old-access");
  });

  it("returns null when the api answers without a token", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { somethingElse: true }));

    await expect(refreshAccessToken("old-access")).resolves.toBeNull();
  });

  it("returns null when the network fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(refreshAccessToken("old-access")).resolves.toBeNull();
  });

  it("two refreshes at once share a single call to the api", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { token: "new-access" }));

    const [first, second] = await Promise.all([
      refreshAccessToken("old-access"),
      refreshAccessToken("old-access"),
    ]);

    expect(first).toBe("new-access");
    expect(second).toBe("new-access");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("a later refresh of the renewed token calls the api again", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { token: "new-access" }))
      .mockResolvedValueOnce(jsonResponse(200, { token: "newer-access" }));

    await refreshAccessToken("old-access");
    await refreshAccessToken("new-access");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getToken()).toBe("newer-access");
  });

  it("a logout while the refresh is running does not bring the token back", async () => {
    let answerRefresh: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(
      new Promise((resolve) => {
        answerRefresh = resolve;
      }),
    );

    const pending = refreshAccessToken("old-access");
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    clearToken();
    answerRefresh(jsonResponse(200, { token: "new-access" }));

    await expect(pending).resolves.toBeNull();
    expect(getToken()).toBeNull();
  });

  it("a refresh from a new session does not join one left over from the old session", async () => {
    let answerOldRefresh: (response: Response) => void = () => {};
    fetchMock
      .mockReturnValueOnce(
        new Promise((resolve) => {
          answerOldRefresh = resolve;
        }),
      )
      .mockResolvedValueOnce(jsonResponse(200, { token: "renewed-new-session" }));

    const oldRefresh = refreshAccessToken("old-access");
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    clearToken();
    setToken("new-session-access");
    const newRefresh = refreshAccessToken("new-session-access");
    answerOldRefresh(jsonResponse(200, { token: "old-session-renewed" }));

    await expect(oldRefresh).resolves.toBeNull();
    await expect(newRefresh).resolves.toBe("renewed-new-session");
    expect(getToken()).toBe("renewed-new-session");
  });
});

describe("refreshAccessToken across tabs", () => {
  let lockNames: string[];

  beforeEach(() => {
    lockNames = [];
    vi.stubGlobal("navigator", {
      locks: {
        request: (name: string, callback: () => Promise<string | null>) => {
          lockNames.push(name);
          return callback();
        },
      },
    });
  });

  it("refreshes while holding the shared lock", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { token: "new-access" }));

    await expect(refreshAccessToken("old-access")).resolves.toBe("new-access");
    expect(lockNames).toEqual(["rehabit-auth-refresh"]);
  });

  it("uses the token another tab renewed instead of calling the api", async () => {
    saveRefreshedToken("renewed-by-other-tab", getSessionEpoch());

    await expect(refreshAccessToken("old-access")).resolves.toBe("renewed-by-other-tab");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does nothing once the session ended while waiting for the lock", async () => {
    let releaseLock: () => void = () => {};
    vi.stubGlobal("navigator", {
      locks: {
        request: async (_name: string, callback: () => Promise<string | null>) => {
          await new Promise<void>((resolve) => {
            releaseLock = resolve;
          });
          return callback();
        },
      },
    });

    const pending = refreshAccessToken("old-access");
    clearToken();
    releaseLock();

    await expect(pending).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
