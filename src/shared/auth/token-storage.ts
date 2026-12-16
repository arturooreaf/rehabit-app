const TOKEN_KEY = "token";

type TokenListener = (token: string | null) => void;

const listeners = new Set<TokenListener>();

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
