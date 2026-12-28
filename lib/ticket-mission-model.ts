/** Shared, versioned public API contract. No private plan fields appear in a share URL. */
export type MissionOutcome = "looking" | "registered" | "still_looking" | "got_tickets";
export type MissionAlert = "none" | "active" | "paused" | "pending" | "different";
export type MissionWindow = { label: string; start: string; kind: "presale" | "onsale"; timeZone: string };
export type MissionEvent = {
  id: string; name: string; date: string; venue: string; city: string;
  performer?: string; officialUrl?: string; saleStatus?: string; checkedAt?: string;
  sourceStatus: "reported" | "provisional" | "unknown"; sourceNotice?: string; guidePath?: string; sourceUrl?: string;
  windows: MissionWindow[]; recentWindow?: MissionWindow; eventTimeZone?: string;
};
export type TicketMission = {
  event: MissionEvent; quantity: number; maximumPricePerTicket: number | null;
  outcome: MissionOutcome; alert: MissionAlert; alertHealth?: MissionAlertHealth; reminder: "on" | "off" | "not-watching"; fanEventId?: string; updatedAt: string;
};
export type MissionAlternative={event:MissionEvent;sameMarket:boolean};
export type MissionRecovery={version:1;eventId:string;status:"matches"|"no-matches"|"no-identity";alternatives:MissionAlternative[]};
export type MissionMutation={action:"save";eventId:string;quantity:number;maximumPricePerTicket:number|null;source?:string}|{action:"outcome";eventId:string;outcome:MissionOutcome}|{action:"remove";eventId:string};
export type MissionResponse = { version: 1; authenticated: boolean; plans: TicketMission[]; preview?: MissionEvent };
/** A successful HTTP response is not proof of the exact persisted action. */
export function missionMutationConfirmed(input:MissionMutation,plans:readonly TicketMission[]) {
  const plan=plans.find(p=>p.event.id===input.eventId);
  if(input.action==="remove")return !plan;
  if(!plan)return false;
  if(input.action==="save")return plan.quantity===input.quantity&&plan.maximumPricePerTicket===input.maximumPricePerTicket;
  return plan.outcome===input.outcome&&(input.outcome!=="got_tickets"||!!plan.fanEventId);
}
export function recoveryPath(id:string) {
  return validMissionId(id)?`/api/ticket-plans/recovery?eventId=${encodeURIComponent(id)}`:undefined;
}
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
const DAY = 86_400_000;
const HOUR = 3_600_000;
export const MISSION_SOURCE_MAX_AGE = 7 * DAY;
export const MISSION_RECENT_SALE_AGE = DAY;
export function missionDisrupted(event: MissionEvent) {
  return /cancel|postpon|resched/i.test(event.saleStatus ?? "");
}
/** Keep same-day events actionable. If the venue zone is unknown, allow the last UTC-12 calendar day. */
export function missionEventPassed(event: MissionEvent, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(event.date)) return false;
  const midnight = Date.parse(event.date + "T00:00:00Z");
  if (!Number.isFinite(midnight) || new Date(midnight).toISOString().slice(0,10) !== event.date) return false;
  if (event.eventTimeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-US",{timeZone:event.eventTimeZone, year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(now));
      const part=(key:string)=>parts.find(p=>p.type===key)?.value;
      return `${part("year")}-${part("month")}-${part("day")}` > event.date;
    } catch {}
  }
  return now >= midnight + DAY + 12 * HOUR;
}
export function missionSourceCurrent(event: MissionEvent, now = Date.now()) {
  const checked = Date.parse(event.checkedAt ?? "");
  return event.sourceStatus === "reported" && Number.isFinite(checked) && checked <= now && now-checked <= MISSION_SOURCE_MAX_AGE;
}
export type MissionSaleFocus = { phase:"upcoming"|"soon"|"imminent"|"start-passed"; window:MissionWindow; startsIn?:string };
/** A clock transition does not establish availability, queue access or eligibility. */
export function missionSaleFocus(event: MissionEvent, outcome: MissionOutcome, now = Date.now()): MissionSaleFocus | undefined {
  if (outcome==="got_tickets" || missionDisrupted(event) || missionEventPassed(event,now) || !missionSourceCurrent(event,now)) return undefined;
  const windows = [...event.windows, ...(event.recentWindow?[event.recentWindow]:[])].filter(w =>
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(w.start) && Number.isFinite(Date.parse(w.start))
    && (w.kind==="presale"||w.kind==="onsale") && !!w.timeZone
  ).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
  const next=windows.find(w=>Date.parse(w.start)>now);
  const last=windows.filter(w=>Date.parse(w.start)<=now && now-Date.parse(w.start)<=MISSION_RECENT_SALE_AGE).at(-1);
  if (last && (!next || Date.parse(next.start)-now>HOUR)) return {phase:"start-passed",window:last};
  if (!next) return undefined;
  const left=Date.parse(next.start)-now;
  const minutes=Math.max(1,Math.ceil(left/60_000)), hours=Math.floor(minutes/60), days=Math.floor(hours/24);
  const startsIn=days>0?`${days}d ${hours%24}h`:hours>0?`${hours}h ${minutes%60}m`:`${minutes} min`;
  return {phase:left<=HOUR?"imminent":left<=DAY?"soon":"upcoming",window:next,startsIn};
}
export function missionCalendarPath(event: MissionEvent, focus: MissionSaleFocus | undefined, now = Date.now()) {
  if (!focus || focus.phase==="start-passed" || Date.parse(focus.window.start)<=now || !missionSourceCurrent(event,now) || !validMissionId(event.id)) return undefined;
  return `/api/ticket-plans/calendar?eventId=${encodeURIComponent(event.id)}&start=${encodeURIComponent(focus.window.start)}&kind=${focus.window.kind}`;
}
export function missionNextStep(event: MissionEvent, outcome: MissionOutcome, now = Date.now()) {
  if (missionDisrupted(event)) return { title: "Confirm the event status", body: "The seller listing reports a cancellation, postponement or rescheduling. Check the official seller or venue before making plans." };
  if (missionEventPassed(event,now)) return { title: "This event date has passed", body: "Review My Shows if you attended, or find another date." };
  if (outcome === "got_tickets") return { title: "Get ready for show day", body: "Your fan-reported ticket outcome is saved. Open My Shows for venue information and planning." };
  if (!missionSourceCurrent(event,now)) return { title: "Confirm sale details", body: event.sourceNotice ?? "Curva does not have a recent confirmed listing for this event. Check the official source; do not rely on an unverified time." };
  const focus=missionSaleFocus(event,outcome,now);
  if (focus?.phase==="start-passed") return { title: "Check the official seller now", body: "A seller-listed start time has passed. The seller controls whether the sale is open, your access and inventory. If you miss out, keep your plan and check other dates." };
  if (focus?.phase==="imminent") return { title: "Your listed sale starts soon", body: "Confirm the latest time and eligibility on the official site. Sign into your seller account, review quantity and total cost, and follow the seller's queue instructions. Curva cannot hold tickets." };
  if (outcome === "still_looking") return { title: "Find the next legitimate opportunity", body: focus ? "Review the next seller-listed window and its eligibility. Check official availability and other dates; there is no guaranteed inventory." : "Check the official seller for releases and other dates. A supported alert can watch listing changes, but cannot guarantee tickets." };
  if (focus?.window.kind === "presale") return outcome === "registered"
    ? { title: "Prepare for the listed presale", body: "You marked registration complete. Confirm your eligibility, access code if required, and seller account before the window." }
    : { title: "Check presale access", body: "Confirm registration, eligibility and any required code with the official seller. Curva has not registered you or secured access." };
  if (focus) return { title: "Prepare for general on-sale", body: "Confirm the seller-listed time, account and budget. The ticket seller controls inventory and checkout." };
  return { title: "Check the official seller", body: "No future eligible sale time is confirmed in Curva's current listing. Check availability and supported alternatives directly." };
}
/** Prioritize a real, near-term ticket opportunity, not whichever plan was edited last. */
export function priorityMission(plans: readonly TicketMission[], now=Date.now()) {
  const phaseRank={imminent:0,"start-passed":1,soon:2,upcoming:3};
  return plans.filter(p=>p.outcome!=="got_tickets" && !missionDisrupted(p.event) && !missionEventPassed(p.event,now)).map(p=>{
    const focus=missionSaleFocus(p.event,p.outcome,now);
    const date=Date.parse(p.event.date+"T00:00:00Z");
    return {p,rank:focus?phaseRank[focus.phase]:4,when:focus?Date.parse(focus.window.start):Number.isFinite(date)?date:Infinity};
  }).sort((a,b)=>a.rank-b.rank || a.when-b.when || b.p.updatedAt.localeCompare(a.p.updatedAt))[0]?.p;
}
export type MissionAlertRecord={quantity:number;maximumPricePerTicket:number|null;status:string;marketPreference:string|null;notificationPreference:string|null;verified:boolean;lastCheckedAt?:string;lastProviderSuccessAt?:string;failed?:boolean};
export type MissionAlertHealth={state:"waiting"|"checked"|"retrying";lastSuccessfulCheck?:string};
function matchingAlerts(alerts:readonly MissionAlertRecord[],quantity:number,budget:number|null) {
  return alerts.filter(a=>a.quantity===quantity&&a.maximumPricePerTicket===budget&&a.marketPreference==="primary"&&(a.notificationPreference==="email"||a.notificationPreference==="email-and-in-app"));
}
/** Only an exact criteria match with a currently active verified alert counts. */
export function missionAlertState(alerts: readonly MissionAlertRecord[], quantity:number, budget:number|null):MissionAlert {
  const match=matchingAlerts(alerts,quantity,budget);
  if(match.some(a=>a.status==="active"&&a.verified))return "active";
  if(match.some(a=>a.status==="paused"))return "paused";
  if(match.some(a=>a.status==="pending"||a.status==="active"))return "pending";
  return alerts.some(a=>["active","paused","pending"].includes(a.status))?"different":"none";
}
export function missionAlertHealth(alerts:readonly MissionAlertRecord[],quantity:number,budget:number|null,now=Date.now()):MissionAlertHealth|undefined {
  const match=matchingAlerts(alerts,quantity,budget).filter(a=>a.status==="active"&&a.verified);
  if(!match.length)return undefined;
  const safeTime=(s?:string)=>s&&Number.isFinite(Date.parse(s))&&Date.parse(s)<=now?s:undefined;
  const successes=match.map(a=>safeTime(a.lastProviderSuccessAt)).filter((s):s is string=>!!s).sort();
  const lastSuccessfulCheck=successes.at(-1);
  const latest=match.slice().sort((a,b)=>(safeTime(b.lastCheckedAt)??"").localeCompare(safeTime(a.lastCheckedAt)??""))[0];
  return {state:latest?.failed?"retrying":lastSuccessfulCheck?"checked":"waiting",lastSuccessfulCheck};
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
