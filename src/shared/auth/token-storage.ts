const TOKEN_KEY = "token";

type TokenListener = (token: string | null) => void;

const listeners = new Set<TokenListener>();

// Every login or logout starts a new epoch. Work that began in an older epoch
// (a refresh still waiting for the api) must not write into the new session.
let sessionEpoch = 0;

function notifyListeners(token: string | null): void {
  for (const listener of listeners) {
    listener(token);
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getSessionEpoch(): number {
  return sessionEpoch;
}

export function setToken(token: string): void {
  sessionEpoch += 1;
  localStorage.setItem(TOKEN_KEY, token);
  notifyListeners(token);
}

export function clearToken(): void {
  sessionEpoch += 1;
  localStorage.removeItem(TOKEN_KEY);
  notifyListeners(null);
}

// A renewed token belongs to the same session, so it keeps the epoch
export function saveRefreshedToken(token: string, epochAtStart: number): boolean {
  if (sessionEpoch !== epochAtStart) {
    return false;
  }
  localStorage.setItem(TOKEN_KEY, token);
  notifyListeners(token);
  return true;
}

export function subscribeToToken(listener: TokenListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// The browser fires "storage" only in the other tabs, so a login or logout in
// one tab reaches the rest through this listener
export function watchOtherTabs(): () => void {
  function handleStorage(event: StorageEvent): void {
    const isTokenChange = event.key === TOKEN_KEY || event.key === null;
    if (event.storageArea !== localStorage || !isTokenChange) {
      return;
    }
    const token = event.key === null ? null : event.newValue;
    if (token === null) {
      sessionEpoch += 1;
    }
    notifyListeners(token);
  }

  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener("storage", handleStorage);
  };
}
