import { env } from "@/shared/config/env";

export function apiUrl(path: string): string {
  return `${env.VITE_API_URL.replace(/\/+$/, "")}${path}`;
}
