import { create } from "zustand";
import type { Appointment } from "@/features/schedule/schedule.types";
import { getAppointments } from "@/features/schedule/schedule.service";
interface ScheduleState {
  appointments: Appointment[];
  isLoading: boolean;
  loadAppointments: () => Promise<void>;
}

export const useScheduleStore = create<ScheduleState>()((set) => ({
  appointments: [],
  isLoading: false,
  loadAppointments: async () => {
    set({ isLoading: true });
    const appointments = await getAppointments();
    set({ appointments, isLoading: false });
  },
}));
