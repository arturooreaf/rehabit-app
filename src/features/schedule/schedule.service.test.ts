import { afterEach, describe, expect, it, vi } from "vitest";
import { getAppointments } from "@/features/schedule/schedule.service";

afterEach(() => {
  vi.useRealTimers();
});

async function getAppointmentsWithoutDelay(date: Date) {
  vi.useFakeTimers();
  const pending = getAppointments(date);
  await vi.runAllTimersAsync();
  return pending;
}

describe("getAppointments (demo data)", () => {
  it("returns valid appointments on a weekday", async () => {
    const appointments = await getAppointmentsWithoutDelay(new Date(2026, 11, 14));

    expect(appointments).toHaveLength(5);
  });

  it("returns no appointments on a weekend", async () => {
    expect(await getAppointmentsWithoutDelay(new Date(2026, 11, 13))).toEqual([]);
  });
});
