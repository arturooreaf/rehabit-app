import { afterEach, describe, expect, it, vi } from "vitest";
import { getAppointments } from "@/features/schedule/schedule.service";
import { useScheduleStore } from "@/features/schedule/schedule.store";
import type { Appointment } from "@/features/schedule/schedule.schemas";

vi.mock("@/features/schedule/schedule.service", () => ({
  getAppointments: vi.fn(),
}));

const getAppointmentsMock = vi.mocked(getAppointments);

const appointment: Appointment = {
  id: 1,
  startTime: "09:00",
  endTime: "09:45",
  patientName: "Lucía Ferrer",
  type: "Initial assessment",
  kind: "assessment",
};

afterEach(() => {
  useScheduleStore.getState().reset();
  getAppointmentsMock.mockReset();
  vi.useRealTimers();
});

describe("schedule store", () => {
  it("loads the appointments of the selected day", async () => {
    getAppointmentsMock.mockResolvedValue([appointment]);

    await useScheduleStore.getState().loadAppointments();

    expect(getAppointmentsMock).toHaveBeenCalledWith(useScheduleStore.getState().selectedDate);
    expect(useScheduleStore.getState().appointments).toEqual([appointment]);
  });

  it("reset forgets the appointments and goes back to today", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 2, 10, 12));
    getAppointmentsMock.mockResolvedValue([appointment]);
    await useScheduleStore.getState().loadAppointments();
    useScheduleStore.getState().changeDayBy(3);

    useScheduleStore.getState().reset();

    const state = useScheduleStore.getState();
    expect(state.appointments).toEqual([]);
    expect(state.isLoading).toBe(false);
    expect(state.selectedDate.getDate()).toBe(10);
  });

  it("a load that finishes after a reset does not bring the appointments back", async () => {
    let answer: (appointments: Appointment[]) => void = () => {};
    getAppointmentsMock.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    const pending = useScheduleStore.getState().loadAppointments();
    useScheduleStore.getState().reset();
    answer([appointment]);
    await pending;

    expect(useScheduleStore.getState().appointments).toEqual([]);
    expect(useScheduleStore.getState().isLoading).toBe(false);
  });
});
