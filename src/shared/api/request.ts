import { z } from "zod";
import { env } from "@/shared/config/env";

const RefreshResponseSchema = z.object({ token: z.string() });

let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const response = await fetch(`${env.VITE_API_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });
  if (!response.ok) {
    return null;
  }
  const parsed = RefreshResponseSchema.safeParse(await response.json());
  return parsed.success ? parsed.data.token : null;
}

// Several requests can get a 401 at the same time. They all wait for ONE
// refresh: the API rotates the refresh token, and a second refresh with the
// old one would make it revoke the whole session.
function refreshOnce(): Promise<string | null> {
  refreshInFlight ??= refreshAccessToken().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

function fetchWithToken(path: string): Promise<Response> {
  const token = localStorage.getItem("token");
  return fetch(`${env.VITE_API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function request(path: string): Promise<Response> {
  const response = await fetchWithToken(path);
  if (response.status !== 401) {
    return response;
  }

  const newToken = await refreshOnce();
  if (newToken) {
    localStorage.setItem("token", newToken);
    const retried = await fetchWithToken(path);
    if (retried.status !== 401) {
      return retried;
    }
  }

  localStorage.removeItem("token");
  window.location.assign("/login");
  return response;
}
