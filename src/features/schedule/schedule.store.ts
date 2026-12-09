import { create } from "zustand";
import type { Appointment } from "@/features/schedule/schedule.types";
import { getAppointments } from "@/features/schedule/schedule.service";

interface ScheduleState {
  selectedDate: Date;
  appointments: Appointment[];
  isLoading: boolean;
  loadAppointments: () => Promise<void>;
  changeDayBy: (days: number) => void;
  goToToday: () => void;
}

export const useScheduleStore = create<ScheduleState>()((set, get) => ({
  selectedDate: new Date(),
  appointments: [],
  isLoading: false,
  loadAppointments: async () => {
    set({ isLoading: true });
    const appointments = await getAppointments(get().selectedDate);
    set({ appointments, isLoading: false });
  },
  changeDayBy: (days) => {
    const nextDate = new Date(get().selectedDate);
    nextDate.setDate(nextDate.getDate() + days);
    set({ selectedDate: nextDate });
  },
  goToToday: () => set({ selectedDate: new Date() }),
}));
