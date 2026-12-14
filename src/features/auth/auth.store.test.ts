import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { login, logout } from "@/features/auth/auth.service";
import { useAuthStore } from "@/features/auth/auth.store";
import { getToken, saveRefreshedToken, getSessionEpoch } from "@/shared/auth/token-storage";

const storage = vi.hoisted(() => {
  const saved = new Map<string, string>([["token", "saved-access"]]);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  });
  return saved;
});

vi.mock("@/features/auth/auth.service", () => ({
  EmailAlreadyRegisteredError: class extends Error {},
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}));

const loginMock = vi.mocked(login);
const logoutMock = vi.mocked(logout);

const user = { id: 1, email: "ana.ruiz@example.com", name: "Ana Ruiz" };

beforeEach(() => {
  logoutMock.mockResolvedValue(undefined);
});

afterEach(() => {
  loginMock.mockReset();
  logoutMock.mockReset();
});

describe("auth store", () => {
  it("starts with the token saved by an earlier visit", () => {
    expect(useAuthStore.getState().token).toBe("saved-access");
  });

  it("a successful login saves the token", async () => {
    loginMock.mockResolvedValue({ token: "login-access", user });

    const ok = await useAuthStore.getState().login("ana.ruiz@example.com", "secret-pass");

    expect(ok).toBe(true);
    expect(useAuthStore.getState().token).toBe("login-access");
    expect(getToken()).toBe("login-access");
  });

  it("a failed login keeps the current token", async () => {
    storage.set("token", "login-access");
    loginMock.mockRejectedValue(new Error("Email or password incorrect"));

    const ok = await useAuthStore.getState().login("ana.ruiz@example.com", "wrong-pass");

    expect(ok).toBe(false);
    expect(getToken()).toBe("login-access");
  });

  it("follows a token renewed outside the store", () => {
    saveRefreshedToken("refreshed-access", getSessionEpoch());

    expect(useAuthStore.getState().token).toBe("refreshed-access");
  });

  it("logout clears the token and revokes the session in the api", () => {
    useAuthStore.getState().logout();

    expect(useAuthStore.getState().token).toBeNull();
    expect(storage.has("token")).toBe(false);
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });
});
