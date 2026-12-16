import { z } from "zod";

const TimeOfDaySchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected a HH:MM time");

export const AppointmentKindSchema = z.enum(["assessment", "session", "review"]);

export const AppointmentSchema = z
  .object({
    id: z.int().positive(),
    startTime: TimeOfDaySchema,
    endTime: TimeOfDaySchema,
    patientName: z.string().min(1),
    type: z.string().min(1),
    kind: AppointmentKindSchema,
  })
  // Zero-padded HH:MM strings sort like the times they stand for
  .refine((appointment) => appointment.startTime < appointment.endTime, {
    message: "An appointment must end after it starts",
    path: ["endTime"],
  });

export type AppointmentKind = z.infer<typeof AppointmentKindSchema>;
export type Appointment = z.infer<typeof AppointmentSchema>;
