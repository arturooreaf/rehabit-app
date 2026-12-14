import { z } from "zod";
import { env } from "@/shared/config/env";

const RefreshResponseSchema = z.object({ token: z.string() });

let refreshInFlight: Promise<string | null> | null = null;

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

// The api rotates the refresh token on every call, so two refreshes at once
// would send the same old token twice and the api would revoke the session.
// Every caller shares the refresh that is already running.
export function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = requestNewAccessToken().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}
