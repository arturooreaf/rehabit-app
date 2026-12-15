import { create } from "zustand";
import type { Appointment } from "@/features/schedule/schedule.schemas";
import { getAppointments } from "@/features/schedule/schedule.service";

interface ScheduleState {
  selectedDate: Date;
  appointments: Appointment[];
  isLoading: boolean;
  loadAppointments: () => Promise<void>;
  changeDayBy: (days: number) => void;
  goToToday: () => void;
  reset: () => void;
}

// A load still waiting for the api when the session ends must not bring the
// previous user's appointments back
let resetCount = 0;

export const useScheduleStore = create<ScheduleState>()((set, get) => ({
  selectedDate: new Date(),
  appointments: [],
  isLoading: false,
  loadAppointments: async () => {
    const resetCountAtStart = resetCount;
    set({ isLoading: true });
    const appointments = await getAppointments(get().selectedDate);
    if (resetCountAtStart !== resetCount) {
      return;
    }
    set({ appointments, isLoading: false });
  },
  changeDayBy: (days) => {
    const nextDate = new Date(get().selectedDate);
    nextDate.setDate(nextDate.getDate() + days);
    set({ selectedDate: nextDate });
  },
  goToToday: () => set({ selectedDate: new Date() }),
  reset: () => {
    resetCount += 1;
    set({ selectedDate: new Date(), appointments: [], isLoading: false });
  },
}));
