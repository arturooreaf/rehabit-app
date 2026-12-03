import { request } from "@/shared/api/request";
import { z } from "zod";
const PatientSchema = z.object({
  id: z.int(),
  name: z.string(),
  age: z.number(),
  diagnosis: z.string().nullable(),
  owner_id: z.int(),
});
export async function getPatients() {
  const response = await request("/patients");
  return z.array(PatientSchema).parse(await response.json());
}
export type Patient = z.infer<typeof PatientSchema>;
