import { afterEach, describe, expect, it, vi } from "vitest";
import { apiUrl } from "@/shared/api/api-url";
import { env } from "@/shared/config/env";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));

afterEach(() => {
  env.VITE_API_URL = "http://api.test";
});

describe("apiUrl", () => {
  it("joins the base url and the path", () => {
    expect(apiUrl("/patients")).toBe("http://api.test/patients");
  });

  it("does not double the slash when the base url ends with one", () => {
    env.VITE_API_URL = "http://api.test/";

    expect(apiUrl("/auth/login")).toBe("http://api.test/auth/login");
  });

  it("keeps a base path and strips several trailing slashes", () => {
    env.VITE_API_URL = "https://example.com/api//";

    expect(apiUrl("/patients?page=2")).toBe("https://example.com/api/patients?page=2");
  });
});
