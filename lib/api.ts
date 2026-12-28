import { safeNativeSales, annotateNativeDates, interMiamiNotice } from "./sale-source";
import { config } from "./config";
import { assertQARequestAllowed } from "./runtime-config";
import type { ApiError } from "./types";

let unauthorizedHandler: (() => void) | undefined;

export function configureUnauthorizedHandler(handler?: () => void) {
  unauthorizedHandler = handler;
}

function fallbackMessage(status: number) {
  if (status === 401) return "Your session has ended. Sign in again.";
  if (status === 403) return "Your account cannot perform that action.";
  if (status === 404) return "That item is no longer available.";
  if (status === 409) return "That change conflicts with newer information. Refresh and try again.";
  if (status === 429) return "Curva is receiving too many requests. Wait a moment and try again.";
  if (status >= 500) return "Curva is temporarily unavailable. Please try again.";
  return "Curva could not complete that request.";
}

export async function request<T>(
  path: string,
  init: RequestInit = {},
  token?: string,
): Promise<T> {
  assertQARequestAllowed(config.qaReadOnly, init, token);
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  let response: Response;
  try {
    response = await fetch(`${config.apiUrl}${path}`, {
      ...init,
      ...(config.qaReadOnly ? { redirect: "error" as const, credentials: "omit" as const } : {}),
      headers,
      signal: init.signal ?? controller.signal,
    });
  } catch (error) {
    throw new Error(
      error instanceof Error && error.name === "AbortError"
        ? "Curva took too long to respond. Check your connection and try again."
        : "Curva could not connect. Check your connection and try again.",
    );
  } finally {
    clearTimeout(timer);
  }
  const text = await response.text();
  let payload: Record<string, unknown>;
  try {
    payload = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(
      "Curva received an unreadable server response. Please try again.",
    );
  }
  if (!response.ok) {
    if (response.status === 401) unauthorizedHandler?.();
    const error = new Error(
      typeof payload.error === "string" && payload.error.includes(" ")
        ? payload.error
        : fallbackMessage(response.status),
    ) as ApiError;
    error.status = response.status;
    error.code = String(payload.error ?? "");
    error.payload = payload;
    throw error;
  }
  return payload as T;
}
export const getEvents = (params: URLSearchParams) =>
  request<{
    events: import("./types").Event[];
    meta?: { page: number; totalPages?: number; partial?: boolean;requiresClarification?:boolean;locationResolutionStatus?:"resolved"|"ambiguous"|"not-found" };
    entityOptions?:{id:string;name:string;city?:string}[];
    locationOptions?:{canonicalName:string;city:string;region:string}[];
    observedAt: string;
  }>(`/api/discovery/events?${params}`);
export const getPresales = (query = "") =>
  request<{ sales: import("./types").PresaleWindow[]; source: string }>(
    `/api/presales${query ? `?q=${encodeURIComponent(query)}` : ""}`,
  ).then(r=>({...r,sales:safeNativeSales(r.sales)}));
/** Explicitly enable sale reminders for this show. Confirm the response and saved event before showing success. */
export const saveSaleReminder = (
  date: import("./types").PresaleDate,
  token: string,
) =>
  request<import("./reminder-state").ReminderSaveResponse>(
    "/api/fan-events",
    {
      method: "POST",
      body: JSON.stringify({
        provider: "ticketmaster",
        providerEventId: date.id,
        eventName: date.name,
        eventDate: date.date.slice(0, 10),
        venueName: date.venue || undefined,
        city: date.city || undefined,
        officialUrl: date.officialUrl || undefined,
        state: "SAVED",
        source: "fan-declared",
        sourceReference: "app-presales",
        reminderIntent: "enable",
      }),
    },
    token,
  );
export const getMySales = (token: string) =>
  request<{ watching: number; sales: import("./types").MySale[] }>("/api/presales/mine", {}, token);

export type GoingInput = {
  id: string;
  name: string;
  date?: string;
  venue?: string;
  city?: string;
  officialUrl?: string;
};

