export function getInitials(fullName: string): string {
  // Names typed by hand carry stray, doubled or non-breaking spaces
  const words = fullName.trim().split(/\s+/);
  const first = words[0]?.[0] ?? "";
  const second = words[1]?.[0] ?? "";
  return (first + second).toUpperCase();
}
