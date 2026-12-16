import { z } from "zod";
import { type Patient, PatientSchema } from "@/features/patients/patients.schemas";
import { requestJson } from "@/shared/api/request";

export function getPatients(): Promise<Patient[]> {
  return requestJson("/patients", z.array(PatientSchema));
}
