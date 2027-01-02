// Exact event dates for Ticket Alerts: the fan sees and submits the same date.
/** One date a fan can choose for a Ticket Alert. */
export type AlertDate = { id: string; name: string; date: string; time?: string; venue?: string; city?: string };

export function parseAlertDates(raw?: string): AlertDate[] {
  try {
    const list = JSON.parse(raw ?? "[]");
    return Array.isArray(list) ? list.filter((d): d is AlertDate => Boolean(d && typeof d.id === "string" && d.id && typeof d.name === "string" && typeof d.date === "string")).slice(0, 40) : [];
  } catch {
    return [];
  }
}

export function alertDateLabel(d: Pick<AlertDate, "date" | "time">) {
  const when = new Date(`${d.date}T${d.time ?? "12:00:00"}`);
  if (Number.isNaN(when.getTime())) return d.date;
  return when.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", ...(d.time ? { hour: "numeric", minute: "2-digit" } : {}) });
}
