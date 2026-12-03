import { env } from "@/shared/config/env";
export async function request(path: string) {
  const token = localStorage.getItem("token");

  const response = await fetch(`${env.VITE_API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status === 401) {
    localStorage.removeItem("token");
    window.location.assign("/login");
  }
  return response;
}
