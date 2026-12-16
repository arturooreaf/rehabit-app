import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearToken,
  getSessionEpoch,
  getToken,
  saveRefreshedToken,
  setToken,
  removeTokenLeftByOlderVersions,
  subscribeToToken,
  watchOtherTabs,
} from "@/shared/auth/token-storage";

const cleanups: Array<() => void> = [];
let otherTab: BroadcastChannel;
let messagesSeenByOtherTab: unknown[];

function listen(): Array<string | null> {
  const received: Array<string | null> = [];
  cleanups.push(subscribeToToken((token) => received.push(token)));
  return received;
}

beforeEach(() => {
  clearToken();
  otherTab = new BroadcastChannel("rehabit-auth");
  messagesSeenByOtherTab = [];
  otherTab.addEventListener("message", (event) => {
    messagesSeenByOtherTab.push(event.data);
  });
});

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) {
    cleanup();
  }
  otherTab.close();
  vi.unstubAllGlobals();
});

describe("token storage", () => {
  it("starts without a token, because nothing survives a reload", () => {
    expect(getToken()).toBeNull();
  });

  it("never writes the token to localStorage or sessionStorage", () => {
    const setItem = vi.fn();
    vi.stubGlobal("localStorage", { setItem });
    vi.stubGlobal("sessionStorage", { setItem });

    setToken("access-1");
    saveRefreshedToken("access-2", getSessionEpoch());

    expect(setItem).not.toHaveBeenCalled();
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

describe("telling other tabs", () => {
  it("a login tells the other tabs, without sending the token", () => {
    setToken("access-1");

    expect(messagesSeenByOtherTab).toEqual(["login"]);
  });

  it("a logout tells the other tabs", () => {
    setToken("access-1");
    messagesSeenByOtherTab = [];

    clearToken();

    expect(messagesSeenByOtherTab).toEqual(["logout"]);
  });

  it("a refreshed token stays in this tab", () => {
    setToken("access-1");
    messagesSeenByOtherTab = [];

    saveRefreshedToken("access-2", getSessionEpoch());

    expect(messagesSeenByOtherTab).toEqual([]);
  });
});

describe("watchOtherTabs", () => {
  let loginsInOtherTabs: number;

  beforeEach(() => {
    loginsInOtherTabs = 0;
    cleanups.push(
      watchOtherTabs(() => {
        loginsInOtherTabs += 1;
      }),
    );
  });

  it("a logout in another tab clears this tab, tells the subscribers and ends the epoch", () => {
    setToken("access-1");
    const received = listen();
    const epochBefore = getSessionEpoch();

    otherTab.postMessage("logout");

    expect(getToken()).toBeNull();
    expect(received).toEqual([null]);
    expect(getSessionEpoch()).toBeGreaterThan(epochBefore);
  });

  it("a login in another tab asks this tab to restore its own session", () => {
    otherTab.postMessage("login");

    expect(loginsInOtherTabs).toBe(1);
    expect(getToken()).toBeNull();
  });

  it("a login in another tab is ignored when this tab already has a session", () => {
    setToken("access-1");

    otherTab.postMessage("login");

    expect(loginsInOtherTabs).toBe(0);
    expect(getToken()).toBe("access-1");
  });

  it("unknown messages are ignored", () => {
    setToken("access-1");
    const received = listen();

    otherTab.postMessage({ token: "stolen" });
    otherTab.postMessage("theme");

    expect(received).toEqual([]);
    expect(getToken()).toBe("access-1");
    expect(loginsInOtherTabs).toBe(0);
  });

  it("stops listening once it is cleaned up", () => {
    for (const cleanup of cleanups.splice(0)) {
      cleanup();
    }
    setToken("access-1");

    otherTab.postMessage("logout");

    expect(getToken()).toBe("access-1");
  });
});

describe("removeTokenLeftByOlderVersions", () => {
  it("deletes the token an older version saved in localStorage", () => {
    const saved = new Map([
      ["token", "old-version-access"],
      ["theme", "dark"],
    ]);
    vi.stubGlobal("localStorage", { removeItem: (key: string) => saved.delete(key) });

    expect(removeTokenLeftByOlderVersions()).toBe(true);
    expect(saved.has("token")).toBe(false);
    expect(saved.get("theme")).toBe("dark");
  });

  it("does not break the app when the browser blocks localStorage", () => {
    vi.stubGlobal("localStorage", {
      removeItem: () => {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    });

    expect(removeTokenLeftByOlderVersions()).toBe(false);
  });

  it("never brings the old token into memory", () => {
    vi.stubGlobal("localStorage", { removeItem: () => undefined, getItem: () => "old" });

    removeTokenLeftByOlderVersions();

    expect(getToken()).toBeNull();
  });
});
