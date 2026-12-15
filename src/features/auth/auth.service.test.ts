import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { login, logout, register } from "@/features/auth/auth.service";
import { ApiError } from "@/shared/api/api-error";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

function sentInit(): RequestInit {
  const init = fetchMock.mock.calls[0]?.[1];
  if (init === undefined) {
    throw new Error("fetch was not called with options");
  }
  return init;
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  // A token left by an older session must never reach the auth endpoints
  vi.stubGlobal("localStorage", {
    getItem: () => "stale-access",
    setItem: () => {},
    removeItem: () => {},
  });
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("login", () => {
  it("returns the access token and asks for the refresh cookie", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, {
        token: "login-access",
        user: { id: 1, email: "ana.ruiz@example.com", name: "Ana Ruiz" },
      }),
    );

    await expect(login("ana.ruiz@example.com", "secret-pass")).resolves.toBe("login-access");
    expect(fetchMock).toHaveBeenCalledWith("http://api.test/auth/login", expect.any(Object));
    expect(sentInit().method).toBe("POST");
    expect(sentInit().credentials).toBe("include");
    expect(sentInit().body).toBe('{"email":"ana.ruiz@example.com","password":"secret-pass"}');
    expect(new Headers(sentInit().headers).get("Authorization")).toBeNull();
  });

  it("rejects wrong credentials with an ApiError 401 without ending any session", async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { error: "Invalid credentials" }));

    const failure = login("ana.ruiz@example.com", "wrong-pass");

    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("rejects a server error with its status", async () => {
    fetchMock.mockResolvedValue(jsonResponse(500, { error: "Error logging in" }));

    await expect(login("ana.ruiz@example.com", "secret-pass")).rejects.toMatchObject({
      status: 500,
    });
  });

  it("rejects an answer without a token", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { user: { id: 1 } }));

    await expect(login("ana.ruiz@example.com", "secret-pass")).rejects.toThrow();
  });

  it("lets a network failure through", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(login("ana.ruiz@example.com", "secret-pass")).rejects.toBeInstanceOf(TypeError);
  });
});

describe("register", () => {
  it("returns the new user", async () => {
    const user = { id: 2, email: "ana.ruiz@example.com", name: "Ana Ruiz" };
    fetchMock.mockResolvedValue(jsonResponse(201, user));

    await expect(register("Ana Ruiz", "ana.ruiz@example.com", "secret-pass")).resolves.toEqual(
      user,
    );
    expect(sentInit().body).toBe(
      '{"name":"Ana Ruiz","email":"ana.ruiz@example.com","password":"secret-pass"}',
    );
    expect(new Headers(sentInit().headers).get("Authorization")).toBeNull();
  });

  it("rejects an email that is already registered with an ApiError 409", async () => {
    fetchMock.mockResolvedValue(jsonResponse(409, { error: "Email is already registered" }));

    await expect(register("Ana Ruiz", "ana.ruiz@example.com", "secret-pass")).rejects.toMatchObject(
      { status: 409 },
    );
  });

  it("rejects an answer whose email is not an email", async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { id: 2, email: "ana.ruiz", name: "Ana Ruiz" }));

    await expect(register("Ana Ruiz", "ana.ruiz", "secret-pass")).rejects.toThrow();
  });
});

describe("logout", () => {
  it("asks the api to revoke the session and sends the refresh cookie", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await logout();

    expect(fetchMock).toHaveBeenCalledWith("http://api.test/auth/logout", expect.any(Object));
    expect(sentInit().method).toBe("POST");
    expect(sentInit().credentials).toBe("include");
    expect(new Headers(sentInit().headers).get("Authorization")).toBeNull();
  });

  it("does not fail when the api cannot be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(logout()).resolves.toBeUndefined();
  });
});
