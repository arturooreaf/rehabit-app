import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useNow } from "@/shared/hooks/use-now";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 14, 9, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useNow", () => {
  it("starts at the current time", () => {
    const { result } = renderHook(() => useNow(60_000));

    expect(result.current).toEqual(new Date(2026, 11, 14, 9, 0));
  });

  it("moves forward once every interval", () => {
    const { result } = renderHook(() => useNow(60_000));

    act(() => {
      vi.advanceTimersByTime(59_999);
    });
    expect(result.current).toEqual(new Date(2026, 11, 14, 9, 0));

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toEqual(new Date(2026, 11, 14, 9, 1));
  });

  it("stops the timer when the component unmounts", () => {
    const { unmount } = renderHook(() => useNow(60_000));

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
