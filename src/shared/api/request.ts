import { env } from "@/shared/config/env";
import { refreshAccessToken } from "@/shared/api/refresh-access-token";

function sendWithToken(path: string, token: string | null): Promise<Response> {
  return fetch(`${env.VITE_API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function request(path: string) {
  const sentToken = localStorage.getItem("token");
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

  localStorage.removeItem("token");
  window.location.assign("/login");
  return response;
}
