import { z } from "zod";

// The login also returns the user, but nothing in the app shows it and a
// refresh after a reload brings back only the token, so it is not kept
export const LoginResponseSchema = z.object({
  token: z.string(),
});

export const RegisteredUserSchema = z.object({
  id: z.int(),
  email: z.email(),
  name: z.string(),
});

export type RegisteredUser = z.infer<typeof RegisteredUserSchema>;
