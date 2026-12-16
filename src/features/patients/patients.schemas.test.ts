import { describe, expect, it } from "vitest";
import { PatientSchema } from "@/features/patients/patients.schemas";

const apiPatient = { id: 1, name: "Lucía Ferrer", age: 34, diagnosis: null, ownerId: 7 };

describe("PatientSchema", () => {
  it("accepts a patient as the api sends it", () => {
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

  it("rejects the old snake_case owner_id", () => {
    const { ownerId, ...withoutOwnerId } = apiPatient;
    expect(PatientSchema.safeParse({ ...withoutOwnerId, owner_id: ownerId }).success).toBe(false);
  });

  it("rejects a negative age", () => {
    expect(PatientSchema.safeParse({ ...apiPatient, age: -1 }).success).toBe(false);
  });

  it("rejects an age with decimals", () => {
    expect(PatientSchema.safeParse({ ...apiPatient, age: 34.5 }).success).toBe(false);
  });

  it("rejects a patient without an owner", () => {
    expect(PatientSchema.safeParse({ ...apiPatient, ownerId: null }).success).toBe(false);
  });
});
