import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import PatientsPage from "@/features/patients/PatientsPage";
import type { Patient } from "@/features/patients/patients.schemas";

interface PatientsPageState {
  patients: Patient[];
  status: "idle" | "loading" | "success" | "error";
  errorMessage: string | null;
  loadPatients: () => Promise<void>;
}

// Server rendering reads a zustand store's initial state only, so the test
// hands the page a plain state it can change between renders
const patientState = vi.hoisted(() => ({ current: {} as PatientsPageState }));

vi.mock("@/features/patients/patients.store", () => ({
  usePatientStore: <T,>(selector: (state: PatientsPageState) => T): T =>
    selector(patientState.current),
}));

function renderPatients(state: Omit<PatientsPageState, "loadPatients">): string {
  patientState.current = { ...state, loadPatients: async () => {} };
  return renderToString(<PatientsPage />);
}

describe("PatientsPage", () => {
  it("shows loading, not the empty state, before the first load", () => {
    const html = renderPatients({ patients: [], status: "idle", errorMessage: null });

    expect(html).not.toContain("No patients yet");
    expect(html).toContain('data-slot="skeleton"');
  });

  it("shows the empty state once an empty list arrives", () => {
    const html = renderPatients({ patients: [], status: "success", errorMessage: null });

    expect(html).toContain("No patients yet");
  });

  it("shows the error and a retry button when the load fails", () => {
    const html = renderPatients({
      patients: [],
      status: "error",
      errorMessage: "Failed to fetch",
    });

    expect(html).toContain("Could not load the patients");
    expect(html).toContain("Failed to fetch");
    expect(html).toContain("Retry");
    expect(html).not.toContain("No patients yet");
  });
});
