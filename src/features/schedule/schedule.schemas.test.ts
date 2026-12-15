import { describe, expect, it } from "vitest";
import { AppointmentSchema } from "@/features/schedule/schedule.schemas";

const appointment = {
  id: 1,
  startTime: "09:00",
  endTime: "09:45",
  patientName: "Lucía Ferrer",
  type: "Initial assessment",
  kind: "assessment",
};

describe("AppointmentSchema", () => {
  it("accepts a valid appointment", () => {
    expect(AppointmentSchema.parse(appointment)).toEqual(appointment);
  });

  it("accepts the last minute of the day", () => {
    expect(AppointmentSchema.safeParse({ ...appointment, endTime: "23:59" }).success).toBe(true);
  });

  it.each(["9:00", "24:00", "09:60", "09:00:00", " 09:00", ""])(
    "rejects the malformed time %j",
    (startTime) => {
      expect(AppointmentSchema.safeParse({ ...appointment, startTime }).success).toBe(false);
    },
  );

  it("rejects an appointment that ends when it starts", () => {
    const result = AppointmentSchema.safeParse({ ...appointment, endTime: "09:00" });

    expect(result.success).toBe(false);
  });

  it("rejects an appointment that ends before it starts", () => {
    const result = AppointmentSchema.safeParse({ ...appointment, endTime: "08:30" });

    expect(result.success).toBe(false);
  });

  it("rejects an unknown kind, even in another casing", () => {
    expect(AppointmentSchema.safeParse({ ...appointment, kind: "Session" }).success).toBe(false);
  });

  it("rejects an empty patient name", () => {
    expect(AppointmentSchema.safeParse({ ...appointment, patientName: "" }).success).toBe(false);
  });

  it("rejects a non-integer id", () => {
    expect(AppointmentSchema.safeParse({ ...appointment, id: 1.5 }).success).toBe(false);
  });
});
