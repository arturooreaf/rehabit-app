import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  // env is read once at import, so every case needs a fresh module
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("env", () => {
  it("exposes a valid api url", async () => {
    vi.stubEnv("VITE_API_URL", "http://api.example.com");

    const { env } = await import("@/shared/config/env");

    expect(env.VITE_API_URL).toBe("http://api.example.com");
  });

  it("names the variable when the api url is not a url", async () => {
    vi.stubEnv("VITE_API_URL", "not a url");

    await expect(import("@/shared/config/env")).rejects.toThrow(
      /Invalid environment variables[\s\S]*VITE_API_URL/,
    );
  });

  it("names the variable when the api url is missing", async () => {
    vi.stubEnv("VITE_API_URL", undefined);

    await expect(import("@/shared/config/env")).rejects.toThrow(/VITE_API_URL/);
  });
});
