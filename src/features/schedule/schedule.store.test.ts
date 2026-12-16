import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Appointment, AppointmentSchema } from "@/features/schedule/schedule.schemas";
import { getAppointments } from "@/features/schedule/schedule.service";
import { useScheduleStore } from "@/features/schedule/schedule.store";
import { ApiError } from "@/shared/api/api-error";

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

const otherAppointment: Appointment = {
  id: 2,
  startTime: "10:00",
  endTime: "10:30",
  patientName: "Tomás Rivera",
  type: "Session 3 of 10",
  kind: "session",
};

function answerLater(): {
  promise: Promise<Appointment[]>;
  answer: (appointments: Appointment[]) => void;
} {
  let answer: (appointments: Appointment[]) => void = () => {};
  const promise = new Promise<Appointment[]>((resolve) => {
    answer = resolve;
  });
  return { promise, answer };
}

function requestedDay(callIndex: number): string | undefined {
  return getAppointmentsMock.mock.calls[callIndex]?.[0].toDateString();
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 2, 10, 12));
});

afterEach(() => {
  useScheduleStore.getState().reset();
  getAppointmentsMock.mockReset();
  vi.useRealTimers();
});

describe("schedule store", () => {
  it("starts idle on today", () => {
    const state = useScheduleStore.getState();

    expect(state.status).toBe("idle");
    expect(state.selectedDate).toBeNull();
  });

  it("loads the appointments of today, worked out when it loads", async () => {
    getAppointmentsMock.mockResolvedValue([appointment]);
    vi.setSystemTime(new Date(2026, 2, 11, 0, 1));

    await useScheduleStore.getState().loadAppointments();

    expect(requestedDay(0)).toBe(new Date(2026, 2, 11).toDateString());
    expect(useScheduleStore.getState().appointments).toEqual([appointment]);
    expect(useScheduleStore.getState().status).toBe("success");
  });

  it("is loading while the api has not answered", () => {
    getAppointmentsMock.mockReturnValue(answerLater().promise);

    void useScheduleStore.getState().loadAppointments();

    expect(useScheduleStore.getState().status).toBe("loading");
  });

  it("a failed load ends in error with a spanish message and drops the previous day", async () => {
    getAppointmentsMock.mockResolvedValueOnce([appointment]);
    await useScheduleStore.getState().loadAppointments();
    getAppointmentsMock.mockRejectedValueOnce(new ApiError(503, "Service Unavailable"));

    await expect(useScheduleStore.getState().loadAppointments()).resolves.toBeUndefined();

    expect(useScheduleStore.getState().status).toBe("error");
    expect(useScheduleStore.getState().errorMessage).toBe(
      "El servidor no responde ahora mismo. Inténtalo de nuevo en unos minutos.",
    );
    expect(useScheduleStore.getState().appointments).toEqual([]);
  });

  it("an answer the schema rejects ends in error without its technical message", async () => {
    const schemaResult = AppointmentSchema.safeParse({ ...appointment, kind: "Session" });
    if (schemaResult.success) {
      throw new Error("expected the schema to reject the appointment");
    }
    getAppointmentsMock.mockRejectedValueOnce(schemaResult.error);

    await useScheduleStore.getState().loadAppointments();

    expect(useScheduleStore.getState().status).toBe("error");
    expect(useScheduleStore.getState().errorMessage).toBe(
      "Algo ha ido mal. Inténtalo de nuevo más tarde.",
    );
  });

  it("a retry after an error loads the day and clears the error", async () => {
    getAppointmentsMock.mockRejectedValueOnce(new Error("Failed to fetch"));
    await useScheduleStore.getState().loadAppointments();
    getAppointmentsMock.mockResolvedValueOnce([appointment]);

    await useScheduleStore.getState().loadAppointments();

    const state = useScheduleStore.getState();
    expect(state.status).toBe("success");
    expect(state.errorMessage).toBeNull();
    expect(state.appointments).toEqual([appointment]);
  });

  it("changing the day loads the new day", () => {
    getAppointmentsMock.mockResolvedValue([]);

    useScheduleStore.getState().changeDayBy(1);

    expect(requestedDay(0)).toBe(new Date(2026, 2, 11).toDateString());
    expect(useScheduleStore.getState().status).toBe("loading");
  });

  it.each([
    { from: new Date(2026, 0, 31, 12), days: 1, to: new Date(2026, 1, 1) },
    { from: new Date(2026, 2, 1, 12), days: -1, to: new Date(2026, 1, 28) },
    { from: new Date(2028, 2, 1, 12), days: -1, to: new Date(2028, 1, 29) },
    { from: new Date(2026, 11, 31, 12), days: 1, to: new Date(2027, 0, 1) },
    { from: new Date(2026, 0, 1, 12), days: -1, to: new Date(2025, 11, 31) },
  ])("changeDayBy($days) from $from crosses the month end", ({ from, days, to }) => {
    vi.setSystemTime(from);
    getAppointmentsMock.mockResolvedValue([]);

    useScheduleStore.getState().changeDayBy(days);

    expect(useScheduleStore.getState().selectedDate?.toDateString()).toBe(to.toDateString());
  });

  it("goToToday goes back to today and loads it", () => {
    getAppointmentsMock.mockResolvedValue([]);
    useScheduleStore.getState().changeDayBy(5);

    useScheduleStore.getState().goToToday();

    expect(useScheduleStore.getState().selectedDate).toBeNull();
    expect(requestedDay(1)).toBe(new Date(2026, 2, 10).toDateString());
  });

  it("an old day that resolves last does not overwrite the new one", async () => {
    const oldDay = answerLater();
    const newDay = answerLater();
    getAppointmentsMock.mockReturnValueOnce(oldDay.promise).mockReturnValueOnce(newDay.promise);

    useScheduleStore.getState().changeDayBy(1);
    useScheduleStore.getState().changeDayBy(1);
    newDay.answer([otherAppointment]);
    await newDay.promise;
    oldDay.answer([appointment]);
    await oldDay.promise;

    const state = useScheduleStore.getState();
    expect(state.selectedDate?.toDateString()).toBe(new Date(2026, 2, 12).toDateString());
    expect(state.appointments).toEqual([otherAppointment]);
    expect(state.status).toBe("success");
  });

  it("an old day that fails last does not show an error over the new one", async () => {
    let failOldDay: (error: Error) => void = () => {};
    getAppointmentsMock
      .mockReturnValueOnce(
        new Promise((_, reject) => {
          failOldDay = reject;
        }),
      )
      .mockResolvedValueOnce([otherAppointment]);

    useScheduleStore.getState().changeDayBy(1);
    await useScheduleStore.getState().loadAppointments();
    failOldDay(new Error("Failed to fetch"));
    await Promise.resolve();

    expect(useScheduleStore.getState().status).toBe("success");
    expect(useScheduleStore.getState().errorMessage).toBeNull();
  });

  it("reset forgets the appointments and goes back to today", async () => {
    getAppointmentsMock.mockResolvedValue([appointment]);
    await useScheduleStore.getState().loadAppointments();
    useScheduleStore.getState().changeDayBy(3);

    useScheduleStore.getState().reset();

    const state = useScheduleStore.getState();
    expect(state.appointments).toEqual([]);
    expect(state.status).toBe("idle");
    expect(state.selectedDate).toBeNull();
  });

  it("a load that finishes after a reset does not bring the appointments back", async () => {
    const pendingLoad = answerLater();
    getAppointmentsMock.mockReturnValue(pendingLoad.promise);

    const pending = useScheduleStore.getState().loadAppointments();
    useScheduleStore.getState().reset();
    pendingLoad.answer([appointment]);
    await pending;

    expect(useScheduleStore.getState().appointments).toEqual([]);
    expect(useScheduleStore.getState().status).toBe("idle");
  });
});
