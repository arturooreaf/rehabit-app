import { z } from "zod";
import { apiUrl } from "@/shared/api/api-url";
import { withAuthLock } from "@/shared/auth/auth-lock";
import { getSessionEpoch, getToken, saveRefreshedToken } from "@/shared/auth/token-storage";

const RefreshResponseSchema = z.object({ token: z.string() });

let refreshInFlight: { epoch: number; promise: Promise<string | null> } | null = null;

async function requestNewAccessToken(): Promise<string | null> {
  try {
    const response = await fetch(apiUrl("/auth/refresh"), {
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
  return withAuthLock(() => refreshUnlessAlreadyRenewed(failedToken, epochAtStart));
}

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
