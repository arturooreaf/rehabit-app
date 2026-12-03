import { env } from "@/shared/config/env";
export async function request(path: string) {
  const response = await fetch(`${env.VITE_API_URL}${path}`);
  return response;
}
