import type { Appointment } from "@/features/schedule/schedule.types";

const FAKE_APPOINTMENTS: Appointment[] = [
  {
    id: 1,
    startTime: "09:00",
    endTime: "09:45",
    patientName: "Clara Palomo",
    type: "Initial assessment",
    kind: "assessment",
  },
  {
    id: 2,
    startTime: "10:00",
    endTime: "10:30",
    patientName: "Juan Baeza",
    type: "Session 3 of 10",
    kind: "session",
  },
  {
    id: 3,
    startTime: "10:45",
    endTime: "11:15",
    patientName: "Marisol Godínez",
    type: "Session 7 of 10",
    kind: "session",
  },
  {
    id: 4,
    startTime: "11:30",
    endTime: "12:15",
    patientName: "José Delvalle",
    type: "Initial assessment",
    kind: "assessment",
  },
  {
    id: 5,
    startTime: "13:00",
    endTime: "13:30",
    patientName: "Octavio Cervantes",
    type: "Progress review",
    kind: "review",
  },
  {
    id: 6,
    startTime: "16:00",
    endTime: "16:30",
    patientName: "Elisa Arenas",
    type: "Session 2 of 8",
    kind: "session",
  },
  {
    id: 7,
    startTime: "17:00",
    endTime: "17:30",
    patientName: "Rodrigo Quesada",
    type: "Session 5 of 6",
    kind: "session",
  },
];

export async function getAppointments() {
  return FAKE_APPOINTMENTS;
}
