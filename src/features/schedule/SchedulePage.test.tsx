import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import SchedulePage from "@/features/schedule/SchedulePage";
import type { Appointment } from "@/features/schedule/schedule.schemas";

interface SchedulePageState {
  selectedDate: Date | null;
  appointments: Appointment[];
  status: "idle" | "loading" | "success" | "error";
  errorMessage: string | null;
  loadAppointments: () => Promise<void>;
  changeDayBy: (days: number) => void;
  goToToday: () => void;
}

// Server rendering reads a zustand store's initial state only, so the test
// hands the page a plain state it can change between renders
const scheduleState = vi.hoisted(() => ({ current: {} as SchedulePageState }));

vi.mock("@/features/schedule/schedule.store", () => ({
  useScheduleStore: <T,>(selector: (state: SchedulePageState) => T): T =>
    selector(scheduleState.current),
}));

function renderSchedule(
  state: Pick<SchedulePageState, "appointments" | "status" | "errorMessage">,
): string {
  scheduleState.current = {
    ...state,
    selectedDate: null,
    loadAppointments: async () => {},
    changeDayBy: () => {},
    goToToday: () => {},
  };
  return renderToString(<SchedulePage />);
}

describe("SchedulePage", () => {
  it("tells the user the appointments are demo data", () => {
    const html = renderSchedule({ appointments: [], status: "success", errorMessage: null });

    expect(html).toContain("Demo data");
  });

  it("shows loading, not the empty state, before the first load", () => {
    const html = renderSchedule({ appointments: [], status: "idle", errorMessage: null });

    expect(html).not.toContain("No appointments on this day");
    expect(html).toContain('data-slot="skeleton"');
  });

  it("shows the error and a retry button when the load fails", () => {
    const html = renderSchedule({
      appointments: [],
      status: "error",
      errorMessage: "Failed to fetch",
    });

    expect(html).toContain("Could not load the appointments");
    expect(html).toContain("Failed to fetch");
    expect(html).toContain("Retry");
    expect(html).not.toContain("No appointments on this day");
  });
});
