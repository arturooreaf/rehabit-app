import { create } from "zustand";
import type { Appointment } from "@/features/schedule/schedule.schemas";
import { getAppointments } from "@/features/schedule/schedule.service";
import { loadErrorMessage } from "@/shared/api/load-error-message";

type LoadStatus = "idle" | "loading" | "success" | "error";

interface ScheduleState {
  selectedDate: Date | null;
  appointments: Appointment[];
  status: LoadStatus;
  errorMessage: string | null;
  loadAppointments: () => Promise<void>;
  changeDayBy: (days: number) => void;
  goToToday: () => void;
  reset: () => void;
}

let latestRequestId = 0;

export const useScheduleStore = create<ScheduleState>()((set, get) => ({
  selectedDate: null,
  appointments: [],
  status: "idle",
  errorMessage: null,
  loadAppointments: async () => {
    latestRequestId += 1;
    const requestId = latestRequestId;
    set({ status: "loading", errorMessage: null });
    try {
      const appointments = await getAppointments(get().selectedDate ?? new Date());
      if (requestId === latestRequestId) {
        set({ appointments, status: "success" });
      }
    } catch (error) {
      if (requestId === latestRequestId) {
        set({ appointments: [], status: "error", errorMessage: loadErrorMessage(error) });
      }
    }
  },
  changeDayBy: (days) => {
    const nextDate = new Date(get().selectedDate ?? new Date());
    nextDate.setDate(nextDate.getDate() + days);
    set({ selectedDate: nextDate });
    void get().loadAppointments();
  },
  goToToday: () => {
    set({ selectedDate: null });
    void get().loadAppointments();
  },
  reset: () => {
    latestRequestId += 1;
    set({ selectedDate: null, appointments: [], status: "idle", errorMessage: null });
  },
}));
