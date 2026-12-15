import { z } from "zod";

// The api still names columns in snake_case; the rest of the app only sees camelCase
export const PatientSchema = z
  .object({
    id: z.int(),
    name: z.string(),
    age: z.int().nonnegative(),
    diagnosis: z.string().nullable(),
    owner_id: z.int(),
  })
  .transform(({ owner_id, ...patient }) => ({ ...patient, ownerId: owner_id }));

export type Patient = z.infer<typeof PatientSchema>;
