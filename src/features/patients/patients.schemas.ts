import { z } from "zod";

export const PatientSchema = z.object({
  id: z.int(),
  name: z.string(),
  age: z.int().nonnegative(),
  diagnosis: z.string().nullable(),
  ownerId: z.int(),
});

export type Patient = z.infer<typeof PatientSchema>;
