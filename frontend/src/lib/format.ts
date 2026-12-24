export function formatMissionCode(id: number): string {
  return `MSN-${String(id).padStart(3, "0")}`;
}

export function formatPlanetCode(index: number): string {
  return `PLT-${String(index + 1).padStart(2, "0")}`;
}

export function formatShortTimestamp(iso: string | null): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");
  return `${month}-${day} ${hours}:${minutes}`;
}

export function isSameLocalDay(iso: string | null, reference: Date): boolean {
  if (!iso) return false;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return false;
  return (
    parsed.getFullYear() === reference.getFullYear() &&
    parsed.getMonth() === reference.getMonth() &&
    parsed.getDate() === reference.getDate()
  );
}

export function getPriorityBadgeClass(priority: string): string {
  switch (priority) {
    case "critical":
      return "border-lavender/55 bg-lavender/15 text-lavender";
    case "high":
      return "border-violet/50 bg-violet/15 text-primary";
    case "medium":
      return "border-cyan/35 bg-cyan/10 text-cyan";
    default:
      return "border-hairline bg-navy text-muted";
  }
}

export function getStatusBadgeClass(status: string): string {
  return status === "completed"
    ? "border-cyan/40 bg-cyan/10 text-cyan"
    : "border-hairline bg-navy text-muted";
}
