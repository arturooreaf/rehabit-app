import type { z } from "zod";
import { ApiError } from "@/shared/api/api-error";
import { apiUrl } from "@/shared/api/api-url";
import { refreshAccessToken } from "@/shared/api/refresh-access-token";
import { clearToken, getSessionEpoch, getToken } from "@/shared/auth/token-storage";

export interface RequestOptions extends Omit<RequestInit, "body"> {
  // The auth endpoints answer 401 for wrong credentials, which must not be
  // taken for an expired session, and they have no token to send yet
  auth?: boolean;
  // Sent as json, so callers cannot forget the Content-Type
  body?: unknown;
}

// shared does not know the app routes, so the app decides where an ended
// session goes
let handleUnauthorized: () => void = () => {};

export function setUnauthorizedHandler(handler: () => void): void {
  handleUnauthorized = handler;
}

function toRequestInit({ body, headers, ...init }: Omit<RequestOptions, "auth">): RequestInit {
  const mergedHeaders = new Headers(headers);
  if (body === undefined) {
    return { ...init, headers: mergedHeaders };
  }
  if (!mergedHeaders.has("Content-Type")) {
    mergedHeaders.set("Content-Type", "application/json");
  }
  return { ...init, headers: mergedHeaders, body: JSON.stringify(body) };
}

function sendWithToken(path: string, init: RequestInit, token: string | null): Promise<Response> {
  const headers = new Headers(init.headers);
  if (token !== null) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(apiUrl(path), { ...init, headers });
}

export async function request(path: string, options: RequestOptions = {}): Promise<Response> {
  const { auth = true, ...requestOptions } = options;
  const init = toRequestInit(requestOptions);
  if (!auth) {
    return fetch(apiUrl(path), init);
  }

  const epochAtStart = getSessionEpoch();
  const sentToken = getToken();
  const response = await sendWithToken(path, init, sentToken);
  if (response.status !== 401) {
    return response;
  }

  // The access token lasts 15 minutes: renew it once and repeat the request
  const newToken = await refreshAccessToken(sentToken);
  if (newToken) {
    const retried = await sendWithToken(path, init, newToken);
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

// Anything the api sends is unknown until the schema accepts it
export async function requestJson<T>(
  path: string,
  schema: z.ZodType<T>,
  options?: RequestOptions,
): Promise<T> {
  const response = await request(path, options);
  if (!response.ok) {
    throw await ApiError.fromResponse(response);
  }
  return schema.parse(await response.json());
}
