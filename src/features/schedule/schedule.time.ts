// Spanish as written in Spain, the only language the app ships
const displayLocale = "es-ES";

// A wrong time would otherwise turn into NaN and silently break every total
export function toMinutes(time: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) {
    throw new RangeError(`Expected a HH:MM time, got "${time}"`);
  }
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const formatHours = new Intl.NumberFormat(displayLocale, {
    style: "unit",
    unit: "hour",
    unitDisplay: "short",
  });
  const formatMinutes = new Intl.NumberFormat(displayLocale, {
    style: "unit",
    unit: "minute",
    unitDisplay: "short",
  });
  if (hours === 0) {
    return formatMinutes.format(minutes);
  }
  if (minutes === 0) {
    return formatHours.format(hours);
  }
  return `${formatHours.format(hours)} ${formatMinutes.format(minutes)}`;
}

export function isSameDay(first: Date, second: Date): boolean {
  return first.toDateString() === second.toDateString();
}

export function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat(displayLocale, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}
