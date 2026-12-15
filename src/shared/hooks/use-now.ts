import { useEffect, useState } from "react";

// A date read once while rendering freezes until something else re-renders,
// so labels such as "in progress" would go stale in a page left open
export function useNow(intervalMs: number): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const intervalId = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(intervalId);
  }, [intervalMs]);

  return now;
}
