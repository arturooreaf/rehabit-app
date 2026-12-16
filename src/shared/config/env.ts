import { z } from "zod";

const EnvSchema = z.object({
  VITE_API_URL: z.url(),
});

function readEnv(): z.infer<typeof EnvSchema> {
  const result = EnvSchema.safeParse(import.meta.env);
  if (!result.success) {
    // A raw ZodError at import time hides which variable is wrong and how to fix it
    throw new Error(
      `Invalid environment variables, check your .env file (see .env.example):\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

export const env = readEnv();
