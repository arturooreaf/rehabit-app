import { env } from "@/shared/config/env";

// A VITE_API_URL written with a trailing slash would otherwise produce "//auth/login"
export function apiUrl(path: string): string {
  return `${env.VITE_API_URL.replace(/\/+$/, "")}${path}`;
}
