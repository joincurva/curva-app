import type { TicketPlan } from "./ticket-plan";

export type Event = {
  id: string;
  name: string;
  category: string;
  date: string;
  time?: string;
  venue: string;
  city: string;
  region?: string;
  officialUrl?: string;
  saleStatus: string;
  imageUrl?: string;
  imageAlt?: string;
  source?: "Ticketmaster";
  /** The artists, teams or shows playing, from the official listing. */
  providerAttractionNames?: string[];
};
export type Alert = {
  id: string;
  query: string;
  eventName?: string;
  venue?: string;
  city?: string;
  status: "pending" | "active" | "paused" | "deleted";
  quantity: number;
  monitoringStatus?: string;
  createdAt?: string;
};
export type User = { id: string; email: string; displayName?: string };
export type ApiError = Error & {
  status?: number;
  code?: string;
  payload?: Record<string, unknown>;
};
export type PresaleDate = {
  id: string;
  name: string;
  date: string;
  venue: string;
  city: string;
  region?: string;
  officialUrl: string;
};
/** Sent when official sources don't confirm a listed sale window yet (for example the club lists it as TBA). */
export type SaleSourceNotice = { status: "provisional"; note: string; sourceUrl: string; checkedLabel: string; shareText: string };

export type PresaleWindow = {
  key: string;
  title: string;
  /** The artist, team or show to follow for this sale. */
  performer?: string;
  label: string;
  /** "offer": a discount or card-member window that opens with or after the general on-sale, so not a presale. */
  kind: "presale" | "onsale" | "offer";
  start: string;
  time: string;
  timeZone: string;
  dates: PresaleDate[];
  sourceNotice?: SaleSourceNotice;
};
export type MySale = {
  key: string;
  title: string;
  label: string;
  /** "offer": a discount or card-member window that opens with or after the general on-sale, so not a presale. */
  kind: "presale" | "onsale" | "offer";
  start: string;
  time: string;
  timeZone: string;
  dates: number;
  eventId?: string;
  sourceNotice?: SaleSourceNotice;
};

export type FanEvent = {
  id: string;
  provider: string;
  provider_event_id: string;
  event_name: string;
  event_date: string | null;
  venue_name: string | null;
  city: string | null;
  official_url: string | null;
  lifecycle_state: string;
  reminders_enabled?: boolean;
  change_kind: string | null;
  previous_event_date: string | null;
  memory_note?: string | null;
  companions?: string | null;
  meetup_note?: string | null;
};

/** States that mean the fan has tickets or is going. */
export const GOING_STATES = ["MARKED_GOING", "PLANNING", "PURCHASE_CONFIRMED", "EVENT_DAY"] as const;

export type Follow = { name: string; name_key: string; kind: "artist" | "team" | "show" | "venue"; created_at: string; context?: "bon-jovi-ticket-plan" };

export type Companion = {
  id: string; name: string; date: string; time?: string; timeZone?: string;
  venue: string; city: string; region?: string; officialUrl?: string; saleStatus?: string;
  venueGuide: { parking?: string; accessibility?: string; rules?: string; childPolicy?: string; willCall?: string; boxOfficeHours?: string } | null;
  directions: { apple: string; appleTransit: string; google: string };
  weather: { label: string; summary: string; temperature: number; unit: string; rainChance?: number; source: string } | null;
  seatGuide?: { kind: string; heading: string; tips: { title: string; text: string }[]; note: string } | null;
  sources: string[];
};

export type PerformerDate = { id: string; name: string; date: string; time?: string; venue: string; city: string; region?: string; officialUrl?: string; saleStatus: string; milesAway?: number };
export type Performer = { name: string; slug: string; dates: PerformerDate[]; sales: PresaleWindow[]; ticketPlan?: TicketPlan; sourceNotice?: SaleSourceNotice };

export type PresaleSignup = { id: string; title: string; provider_event_id: string | null; signup_url: string | null; signup_closes_at: string | null; presale_opens_at: string | null; status: "to-do" | "registered" | "got-code"; note: string | null };
