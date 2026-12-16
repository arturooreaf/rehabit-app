export type AppointmentKind = "assessment" | "session" | "review";

export interface Appointment {
  id: number;
  startTime: string;
  endTime: string;
  patientName: string;
  type: string;
  kind: AppointmentKind;
}
