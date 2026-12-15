import { create } from "zustand";
import type { Patient } from "@/features/patients/patients.schemas";
import { getPatients } from "@/features/patients/patients.service";
import { loadErrorMessage } from "@/shared/api/load-error-message";

type LoadStatus = "idle" | "loading" | "success" | "error";

interface PatientState {
  patients: Patient[];
  status: LoadStatus;
  errorMessage: string | null;
  loadPatients: () => Promise<void>;
  reset: () => void;
}

// Only the latest load may write: an older one that answers late, or one still
// waiting when the session ends, must not bring stale or another user's patients back
let latestRequestId = 0;

export const usePatientStore = create<PatientState>()((set) => ({
  patients: [],
  status: "idle",
  errorMessage: null,
  loadPatients: async () => {
    latestRequestId += 1;
    const requestId = latestRequestId;
    set({ status: "loading", errorMessage: null });
    try {
      const patients = await getPatients();
      if (requestId === latestRequestId) {
        set({ patients, status: "success" });
      }
    } catch (error) {
      if (requestId === latestRequestId) {
        set({ status: "error", errorMessage: loadErrorMessage(error) });
      }
    }
  },
  reset: () => {
    latestRequestId += 1;
    set({ patients: [], status: "idle", errorMessage: null });
  },
}));
