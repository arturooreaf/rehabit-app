import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { login, logout, register } from "@/features/auth/auth.service";
import { useAuthStore } from "@/features/auth/auth.store";
import { ApiError } from "@/shared/api/api-error";
import {
  getSessionEpoch,
  getToken,
  saveRefreshedToken,
  setToken,
} from "@/shared/auth/token-storage";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));
vi.mock("@/features/auth/auth.service", () => ({
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}));

const loginMock = vi.mocked(login);
const registerMock = vi.mocked(register);
const logoutMock = vi.mocked(logout);

beforeEach(() => {
  logoutMock.mockResolvedValue(undefined);
});

afterEach(() => {
  loginMock.mockReset();
  registerMock.mockReset();
  logoutMock.mockReset();
  vi.unstubAllGlobals();
});

function recordAuthLocks(): string[] {
  const lockNames: string[] = [];
  vi.stubGlobal("navigator", {
    locks: {
      request: (name: string, task: () => Promise<unknown>) => {
        lockNames.push(name);
        return task();
      },
    },
  });
  return lockNames;
}

describe("auth store", () => {
  it("starts without a token until the session is restored", () => {
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().sessionRestore).toBe("pending");
  });

  it("a successful login saves the token", async () => {
    loginMock.mockResolvedValue("login-access");

    const outcome = await useAuthStore.getState().login("ana.ruiz@example.com", "secret-pass");

    expect(outcome).toBe("ok");
    expect(useAuthStore.getState().token).toBe("login-access");
    expect(getToken()).toBe("login-access");
  });

  it("wrong credentials keep the current token", async () => {
    setToken("login-access");
    loginMock.mockRejectedValue(new ApiError(401, "Invalid credentials"));

    const outcome = await useAuthStore.getState().login("ana.ruiz@example.com", "wrong-pass");

    expect(outcome).toBe("invalid_credentials");
    expect(getToken()).toBe("login-access");
  });

  it("a server error is reported as failed, not as wrong credentials", async () => {
    loginMock.mockRejectedValue(new ApiError(500, "Error logging in"));

    const outcome = await useAuthStore.getState().login("ana.ruiz@example.com", "secret-pass");

    expect(outcome).toBe("failed");
  });

  it("an api that cannot be reached is reported as failed", async () => {
    loginMock.mockRejectedValue(new TypeError("Failed to fetch"));

    const outcome = await useAuthStore.getState().login("ana.ruiz@example.com", "secret-pass");

    expect(outcome).toBe("failed");
  });

  it("follows a token renewed outside the store", () => {
    saveRefreshedToken("refreshed-access", getSessionEpoch());

    expect(useAuthStore.getState().token).toBe("refreshed-access");
  });

  it("logout clears the token and revokes the session in the api", () => {
    useAuthStore.getState().logout();

    expect(useAuthStore.getState().token).toBeNull();
    expect(getToken()).toBeNull();
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });

  it("logs in while holding the auth lock, so no refresh in another tab overwrites the new cookie", async () => {
    const lockNames = recordAuthLocks();
    loginMock.mockResolvedValue("login-access");

    await useAuthStore.getState().login("ana.ruiz@example.com", "secret-pass");

    expect(lockNames).toEqual(["rehabit-auth"]);
  });

  it("revokes the session while holding the auth lock", async () => {
    setToken("login-access");
    const lockNames = recordAuthLocks();

    useAuthStore.getState().logout();

    await vi.waitFor(() => {
      expect(logoutMock).toHaveBeenCalledTimes(1);
    });
    expect(lockNames).toEqual(["rehabit-auth"]);
  });

  it("a new account is reported as registered", async () => {
    registerMock.mockResolvedValue({ id: 2, email: "ana.ruiz@example.com", name: "Ana Ruiz" });

    const outcome = await useAuthStore
      .getState()
      .register("Ana Ruiz", "ana.ruiz@example.com", "secret-pass");

    expect(outcome).toBe("registered");
  });

  it("an email the api already has is reported as taken", async () => {
    registerMock.mockRejectedValue(new ApiError(409, "Email is already registered"));

    const outcome = await useAuthStore
      .getState()
      .register("Ana Ruiz", "ana.ruiz@example.com", "secret-pass");

    expect(outcome).toBe("email_taken");
  });

  it("any other registration error is reported as failed", async () => {
    registerMock.mockRejectedValue(new ApiError(500, "Error registering user"));

    const outcome = await useAuthStore
      .getState()
      .register("Ana Ruiz", "ana.ruiz@example.com", "secret-pass");

    expect(outcome).toBe("failed");
  });
});
