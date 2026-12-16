import {
  LoginResponseSchema,
  type RegisteredUser,
  RegisteredUserSchema,
} from "@/features/auth/auth.schemas";
import { request, requestJson } from "@/shared/api/request";

export async function login(email: string, password: string): Promise<string> {
  const { token } = await requestJson("/auth/login", LoginResponseSchema, {
    method: "POST",
    auth: false,
    credentials: "include",
    body: { email, password },
  });
  return token;
}

export function register(name: string, email: string, password: string): Promise<RegisteredUser> {
  return requestJson("/auth/register", RegisteredUserSchema, {
    method: "POST",
    auth: false,
    body: { name, email, password },
  });
}

export async function logout(): Promise<void> {
  await request("/auth/logout", { method: "POST", auth: false, credentials: "include" }).catch(
    () => undefined,
  );
}
