/** Version 1 shape from Curva's source-backed performer API. No local sale time inference. */
export type TicketPlanWindow = {
  label: string; kind: "presale" | "general"; status: "reported" | "date-only" | "conflict" | "unknown" | "stale" | "invalid";
  detail: string; sources: string[]; checkedOn: string[];
};
export type TicketPlanCity = {
  eventDate: string; city: string; region: string; venue: string; dateLabel: string; timeZone: string;
  primarySeller?: "Ticketmaster" | "SeatGeek"; officialInfoUrl: string; windows: TicketPlanWindow[];
};
export type TicketPlan = {
  version: 1; webPath: "/ticket-plan/bon-jovi";
  registration: { signupUrl: string; sourceUrl: string; checkedOn: string; detail: string };
  cities: TicketPlanCity[];
};
const officialHosts = new Set(["www.bonjovi.com", "www.mlb.com", "www.ticketmaster.com", "nissanstadium.com", "support.seatgeek.com"]);
const text = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const day = (value: unknown): value is string => text(value) && /^\d{4}-\d{2}-\d{2}$/.test(value);
const statuses = new Set(["reported", "date-only", "conflict", "unknown", "stale", "invalid"]);
export function isOfficialPlanUrl(value: unknown): value is string {
  if (!text(value)) return false;
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password && !u.port && officialHosts.has(u.hostname);
  } catch { return false; }
}
export function ticketPlanFor(value: unknown, performer: string): TicketPlan | undefined {
  if (performer !== "bon-jovi" || !value || typeof value !== "object") return undefined;
  const plan = value as TicketPlan;
  if (plan.version !== 1 || plan.webPath !== "/ticket-plan/bon-jovi" || !plan.registration ||
      !isOfficialPlanUrl(plan.registration.signupUrl) || !isOfficialPlanUrl(plan.registration.sourceUrl) ||
      !day(plan.registration.checkedOn) || !text(plan.registration.detail) || !Array.isArray(plan.cities) || !plan.cities.length || plan.cities.length > 3) return undefined;
  if (!plan.cities.every((c) => c && day(c.eventDate) && text(c.city) && text(c.region) && text(c.venue) && text(c.dateLabel) &&
      text(c.timeZone) && isOfficialPlanUrl(c.officialInfoUrl) && (!c.primarySeller || ["Ticketmaster", "SeatGeek"].includes(c.primarySeller)) &&
      Array.isArray(c.windows) && c.windows.every((w) => w && text(w.label) && ["presale", "general"].includes(w.kind) && statuses.has(w.status) &&
        text(w.detail) && Array.isArray(w.sources) && w.sources.every(isOfficialPlanUrl) && Array.isArray(w.checkedOn) && w.checkedOn.every(day)))) return undefined;
  return plan;
}
/** Never repeat raw Ticketmaster windows for a city date already owned by the reviewed plan. */
export function withoutPlanDates<T extends { date: string }>(dates: readonly T[], plan?: TicketPlan): T[] {
  const owned = new Set(plan?.cities.map((c) => c.eventDate) ?? []);
  return dates.filter((d) => !owned.has(d.date));
}
export function otherPlanSales<T extends { dates: { date: string }[] }>(sales: readonly T[], plan?: TicketPlan): T[] {
  if (!plan) return [...sales];
  return sales.map((sale) => ({ ...sale, dates: withoutPlanDates(sale.dates, plan) })).filter((sale) => sale.dates.length) as T[];
}
export function isBonJoviSale(sale: { performer?: string; title: string }) {
  return /^bon jovi(?:$|\b)/i.test((sale.performer ?? sale.title).trim()) && !/tribute|cover/i.test(sale.performer ?? sale.title);
}
export const ticketPlanShareUrl = "https://joincurva.com/ticket-plan/bon-jovi?utm_source=curva_app&utm_medium=referral&utm_campaign=ticket_plan_share";
export function freshTicketPlanReturn(raw: string | null, now: number) {
  const saved = Number(raw);
  return raw !== null && Number.isFinite(saved) && saved > 0 && now >= saved && now - saved <= 30 * 60 * 1000;
}
