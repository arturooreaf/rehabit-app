import { z } from "zod";
import { type Appointment, AppointmentSchema } from "@/features/schedule/schedule.schemas";

export async function getAppointments(date: Date): Promise<Appointment[]> {
  const fakeNetworkDelayMs = 400;
  await new Promise((resolve) => setTimeout(resolve, fakeNetworkDelayMs));

  const dayOfWeek = date.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  if (isWeekend) {
    return [];
  }

  // Fake data until the back has an appointments endpoint filtered by owner.
  // It goes through the same schema the api answer will, so swapping it changes nothing else
  const fakeAppointments: unknown[] = [
    {
      id: 1,
      startTime: "09:00",
      endTime: "09:45",
      patientName: "Clara Palomo",
      type: "Valoración inicial",
      kind: "assessment",
    },
    {
      id: 2,
      startTime: "10:00",
      endTime: "10:30",
      patientName: "Juan Baeza",
      type: "Sesión 3 de 10",
      kind: "session",
    },
    {
      id: 3,
      startTime: "10:45",
      endTime: "11:15",
      patientName: "Marisol Godínez",
      type: "Sesión 7 de 10",
      kind: "session",
    },
    {
      id: 4,
      startTime: "11:30",
      endTime: "12:15",
      patientName: "José Delvalle",
      type: "Valoración inicial",
      kind: "assessment",
    },
    {
      id: 5,
      startTime: "13:00",
      endTime: "13:30",
      patientName: "Octavio Cervantes",
      type: "Revisión de evolución",
      kind: "review",
    },
    {
      id: 6,
      startTime: "16:00",
      endTime: "16:30",
      patientName: "Elisa Arenas",
      type: "Sesión 2 de 8",
      kind: "session",
    },
    {
      id: 7,
      startTime: "17:00",
      endTime: "17:30",
      patientName: "Rodrigo Quesada",
      type: "Sesión 5 de 6",
      kind: "session",
    },
  ];

  const firstIndex = date.getDate() % 3;
  return z.array(AppointmentSchema).parse(fakeAppointments.slice(firstIndex, firstIndex + 5));
}
