import { env } from "@/shared/config/env";
import { refreshAccessToken } from "@/shared/api/refresh-access-token";

function sendWithToken(path: string, token: string | null): Promise<Response> {
  return fetch(`${env.VITE_API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function request(path: string) {
  const response = await sendWithToken(path, localStorage.getItem("token"));
  if (response.status !== 401) {
    return response;
  }

  // The access token lasts 15 minutes: renew it once and repeat the request
  const newToken = await refreshAccessToken();
  if (newToken) {
    localStorage.setItem("token", newToken);
    const retried = await sendWithToken(path, newToken);
    if (retried.status !== 401) {
      return retried;
    }
  }

  localStorage.removeItem("token");
  window.location.assign("/login");
  return response;
}
