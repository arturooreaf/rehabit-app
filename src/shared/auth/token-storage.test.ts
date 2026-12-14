import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearToken,
  getSessionEpoch,
  getToken,
  saveRefreshedToken,
  setToken,
  subscribeToToken,
  watchOtherTabs,
} from "@/shared/auth/token-storage";

let storage: Map<string, string>;
let fakeLocalStorage: Pick<Storage, "getItem" | "setItem" | "removeItem">;
let storageHandler: ((event: StorageEvent) => void) | undefined;
const cleanups: Array<() => void> = [];

function otherTabChanged(key: string | null, newValue: string | null): void {
  const event = { key, newValue, storageArea: fakeLocalStorage } as StorageEvent;
  storageHandler?.(event);
}

function listen(): Array<string | null> {
  const received: Array<string | null> = [];
  cleanups.push(subscribeToToken((token) => received.push(token)));
  return received;
}

beforeEach(() => {
  storage = new Map();
  fakeLocalStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => {
      storage.set(key, value);
    },
    removeItem: (key) => {
      storage.delete(key);
    },
  };
  vi.stubGlobal("localStorage", fakeLocalStorage);
  vi.stubGlobal("window", {
    addEventListener: (_type: string, handler: (event: StorageEvent) => void) => {
      storageHandler = handler;
    },
    removeEventListener: () => {
      storageHandler = undefined;
    },
  });
});

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) {
    cleanup();
  }
  vi.unstubAllGlobals();
});

describe("token storage", () => {
  it("returns null when there is no saved token", () => {
    expect(getToken()).toBeNull();
  });

  it("saves the token and tells every subscriber", () => {
    const received = listen();

    setToken("access-1");

    expect(getToken()).toBe("access-1");
    expect(received).toEqual(["access-1"]);
  });

  it("clears the token and tells every subscriber", () => {
    setToken("access-1");
    const received = listen();

    clearToken();

    expect(getToken()).toBeNull();
    expect(received).toEqual([null]);
  });

  it("an unsubscribed listener is not told anymore", () => {
    const received: Array<string | null> = [];
    const unsubscribe = subscribeToToken((token) => received.push(token));

    unsubscribe();
    setToken("access-1");

    expect(received).toEqual([]);
  });

  it("login and logout start a new session epoch", () => {
    const first = getSessionEpoch();
    setToken("access-1");
    const second = getSessionEpoch();
    clearToken();

    expect(second).toBeGreaterThan(first);
    expect(getSessionEpoch()).toBeGreaterThan(second);
  });

  it("a refreshed token from the current epoch is saved", () => {
    setToken("access-1");
    const received = listen();

    const saved = saveRefreshedToken("access-2", getSessionEpoch());

    expect(saved).toBe(true);
    expect(getToken()).toBe("access-2");
    expect(received).toEqual(["access-2"]);
  });

  it("a refreshed token from an older epoch is dropped", () => {
    setToken("access-1");
    const epochAtStart = getSessionEpoch();
    clearToken();

    const saved = saveRefreshedToken("access-2", epochAtStart);

    expect(saved).toBe(false);
    expect(getToken()).toBeNull();
  });
});

describe("watchOtherTabs", () => {
  beforeEach(() => {
    cleanups.push(watchOtherTabs());
  });

  it("a login in another tab reaches the subscribers", () => {
    const received = listen();

    otherTabChanged("token", "access-from-other-tab");

    expect(received).toEqual(["access-from-other-tab"]);
  });

  it("a logout in another tab reaches the subscribers and ends the epoch", () => {
    const received = listen();
    const epochBefore = getSessionEpoch();

    otherTabChanged("token", null);

    expect(received).toEqual([null]);
    expect(getSessionEpoch()).toBeGreaterThan(epochBefore);
  });

  it("clearing all the storage in another tab counts as a logout", () => {
    const received = listen();

    otherTabChanged(null, null);

    expect(received).toEqual([null]);
  });

  it("changes to other keys are ignored", () => {
    const received = listen();

    otherTabChanged("theme", "dark");

    expect(received).toEqual([]);
  });

  it("stops listening when the returned cleanup runs", () => {
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }

    expect(storageHandler).toBeUndefined();
  });
});
