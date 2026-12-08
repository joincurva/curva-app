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
async function readPending(): Promise<Follow[]> {
  try {
    const raw = await SecureStore.getItemAsync(PENDING_KEY);
    const list = raw ? (JSON.parse(raw) as Follow[]) : [];
    return Array.isArray(list) ? list.filter((f) => f && typeof f.name === "string") : [];
  } catch {
    return [];
  }
}
async function writePending(list: Follow[]) {
  try {
    if (list.length) await SecureStore.setItemAsync(PENDING_KEY, JSON.stringify(list.slice(0, 50)));
    else await SecureStore.deleteItemAsync(PENDING_KEY);
  } catch {
    // Best effort.
  }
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
    if (!session) return publish(await readPending());
    // Carry over anything picked before signing in.
    const pending = await readPending();
    if (pending.length) {
      for (const f of pending) await followName(f.name, session.token, f.kind).catch(() => undefined);
      await writePending([]);
      void turnOnSaleAlerts(session.token).catch(() => undefined);
    }
    const r = await getFollows(session.token).catch(() => undefined);
    if (r) publish(r.follows);
  }, [session]);
  useEffect(() => {
    if (!ready) return;
    const owner = session?.token ?? "";
    if (cacheOwner === owner && cache !== undefined) return;
    cacheOwner = owner;
    void refresh();
  }, [ready, session, refresh]);
  const isFollowing = (name: string) => follows.some((f) => f.name_key === followKey(name));
  const follow = async (name: string, kind: Follow["kind"] = "artist") => {
    if (!session) {
      const pending = await readPending();
      if (!pending.some((f) => f.name_key === followKey(name))) pending.push({ name, name_key: followKey(name), kind, created_at: new Date().toISOString() });
      await writePending(pending);
      publish(pending);
      return;
    }
    await followName(name, session.token, kind);
    void turnOnSaleAlerts(session.token).catch(() => undefined);
    await refresh();
    // A fan following three or more artists and teams is getting value from Curva.
    if ((cache?.length ?? 0) >= 3) void askForRatingAfterGoodMoment();
  };
  const unfollow = async (name: string) => {
    if (!session) {
      const pending = (await readPending()).filter((f) => f.name_key !== followKey(name));
      await writePending(pending);
      publish(pending);
      return;
    }
    await unfollowName(name, session.token);
    await refresh();
  };
  return { follows, isFollowing, follow, unfollow, refresh, signedIn: Boolean(session) };
}
