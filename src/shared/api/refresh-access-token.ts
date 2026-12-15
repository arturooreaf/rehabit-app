import { z } from "zod";
import { env } from "@/shared/config/env";
import { getSessionEpoch, getToken, saveRefreshedToken } from "@/shared/auth/token-storage";

const RefreshResponseSchema = z.object({ token: z.string() });

let refreshInFlight: { epoch: number; promise: Promise<string | null> } | null = null;

async function requestNewAccessToken(): Promise<string | null> {
  try {
    const response = await fetch(`${env.VITE_API_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (!response.ok) {
      return null;
    }
    const { token } = RefreshResponseSchema.parse(await response.json());
    return token;
  } catch {
    return null;
  }
}

async function refreshUnlessAlreadyRenewed(
  failedToken: string | null,
  epochAtStart: number,
): Promise<string | null> {
  if (getSessionEpoch() !== epochAtStart) {
    return null;
  }
  // Another tab may have renewed the token while this one waited for the lock;
  // asking again would send a refresh cookie the api has already rotated
  const storedToken = getToken();
  if (storedToken !== null && storedToken !== failedToken) {
    return storedToken;
  }
  const newToken = await requestNewAccessToken();
  if (newToken === null || !saveRefreshedToken(newToken, epochAtStart)) {
    return null;
  }
  return newToken;
}

function refreshInOneTabAtATime(failedToken: string | null): Promise<string | null> {
  const epochAtStart = getSessionEpoch();
  const refresh = () => refreshUnlessAlreadyRenewed(failedToken, epochAtStart);
  if (typeof navigator === "undefined" || !navigator.locks) {
    return refresh();
  }
  return navigator.locks.request("rehabit-auth-refresh", refresh);
}

// The api rotates the refresh token on every call, so two refreshes at once
// would send the same old token twice and the api would revoke the session.
// Every caller in this tab shares the refresh that is already running, and
// the Web Locks api keeps other tabs from refreshing at the same time.
// A refresh from an ended session resolves to null, so a caller from a newer
// session must not join it or that null would end the newer session as well.
export function refreshAccessToken(failedToken: string | null): Promise<string | null> {
  const epoch = getSessionEpoch();
  if (refreshInFlight?.epoch === epoch) {
    return refreshInFlight.promise;
  }
  const promise = refreshInOneTabAtATime(failedToken).finally(() => {
    if (refreshInFlight?.promise === promise) {
      refreshInFlight = null;
    }
  });
  refreshInFlight = { epoch, promise };
  return promise;
}
