export type ReminderReturn = { saleKey: string; title: string; eventId: string; savedAt: number };
const text = (value: unknown, max: number): value is string => typeof value === "string" && value.trim().length > 0 && value.length <= max;
const MAX_AGE_MS = 30 * 60_000;

export function freshReminderReturn(raw: string | null, now: number): ReminderReturn | undefined {
  if (!raw || !Number.isFinite(now)) return undefined;
  try {
    const item = JSON.parse(raw) as Partial<ReminderReturn> | null;
    if (!item || !text(item.saleKey, 500) || !text(item.title, 250) || !text(item.eventId, 160) ||
        typeof item.savedAt !== "number" || !Number.isFinite(item.savedAt) || item.savedAt <= 0 ||
        item.savedAt > now || now - item.savedAt > MAX_AGE_MS) return undefined;
    return { saleKey: item.saleKey, title: item.title, eventId: item.eventId, savedAt: item.savedAt };
  } catch { return undefined; }
}

export function exactSale<T extends { key: string; dates: readonly { id: string }[] }>(sales: readonly T[], key: string | undefined, eventId?: string): T | undefined {
  if (!key) return undefined;
  return sales.find((sale) => sale.key === key && (!eventId || sale.dates.some((date) => date.id === eventId)));
}
