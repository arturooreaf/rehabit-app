import { create } from "zustand";
import type { Patient } from "@/features/patients/patients.service";
import { getPatients } from "@/features/patients/patients.service";

interface PatientState {
  patients: Patient[];
  isLoading: boolean;
  loadPatients: () => Promise<void>;
}
export const usePatientStore = create<PatientState>()((set) => ({
  patients: [],
  isLoading: false,
  loadPatients: async () => {
    set({ isLoading: true });
    const patients = await getPatients();
    set({ patients, isLoading: false });
  },
}));
