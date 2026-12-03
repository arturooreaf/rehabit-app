import { request } from "@/shared/api/request";

export async function getPatients() {
  const response = await request("/patients");
  return response;
}
