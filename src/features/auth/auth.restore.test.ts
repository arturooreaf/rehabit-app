import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { refreshAccessToken } from "@/shared/api/refresh-access-token";

vi.mock("@/features/auth/auth.service", () => ({
  EmailAlreadyRegisteredError: class extends Error {},
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}));
vi.mock("@/shared/api/refresh-access-token", () => ({
  refreshAccessToken: vi.fn(),
}));

const refreshMock = vi.mocked(refreshAccessToken);
let storage: Map<string, string>;

// The store reads the saved token when it is created, so every test loads a
// fresh copy after preparing the storage
async function loadStore() {
  vi.resetModules();
  const { useAuthStore } = await import("@/features/auth/auth.store");
  return useAuthStore;
}

beforeEach(() => {
  storage = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
});

afterEach(() => {
  refreshMock.mockReset();
  vi.unstubAllGlobals();
});

describe("session restore", () => {
  it("is not needed when a token was saved by an earlier visit", async () => {
    storage.set("token", "saved-access");
    const useAuthStore = await loadStore();

    await useAuthStore.getState().restoreSession();

    expect(useAuthStore.getState().sessionRestore).toBe("finished");
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("asks the api for the session when there is no saved token", async () => {
    const useAuthStore = await loadStore();
    const tokenStorage = await import("@/shared/auth/token-storage");
    refreshMock.mockImplementation(async () => {
      tokenStorage.saveRefreshedToken("restored-access", tokenStorage.getSessionEpoch());
      return "restored-access";
    });

    expect(useAuthStore.getState().sessionRestore).toBe("pending");
    await useAuthStore.getState().restoreSession();

    expect(refreshMock).toHaveBeenCalledWith(null);
    expect(useAuthStore.getState().token).toBe("restored-access");
    expect(useAuthStore.getState().sessionRestore).toBe("finished");
  });

  it("shows that it is running while the api answers", async () => {
    const useAuthStore = await loadStore();
    let answer: (token: string | null) => void = () => {};
    refreshMock.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    const pending = useAuthStore.getState().restoreSession();

    expect(useAuthStore.getState().sessionRestore).toBe("running");
    answer(null);
    await pending;
    expect(useAuthStore.getState().sessionRestore).toBe("finished");
    expect(useAuthStore.getState().token).toBeNull();
  });

  it("is tried only once", async () => {
    const useAuthStore = await loadStore();
    refreshMock.mockResolvedValue(null);

    await Promise.all([
      useAuthStore.getState().restoreSession(),
      useAuthStore.getState().restoreSession(),
    ]);
    await useAuthStore.getState().restoreSession();

    expect(refreshMock).toHaveBeenCalledTimes(1);
  });

  it("is not tried after a logout", async () => {
    storage.set("token", "saved-access");
    const useAuthStore = await loadStore();

    useAuthStore.getState().logout();
    await useAuthStore.getState().restoreSession();

    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("finishes even when the refresh fails unexpectedly", async () => {
    const useAuthStore = await loadStore();
    refreshMock.mockRejectedValue(new DOMException("Locks are not allowed", "SecurityError"));

    await expect(useAuthStore.getState().restoreSession()).resolves.toBeUndefined();

    expect(useAuthStore.getState().sessionRestore).toBe("finished");
    expect(useAuthStore.getState().token).toBeNull();
  });
});
