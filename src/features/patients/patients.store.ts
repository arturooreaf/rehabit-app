import { create } from "zustand";
import type { Patient } from "@/features/patients/patients.service";
import { getPatients } from "@/features/patients/patients.service";

interface PatientState {
  patients: Patient[];
  isLoading: boolean;
  loadPatients: () => Promise<void>;
  reset: () => void;
}

// A load still waiting for the api when the session ends must not bring the
// previous user's patients back
let resetCount = 0;

export const usePatientStore = create<PatientState>()((set) => ({
  patients: [],
  isLoading: false,
  loadPatients: async () => {
    const resetCountAtStart = resetCount;
    set({ isLoading: true });
    try {
      const patients = await getPatients();
      if (resetCountAtStart === resetCount) {
        set({ patients });
      }
    } catch {
      // The store has no error state yet: keep the last list rather than an
      // endless spinner, and an ended session is already sent to the login
    } finally {
      if (resetCountAtStart === resetCount) {
        set({ isLoading: false });
      }
    }
  },
  reset: () => {
    resetCount += 1;
    set({ patients: [], isLoading: false });
  },
}));
