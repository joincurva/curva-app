// Server state is the source of truth. A saved preference is not proof of email/push delivery.
export const WATCHING_STATES = ["SAVED", "WATCHING", "ALERT_ACTIVE", "MATCH_FOUND", "PROVIDER_VISITED"] as const;
const NOT_WATCHING = new Set(["MARKED_GOING", "PURCHASE_CONFIRMED", "PLANNING", "EVENT_DAY", "ATTENDED", "COMPLETED", "REMEMBERED"]);
export type ReminderState = "on" | "off" | "not-watching";
export type ReminderRow = { id: string; provider: string; provider_event_id: string; lifecycle_state: string; reminders_enabled?: boolean };
export type ReminderSaveResponse = { id?: string; remindersEnabled?: boolean };

export function reminderState(row: ReminderRow | undefined): ReminderState | undefined {
  if (!row || row.provider !== "ticketmaster") return undefined;
  if (NOT_WATCHING.has(row.lifecycle_state)) return "not-watching";
  if (!(WATCHING_STATES as readonly string[]).includes(row.lifecycle_state)) return undefined;
  return row.reminders_enabled === true ? "on" : row.reminders_enabled === false ? "off" : undefined;
}

export function reminderStates(rows: readonly ReminderRow[]): Record<string, ReminderState> {
  const states: Record<string, ReminderState> = {};
  for (const row of rows) {
    const state = reminderState(row);
    if (state) states[row.provider_event_id] = state;
  }
  return states;
}

/** Never infer success from a 2xx or accept the state of a different event/account. */
export function confirmedReminder(response: ReminderSaveResponse, rows: readonly ReminderRow[], eventId: string): ReminderState | undefined {
  if (!response.id || typeof response.remindersEnabled !== "boolean") return undefined;
  const row = rows.find((event) => event.id === response.id && event.provider === "ticketmaster" && event.provider_event_id === eventId);
  if (!row) return undefined;
  const state = reminderState(row);
  if (state === "not-watching") return state;
  return response.remindersEnabled === true && state === "on" ? "on" : state === "off" || response.remindersEnabled === false ? "off" : undefined;
}
