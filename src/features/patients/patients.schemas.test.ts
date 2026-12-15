import { describe, expect, it } from "vitest";
import { PatientSchema } from "@/features/patients/patients.schemas";

const apiPatient = { id: 1, name: "Lucía Ferrer", age: 34, diagnosis: null, owner_id: 7 };

describe("PatientSchema", () => {
  it("renames owner_id to ownerId", () => {
    expect(PatientSchema.parse(apiPatient)).toEqual({
      id: 1,
      name: "Lucía Ferrer",
      age: 34,
      diagnosis: null,
      ownerId: 7,
    });
  });

  it("accepts a newborn patient", () => {
    expect(PatientSchema.parse({ ...apiPatient, age: 0 }).age).toBe(0);
  });

  it("rejects a negative age", () => {
    expect(PatientSchema.safeParse({ ...apiPatient, age: -1 }).success).toBe(false);
  });

  it("rejects an age with decimals", () => {
    expect(PatientSchema.safeParse({ ...apiPatient, age: 34.5 }).success).toBe(false);
  });

  it("rejects a patient without an owner", () => {
    expect(PatientSchema.safeParse({ ...apiPatient, owner_id: null }).success).toBe(false);
  });
});
