import type { Appointment } from "@/features/schedule/schedule.types";

const FAKE_APPOINTMENTS: Appointment[] = [
  {
    id: 1,
    startTime: "09:00",
    endTime: "09:45",
    patientName: "Demo Patient 1",
    type: "Initial assessment",
  },
  {
    id: 2,
    startTime: "10:00",
    endTime: "10:30",
    patientName: "Demo Patient 2",
    type: "Session 3 of 10",
  },
  {
    id: 3,
    startTime: "11:00",
    endTime: "11:30",
    patientName: "Demo Patient 3",
    type: "Session 7 of 10",
  },
  {
    id: 4,
    startTime: "12:00",
    endTime: "12:45",
    patientName: "Demo Patient 4",
    type: "Initial assessment",
  },
];

export async function getAppointments() {
  return FAKE_APPOINTMENTS;
}
