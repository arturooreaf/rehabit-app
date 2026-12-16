import {
  LoginResponseSchema,
  type RegisteredUser,
  RegisteredUserSchema,
} from "@/features/auth/auth.schemas";
import { request, requestJson } from "@/shared/api/request";

// Resolves to the access token; a wrong email or password rejects with an ApiError 401
export async function login(email: string, password: string): Promise<string> {
  const { token } = await requestJson("/auth/login", LoginResponseSchema, {
    method: "POST",
    auth: false,
    // Without it the browser ignores the refresh cookie the api sets
    credentials: "include",
    body: { email, password },
  });
  return token;
}

// An email that is already registered rejects with an ApiError 409
export function register(name: string, email: string, password: string): Promise<RegisteredUser> {
  return requestJson("/auth/register", RegisteredUserSchema, {
    method: "POST",
    auth: false,
    body: { name, email, password },
  });
}

export async function logout(): Promise<void> {
  try {
    await request("/auth/logout", { method: "POST", auth: false, credentials: "include" });
  } catch {
    // The local session is cleared anyway; the api session ends in 7 days at most
  }
}
