type TokenListener = (token: string | null) => void;

type AuthTabEvent = "login" | "logout";

const AUTH_CHANNEL_NAME = "rehabit-auth";

const TOKEN_KEY_OF_OLDER_VERSIONS = "token";

const listeners = new Set<TokenListener>();

let accessToken: string | null = null;

let sessionEpoch = 0;

let authChannel: BroadcastChannel | null = null;

function getAuthChannel(): BroadcastChannel | null {
  if (authChannel === null && typeof BroadcastChannel !== "undefined") {
    authChannel = new BroadcastChannel(AUTH_CHANNEL_NAME);
  }
  return authChannel;
}

function tellOtherTabs(event: AuthTabEvent): void {
  getAuthChannel()?.postMessage(event);
}

function notifyListeners(token: string | null): void {
  for (const listener of listeners) {
    listener(token);
  }
}

export function getToken(): string | null {
  return accessToken;
}

export function getSessionEpoch(): number {
  return sessionEpoch;
}

export function setToken(token: string): void {
  sessionEpoch += 1;
  accessToken = token;
  notifyListeners(token);
  tellOtherTabs("login");
}

export function clearToken(): void {
  sessionEpoch += 1;
  accessToken = null;
  notifyListeners(null);
  tellOtherTabs("logout");
}

export function saveRefreshedToken(token: string, epochAtStart: number): boolean {
  if (sessionEpoch !== epochAtStart) {
    return false;
  }
  accessToken = token;
  notifyListeners(token);
  return true;
}

export function subscribeToToken(listener: TokenListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function watchOtherTabs(onLoginInOtherTab: () => void): () => void {
  const channel = getAuthChannel();
  if (channel === null) {
    return () => {};
  }

  function handleMessage(event: MessageEvent<unknown>): void {
    if (event.data === "logout") {
      sessionEpoch += 1;
      accessToken = null;
      notifyListeners(null);
      return;
    }
    if (event.data === "login" && accessToken === null) {
      onLoginInOtherTab();
    }
  }

  channel.addEventListener("message", handleMessage);
  return () => {
    channel.removeEventListener("message", handleMessage);
  };
}

export function removeTokenLeftByOlderVersions(): boolean {
  try {
    localStorage.removeItem(TOKEN_KEY_OF_OLDER_VERSIONS);
    return true;
  } catch {
    return false;
  }
}
