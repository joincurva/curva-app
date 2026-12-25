import { useState } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { performerSlug, saveSaleReminder } from "./api";
import { turnOnSaleAlerts } from "./push";
import { noteGoodMoment } from "./review";
import { useSession } from "./session";
import { shareWithFriend } from "./share";
import { dayLabel } from "./time";
import type { PresaleDate, PresaleWindow } from "./types";

/** The note a fan sends to whoever they're going with. Links back to the sale so the friend can get the same reminder. */
export function saleShareText(sale: Pick<PresaleWindow, "title" | "performer" | "label" | "start" | "timeZone" | "time">) {
  const who = sale.performer ?? sale.title;
  return `${who}: ${sale.label}, ${dayLabel(sale.start, sale.timeZone)} at ${sale.time}. I set a reminder on Curva. Want to go together? Get the same reminder, free: https://joincurva.com/presales/${performerSlug(who)}?src=share-reminder`;
}

/** Shared Remind me behaviour for presale lists and sale screens. */
export function useReminders() {
  const { session } = useSession();
  const [saved, setSaved] = useState<Record<string, "saving" | "on">>({});
  const remind = async (date: PresaleDate, sale?: PresaleWindow) => {
    if (!session) {
      Alert.alert("Sign in to get reminders", "We'll remind you the day before and right before the queue opens.", [
        { text: "Not now", style: "cancel" },
        { text: "Sign in", onPress: () => router.push("/auth") },
      ]);
      return;
    }
    setSaved((v) => ({ ...v, [date.id]: "saving" }));
    try {
      await saveSaleReminder(date, session.token);
      setSaved((v) => ({ ...v, [date.id]: "on" }));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      // Ask for notifications at the moment they matter; email reminders work either way.
      // Then offer to loop in a friend: tickets are bought in groups, and both should be in the queue.
      void turnOnSaleAlerts(session.token)
        .catch(() => undefined)
        .finally(() => {
          if (!sale) return void noteGoodMoment();
          Alert.alert("Reminder on", "Going with someone? Send them this so you're both ready when the queue opens.", [
            { text: "Not now", style: "cancel", onPress: () => void noteGoodMoment() },
            { text: "Send to a friend", onPress: () => void shareWithFriend("reminder", saleShareText(sale)) },
          ]);
        });
    } catch (x) {
      setSaved((v) => {
        const next = { ...v };
        delete next[date.id];
        return next;
      });
      Alert.alert("Reminder not saved", x instanceof Error ? x.message : "Try again in a moment.");
    }
  };
  return { saved, remind };
}
