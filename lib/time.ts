import { useEffect, useState } from "react";

export function dayLabel(iso: string, timeZone: string) {
  return new Date(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone });
}

export function showDate(date: string) {
  return new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Countdown for a sale window. Unconfirmed (provisional) windows never read as a firm start: "Seller-listed · opens in 2d 4h", "Seller-listed time passed". */
export function saleCountdown(sale: { start: string; sourceNotice?: unknown }, now: number) {
  const c = countdown(sale.start, now);
  if (!sale.sourceNotice || !c) return c;
  return c === "Open now" ? "Seller-listed time passed · check the club" : `Seller-listed · ${c.charAt(0).toLowerCase()}${c.slice(1)}`;
}

/** "Opens in 2d 4h", "Opens in 12m 08s", or "Open now". */
export function countdown(startIso: string, now: number) {
  const ms = new Date(startIso).getTime() - now;
  if (!Number.isFinite(ms)) return "";
  if (ms <= 0) return "Open now";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `Opens in ${d}d ${h}h`;
  if (h > 0) return `Opens in ${h}h ${m}m`;
  return `Opens in ${m}m ${String(sec).padStart(2, "0")}s`;
}

/** Ticks every second in the last hour before a sale, otherwise every 30 seconds. */
export function useNow(startIso?: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const left = startIso ? new Date(startIso).getTime() - now : Infinity;
    const timer = setTimeout(() => setNow(Date.now()), left > 0 && left < 3_600_000 ? 1000 : 30_000);
    return () => clearTimeout(timer);
  }, [now, startIso]);
  return now;
}

export function daysUntil(date: string | null, now = new Date()) {
  if (!date) return undefined;
  const show = new Date(`${date.slice(0, 10)}T12:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  return Math.round((show.getTime() - today.getTime()) / 86_400_000);
}

export function countdownLabel(days?: number) {
  if (days === undefined) return "Date to be confirmed";
  if (days < 0) return "Hope it was a great show";
  if (days === 0) return "Show day";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}