/** The fan says they got tickets: the show moves to My Shows and sale reminders for it stop. */
export const markGoing = (event: GoingInput, token: string, sourceReference = "app-ticket-handoff") =>
  request<{ id: string }>(
    "/api/fan-events",
    {
      method: "POST",
      body: JSON.stringify({
        provider: "ticketmaster",
        providerEventId: event.id,
        eventName: event.name,
        eventDate: event.date ? event.date.slice(0, 10) : undefined,
        venueName: event.venue || undefined,
        city: event.city || undefined,
        officialUrl: event.officialUrl || undefined,
        state: "MARKED_GOING",
        source: "fan-declared",
        sourceReference,
      }),
    },
    token,
  );

export const getMyEvents = (token: string) =>
  request<{ events: import("./types").FanEvent[] }>("/api/fan-events", {}, token);

export const removeMyEvent = (id: string, token: string) =>
  request<{ removed: boolean }>(`/api/fan-events?id=${encodeURIComponent(id)}`, { method: "DELETE" }, token);

export const getFollows = (token: string) => request<{ follows: import("./types").Follow[] }>("/api/follows", {}, token);
export const followName = (name: string, token: string, kind: import("./types").Follow["kind"] = "artist", context?: "bon-jovi-ticket-plan") =>
  request<{ following: boolean; name: string }>("/api/follows", { method: "POST", body: JSON.stringify({ name, kind, ...(context ? { context, platform: "ios" } : {}) }) }, token);
export const unfollowName = (name: string, token: string) =>
  request<{ removed: boolean }>(`/api/follows?name=${encodeURIComponent(name)}`, { method: "DELETE" }, token);

export const getFollowSuggestions = () => request<{ suggestions: { name: string; windows: number }[] }>("/api/follows/suggestions");

export const getCompanion = (eventId: string) => request<import("./types").Companion>(`/api/events/${encodeURIComponent(eventId)}/companion`);
export const calendarFeedToken = (token: string) => request<{ token: string }>("/api/fan-events/calendar-feed", { method: "POST", body: JSON.stringify({}) }, token);

export const getPerformer = (slug: string) => request<import("./types").Performer>(`/api/performers/${encodeURIComponent(slug)}`).then(r=>({...r,sales:safeNativeSales(r.sales),dates:annotateNativeDates(r.dates),sourceNotice:r.sourceNotice??(slug==="inter-miami-cf"?interMiamiNotice:undefined)}));
export const performerSlug = (name: string) => name.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const getSignups = (token: string) => request<{ signups: import("./types").PresaleSignup[] }>("/api/presale-signups", {}, token);
export const addSignup = (input: { title: string; providerEventId?: string; signupUrl?: string; signupClosesAt: string; presaleOpensAt?: string }, token: string) =>
  request<{ signup: import("./types").PresaleSignup }>("/api/presale-signups", { method: "POST", body: JSON.stringify(input) }, token);
export const setSignupStatus = (id: string, status: import("./types").PresaleSignup["status"], token: string) =>
  request<unknown>("/api/presale-signups", { method: "PATCH", body: JSON.stringify({ id, status }) }, token);

export const updateMyEvent = (id: string, plan: { companions?: string | null; meetupNote?: string | null; memoryNote?: string | null }, token: string) =>
  request<{ event: import("./types").FanEvent }>(`/api/fan-events/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(plan) }, token);

export type BrowseTeams = { leagues: { title: string; teams: { name: string; slug: string; officialUrl?: string }[] }[] };
export type BrowseBroadway = { checkedOn: string; source: { label: string; url: string }; shows: { name: string; match: string; theater: string; opened: string; limited?: string; officialUrl?: string; boxOffice?: string; nextDate?: string; dates?: number; sale?: { label: string; start: string; timeZone: string } }[] };
export type BrowseChampionships = { championships: { slug: string; name: string; sport: string; when: string; events: { name: string; date: string; venue?: string; city?: string; state?: string; officialUrl: string; saleStatus?: string }[] }[] };
export const getBrowse = <T,>(section: "teams" | "broadway" | "championships") => request<T>(`/api/mobile/browse?section=${section}`);

export type PerformerMatch = { name: string; slug: string; kind: "artist" | "team" | "show" | "venue"; dates: number; detail?: string };
export const searchPerformers = (q: string) => request<{ matches: PerformerMatch[] }>(`/api/follows/search?q=${encodeURIComponent(q)}`);

