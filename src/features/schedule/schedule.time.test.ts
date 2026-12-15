import { describe, expect, it } from "vitest";
import {
  formatDuration,
  formatLongDate,
  isSameDay,
  toMinutes,
} from "@/features/schedule/schedule.time";

describe("toMinutes", () => {
  it("turns a time into minutes since midnight", () => {
    expect(toMinutes("09:45")).toBe(585);
  });

  it("handles midnight", () => {
    expect(toMinutes("00:00")).toBe(0);
  });
});

describe("formatDuration", () => {
  it("shows only minutes under an hour", () => {
    expect(formatDuration(45)).toBe("45 min");
  });

  it("shows only hours on the exact hour", () => {
    expect(formatDuration(120)).toBe("2 h");
  });

  it("shows hours and minutes", () => {
    expect(formatDuration(195)).toBe("3 h 15 min");
  });

  it("shows zero minutes for an empty day", () => {
    expect(formatDuration(0)).toBe("0 min");
  });
});

describe("isSameDay", () => {
  it("ignores the time of day", () => {
    expect(isSameDay(new Date(2026, 11, 4, 8), new Date(2026, 11, 4, 20))).toBe(true);
  });

  it("tells consecutive days apart", () => {
    expect(isSameDay(new Date(2026, 11, 4), new Date(2026, 11, 5))).toBe(false);
  });
});

describe("formatLongDate", () => {
  it("writes the weekday and month in spanish", () => {
    expect(formatLongDate(new Date(2026, 11, 14))).toBe("lunes, 14 de diciembre");
  });
});
