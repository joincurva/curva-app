/** Shared, versioned public API contract. No private plan fields appear in a share URL. */
export type MissionOutcome = "looking" | "registered" | "still_looking" | "got_tickets";
export type MissionAlert = "none" | "active" | "paused" | "pending" | "different";
export type MissionWindow = { label: string; start: string; kind: "presale" | "onsale"; timeZone: string };
export type MissionEvent = {
  id: string; name: string; date: string; venue: string; city: string;
  performer?: string; officialUrl?: string; saleStatus?: string; checkedAt?: string;
  sourceStatus: "reported" | "provisional" | "unknown"; sourceNotice?: string; guidePath?: string; sourceUrl?: string;
  windows: MissionWindow[];
};
export type TicketMission = {
  event: MissionEvent; quantity: number; maximumPricePerTicket: number | null;
  outcome: MissionOutcome; alert: MissionAlert; reminder: "on" | "off" | "not-watching"; fanEventId?: string; updatedAt: string;
};
export type MissionResponse = { version: 1; authenticated: boolean; plans: TicketMission[]; preview?: MissionEvent };
export const validMissionId = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{1,120}$/.test(value);
export function missionCriteria(quantity: string, budget: string) {
  if (!/^\d+$/.test(quantity.trim())) return undefined;
  const q = Number(quantity);
  const b = budget.trim() === "" ? null : Number(budget);
  if (!Number.isInteger(q) || q < 1 || q > 20 || (b !== null && (!/^\d+(\.\d{1,2})?$/.test(budget.trim()) || !Number.isFinite(b) || b <= 0 || b > 100000))) return undefined;
  return { quantity: q, maximumPricePerTicket: b };
}
export function missionSharePath(id: string) {
  if (!validMissionId(id)) return "/ticket-plans";
  return `/ticket-plans?event=${encodeURIComponent(id)}&src=friend`;
}
export const outcomeLabels: Record<MissionOutcome, string> = {
  looking: "Looking for tickets", registered: "Registration marked complete",
  still_looking: "Still looking", got_tickets: "Tickets secured (fan reported)",
};
export function missionNextStep(event: MissionEvent, outcome: MissionOutcome, now = Date.now()) {
  if (outcome === "got_tickets") return { title: "Get ready for show day", body: "Your fan-reported ticket outcome is saved. Open My Shows for venue information and planning." };
  if (/cancel|postpon/i.test(event.saleStatus ?? "")) return { title: "Confirm the event status", body: "The seller listing reports a cancellation or postponement. Check the official seller or venue before making plans." };
  if (event.sourceStatus !== "reported") return { title: "Confirm sale details", body: event.sourceNotice ?? "Curva does not have a recent confirmed listing for this event. Check the official source; do not rely on an unverified time." };
  const upcoming = event.windows.find((w) => Date.parse(w.start) > now);
  if (outcome === "still_looking") return { title: "Find the next legitimate opportunity", body: upcoming ? "Review the next seller-listed window and its eligibility. Check official availability and other dates; there is no guaranteed inventory." : "Check the official seller for releases and other dates. A supported alert can watch listing changes, but cannot guarantee tickets." };
  if (upcoming?.kind === "presale") return outcome === "registered"
    ? { title: "Prepare for the listed presale", body: "You marked registration complete. Confirm your eligibility, access code if required, and seller account before the window." }
    : { title: "Check presale access", body: "Confirm registration, eligibility and any required code with the official seller. Curva has not registered you or secured access." };
  if (upcoming) return { title: "Prepare for general on-sale", body: "Confirm the seller-listed time, account and budget. The ticket seller controls inventory and checkout." };
  return { title: "Check the official seller", body: "No future eligible sale time is confirmed in Curva's current listing. Check availability and supported alternatives directly." };
}
/** Only an exact criteria match with a currently active verified alert counts. */
export function missionAlertState(alerts: readonly { quantity: number; maximumPricePerTicket: number | null; status: string; marketPreference: string | null; notificationPreference: string | null; verified: boolean }[], quantity: number, budget: number | null): MissionAlert {
  const match = alerts.filter(a => a.quantity === quantity && a.maximumPricePerTicket === budget && a.marketPreference === "primary" && (a.notificationPreference === "email" || a.notificationPreference === "email-and-in-app"));
  if (match.some(a => a.status === "active" && a.verified)) return "active";
  if (match.some(a => a.status === "paused")) return "paused";
  if (match.some(a => a.status === "pending" || a.status === "active")) return "pending";
  return alerts.some(a => ["active", "paused", "pending"].includes(a.status)) ? "different" : "none";
}
export function alertLabel(state: MissionAlert) {
  switch (state) {
    case "active": return "Email alert enabled (delivery not confirmed)";
    case "paused": return "Email alert paused";
    case "pending": return "Email alert awaiting confirmation";
    case "different": return "An existing alert has different criteria";
    default: return "No matching email alert enabled";
  }
}
