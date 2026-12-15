import { env } from "@/shared/config/env";
import { refreshAccessToken } from "@/shared/api/refresh-access-token";
import { clearToken, getSessionEpoch, getToken } from "@/shared/auth/token-storage";

// shared does not know the app routes, so the app decides where an ended
// session goes
let handleUnauthorized: () => void = () => {};

export function setUnauthorizedHandler(handler: () => void): void {
  handleUnauthorized = handler;
}

function sendWithToken(path: string, token: string | null): Promise<Response> {
  const headers: Record<string, string> = {};
  if (token !== null) {
    headers.Authorization = `Bearer ${token}`;
  }
  return fetch(`${env.VITE_API_URL}${path}`, { headers });
}

export async function request(path: string): Promise<Response> {
  const epochAtStart = getSessionEpoch();
  const sentToken = getToken();
  const response = await sendWithToken(path, sentToken);
  if (response.status !== 401) {
    return response;
  }

  // The access token lasts 15 minutes: renew it once and repeat the request
  const newToken = await refreshAccessToken(sentToken);
  if (newToken) {
    const retried = await sendWithToken(path, newToken);
    if (retried.status !== 401) {
      return retried;
    }
  }

  // A logout or a new login happened meanwhile: that session is not ours to end
  if (getSessionEpoch() === epochAtStart) {
    clearToken();
    handleUnauthorized();
  }
  return response;
}
