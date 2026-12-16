import { z } from "zod";

export const LoginResponseSchema = z.object({
  token: z.string(),
});

export const RegisteredUserSchema = z.object({
  id: z.int(),
  email: z.email(),
  name: z.string(),
});

export type RegisteredUser = z.infer<typeof RegisteredUserSchema>;
