import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { refreshAccessToken } from "@/shared/api/refresh-access-token";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("refreshAccessToken", () => {
  it("returns the new access token and sends the refresh cookie", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { token: "new-access" }));

    await expect(refreshAccessToken()).resolves.toBe("new-access");
    expect(fetchMock).toHaveBeenCalledWith("http://api.test/auth/refresh", {
      method: "POST",
      credentials: "include",
    });
  });

  it("returns null when the session has ended", async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { error: "Session expired" }));

    await expect(refreshAccessToken()).resolves.toBeNull();
  });

  it("returns null when the api answers without a token", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { somethingElse: true }));

    await expect(refreshAccessToken()).resolves.toBeNull();
  });

  it("returns null when the network fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(refreshAccessToken()).resolves.toBeNull();
  });

  it("two refreshes at once share a single call to the api", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { token: "new-access" }));

    const [first, second] = await Promise.all([refreshAccessToken(), refreshAccessToken()]);

    expect(first).toBe("new-access");
    expect(second).toBe("new-access");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("a later refresh calls the api again", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { token: "new-access" }));

    await refreshAccessToken();
    await refreshAccessToken();

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
