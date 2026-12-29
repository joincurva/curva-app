import { useCallback, useRef, useState } from "react";
import { Alert } from "react-native";
import { router, useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import { getMyEvents, performerSlug, saveSaleReminder } from "./api";
import { turnOnSaleAlerts } from "./push";
import { useSession } from "./session";
import { shareWithFriend } from "./share";
import { dayLabel } from "./time";
import { confirmedReminder, reminderStates, type ReminderState } from "./reminder-state";
import { rememberReminderReturn } from "./reminder-return";
import { clearTicketPlanReturn } from "./ticket-plan-return";
import { reportStep } from "./install";
import type { PresaleDate, PresaleWindow } from "./types";

export function saleShareText(sale: Pick<PresaleWindow, "title" | "performer" | "label" | "start" | "timeZone" | "time" | "sourceNotice">, confirmed = false) {
  const who = sale.performer ?? sale.title;
  // A provisional window is never shared as a confirmed date and time.
  if (sale.sourceNotice) return `${sale.sourceNotice.shareText} https://joincurva.com/presales/${performerSlug(who)}?src=share-reminder`;
  return `${who}: ${sale.label}, ${dayLabel(sale.start, sale.timeZone)} at ${sale.time}. ${confirmed ? "I saved a reminder on Curva." : "I found this sale on Curva."} Want to go together? Check the official sale details: https://joincurva.com/presales/${performerSlug(who)}?src=share-reminder`;
}

type State = ReminderState | "saving";
type Snapshot = { owner: string; states: Record<string, State>; checking: boolean };

/** One reader per screen. Refresh on focus (including after web or account changes); never show another account's state. */
export function useReminders() {
  const { session, ready } = useSession();
  const owner = session?.token ?? "";
  const currentOwner = useRef(owner);
  currentOwner.current = owner;
  const focused = useRef(false);
  const inFlight = useRef(new Set<string>());
  const [snapshot, setSnapshot] = useState<Snapshot>({ owner: "", states: {}, checking: false });

  const refresh = useCallback(() => {
    let live = true;
    focused.current = true;
    if (!ready || !owner) {
      setSnapshot({ owner, states: {}, checking: false });
    } else {
      setSnapshot((old) => ({ owner, states: old.owner === owner ? old.states : {}, checking: true }));
      void getMyEvents(owner).then((result) => {
        if (live && currentOwner.current === owner) setSnapshot({ owner, states: reminderStates(result.events), checking: false });
      }).catch(() => {
        // If the read fails do not keep advertising a stale enabled badge.
        if (live && currentOwner.current === owner) setSnapshot({ owner, states: {}, checking: false });
      });
    }
    return () => { live = false; focused.current = false; };
  }, [owner, ready]);
  useFocusEffect(refresh);

  const saved = snapshot.owner === owner ? snapshot.states : {};
  const checking = !ready || (Boolean(owner) && (snapshot.owner !== owner || snapshot.checking));
  const setEvent = (id: string, state?: State) => {
    if (currentOwner.current !== owner) return;
    setSnapshot((old) => {
      if (old.owner !== owner) return old;
      const states = { ...old.states };
      if (state) states[id] = state; else delete states[id];
      return { ...old, states };
    });
  };

  const remind = async (date: PresaleDate, sale: PresaleWindow) => {
    if (checking || saved[date.id] === "on" || saved[date.id] === "not-watching") return;
    if (!Number.isFinite(Date.parse(sale.start)) || Date.parse(sale.start) <= Date.now()) {
      Alert.alert("This sale window has opened or changed", "Check the official seller and the latest sale schedule.");
      return;
    }
    if (!session) {
      Alert.alert("Sign in to get reminders", `Sign in, then confirm the reminder for ${date.name} · ${date.date.slice(0, 10)}.`, [
        { text: "Not now", style: "cancel" },
        { text: "Sign in", onPress: () => { void (async () => {
          try {
            await clearTicketPlanReturn();
            await rememberReminderReturn({ saleKey: sale.key, title: sale.title, eventId: date.id });
            void reportStep("auth_opened");
            router.push("/auth");
          } catch { Alert.alert("Couldn't keep your selection", "Try again. You can still view the official sale without an account."); }
        })(); } },
      ]);
      return;
    }
    const operation = `${owner}:${date.id}`;
    if (inFlight.current.has(operation)) return;
    inFlight.current.add(operation);
    setEvent(date.id, "saving");
    let persisted: ReminderState | undefined;
    try {
      const result = await saveSaleReminder(date, session.token);
      if (!result.id || typeof result.remindersEnabled !== "boolean") throw new Error("Curva couldn't verify that reminders were enabled. Please try again.");
      const read = await getMyEvents(session.token);
      persisted = confirmedReminder(result, read.events, date.id);
      if (persisted !== "on") {
        if (persisted === "not-watching") throw new Error("This event is no longer in your ticket-watching list.");
        throw new Error("Curva couldn't confirm that reminders are enabled. Please try again.");
      }
      setEvent(date.id, persisted);
      if (currentOwner.current !== owner || !focused.current) return;
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      const push = await turnOnSaleAlerts(session.token).catch(() => undefined);
      if (currentOwner.current !== owner || !focused.current) return;
      const channel = push?.status === "on"
        ? "This iPhone is registered for push alerts."
        : "Push alerts aren't enabled on this iPhone. Check Curva notifications in Settings.";
      Alert.alert("Reminder saved", `${sale.sourceNotice ? "This sale time is seller-listed and not confirmed by the club yet, so reminders will say so. " : ""}${channel} Email reminders require a verified address and a supported upcoming sale window; delivery isn't confirmed yet.`, [
        { text: "Done", style: "cancel" },
        { text: "Send to a friend", onPress: () => void shareWithFriend("reminder", saleShareText(sale, true)) },
      ]);
    } catch (x) {
      setEvent(date.id, persisted);
      if (currentOwner.current === owner && focused.current) Alert.alert("Reminder not confirmed", x instanceof Error ? x.message : "Try again in a moment.");
    } finally {
      inFlight.current.delete(operation);
    }
  };
  return { saved, checking, remind };
}
