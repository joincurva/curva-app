import { useCallback, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { followName, getFollows, unfollowName } from "./api";
import { turnOnSaleAlerts } from "./push";
import { askForRatingAfterGoodMoment } from "./review";
import { useSession } from "./session";
import type { Follow } from "./types";

export const followKey = (name: string) => name.normalize("NFKC").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();

// One shared list for every screen, so following on one screen shows everywhere.
let cache: Follow[] | undefined;
// Whose list the cache holds ("" when signed out), so it reloads once the saved session has loaded
// and again after signing in or out, instead of keeping an empty list fetched before the session was ready.
let cacheOwner: string | undefined;
const PENDING_KEY = "curva.pendingFollows";

/** Follows picked before signing in, kept on this phone until the fan creates an account. */
async function readPending(strict = false): Promise<Follow[]> {
  try {
    const raw = await SecureStore.getItemAsync(PENDING_KEY);
    const list = raw ? (JSON.parse(raw) as Follow[]) : [];
    return Array.isArray(list) ? list.filter((f) => f && typeof f.name === "string") : [];
  } catch (error) {
    if (strict) throw error;
    return [];
  }
}
async function writePending(list: Follow[]) {
  if (list.length) await SecureStore.setItemAsync(PENDING_KEY, JSON.stringify(list.slice(0, 50)));
  else await SecureStore.deleteItemAsync(PENDING_KEY);
}
async function removePending(name: string) {
  const pending = await readPending(true);
  if (pending.some((f) => f.name_key === followKey(name))) await writePending(pending.filter((f) => f.name_key !== followKey(name)));
}
export const hasPendingFollows = async () => (await readPending()).length > 0;

const listeners = new Set<(f: Follow[]) => void>();
const publish = (f: Follow[]) => {
  cache = f;
  listeners.forEach((l) => l(f));
};

export function useFollows() {
  const { session, ready } = useSession();
  const [follows, setFollows] = useState<Follow[]>(cache ?? []);
  useEffect(() => {
    listeners.add(setFollows);
    return () => void listeners.delete(setFollows);
  }, []);
  const refresh = useCallback(async () => {
    const owner = session?.token ?? "";
    if (!session) { const pending = await readPending(); if (cacheOwner === owner) publish(pending); return; }
    // Carry over anything picked before signing in.
    const pending = await readPending();
    if (pending.length) {
      const confirmed = new Set<string>();
      for (const f of pending) {
        if (cacheOwner !== owner) break;
        const result = await followName(f.name, session.token, f.kind, f.context).catch(() => undefined);
        if (result?.following) confirmed.add(f.name_key);
      }
      // Keep failed requests on device for a retry instead of silently throwing away the fan's intent.
      if (confirmed.size) {
        const latest = await readPending(true).catch(() => undefined);
        if (latest) await writePending(latest.filter((f) => !confirmed.has(f.name_key))).catch(() => undefined);
        void turnOnSaleAlerts(session.token).catch(() => undefined);
      }
    }
    const r = await getFollows(session.token).catch(() => undefined);
    if (r && cacheOwner === owner) publish(r.follows);
  }, [session]);
  useEffect(() => {
    if (!ready) return;
    const owner = session?.token ?? "";
    if (cacheOwner === owner && cache !== undefined) return;
    cacheOwner = owner;
    publish([]); // A local pick is not yet a confirmed server follow for this account.
    void refresh();
  }, [ready, session, refresh]);
  const isFollowing = (name: string) => follows.some((f) => f.name_key === followKey(name));
  const follow = async (name: string, kind: Follow["kind"] = "artist", context?: "bon-jovi-ticket-plan") => {
    if (!session) {
      const pending = await readPending(true);
      const existing = pending.findIndex((f) => f.name_key === followKey(name));
      const entry: Follow = { name, name_key: followKey(name), kind, created_at: new Date().toISOString(), ...(context ? { context } : {}) };
      if (existing < 0) {
        if (pending.length >= 50) throw new Error("You have 50 saved picks. Sign in to keep following more.");
        pending.push(entry);
      } else if (context) pending[existing] = { ...pending[existing]!, context };
      await writePending(pending);
      publish(pending);
      return;
    }
    const result = await followName(name, session.token, kind, context);
    if (!result.following) throw new Error("Curva could not confirm this follow.");
    await removePending(name).catch(() => undefined);
    if (cacheOwner === session.token) publish([...(cache ?? []).filter((f) => f.name_key !== followKey(name)), { name, name_key: followKey(name), kind, created_at: new Date().toISOString(), ...(context ? { context } : {}) }]);
    void turnOnSaleAlerts(session.token).catch(() => undefined);
    await refresh();
    // A fan following three or more artists and teams is getting value from Curva.
    if ((cache?.length ?? 0) >= 3) void askForRatingAfterGoodMoment();
  };
  const unfollow = async (name: string) => {
    if (!session) {
      const pending = (await readPending(true)).filter((f) => f.name_key !== followKey(name));
      await writePending(pending);
      publish(pending);
      return;
    }
    await removePending(name);
    await unfollowName(name, session.token);
    await refresh();
  };
  return { follows, isFollowing, follow, unfollow, refresh, signedIn: Boolean(session), ready };
}
