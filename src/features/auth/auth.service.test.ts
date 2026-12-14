import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { logout } from "@/features/auth/auth.service";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("logout", () => {
  it("asks the api to revoke the session and sends the refresh cookie", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await logout();

    expect(fetchMock).toHaveBeenCalledWith("http://api.test/auth/logout", {
      method: "POST",
      credentials: "include",
    });
  });

  it("does not fail when the api cannot be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(logout()).resolves.toBeUndefined();
  });
});
