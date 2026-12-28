import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useFollows } from "../lib/follows";
import { rememberTicketPlanReturn } from "../lib/ticket-plan-return";
import { clearReminderReturn } from "../lib/reminder-return";
import { reportStep } from "../lib/install";
import { noteGoodMoment } from "../lib/review";
import type { Follow } from "../lib/types";
import { brand, colors, radius } from "../lib/theme";

/** Follow an artist, team or show: every future presale and on-sale, one alert per sale. */
export function FollowButton({ name, onDark = false, compact = false, kind = "artist", ticketPlan = false }: { name: string; onDark?: boolean; compact?: boolean; kind?: Follow["kind"]; ticketPlan?: boolean }) {
  const { isFollowing, follow, unfollow, signedIn, ready } = useFollows();
  const [busy, setBusy] = useState(false);
  const on = isFollowing(name) && (!ticketPlan || signedIn);
  const press = async () => {
    if (!ready) return;
    if (!signedIn && ticketPlan) {
      setBusy(true);
      try {
        await follow(name, kind, "bon-jovi-ticket-plan");
        await clearReminderReturn();
        await rememberTicketPlanReturn();
        void reportStep("ticket_plan_signup_clicked");
        void reportStep("auth_opened");
        router.push("/auth");
      } catch {
        Alert.alert("Couldn't save your pick", "Try again. You can still read the ticket plan without an account.");
      } finally { setBusy(false); }
      return;
    }
    if (!signedIn) {
      Alert.alert(`Follow ${name}`, "Sign in and Curva alerts you before every presale and on-sale, including dates announced later.", [
        { text: "Not now", style: "cancel" },
        { text: "Sign in", onPress: () => router.push("/auth") },
      ]);
      return;
    }
    setBusy(true);
    try {
      if (on) await unfollow(name);
      else {
        await follow(name, kind, ticketPlan ? "bon-jovi-ticket-plan" : undefined);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        void noteGoodMoment();
      }
    } catch (x) {
      Alert.alert("Couldn't update", x instanceof Error ? x.message : "Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ checked: on, disabled: busy || !ready }}
      accessibilityLabel={on ? `Following ${name}. Tap to unfollow.` : ticketPlan && !signedIn ? `Create a free account and follow ${name}` : `Follow ${name}`}
      disabled={busy || !ready}
      onPress={() => void press()}
      style={({ pressed }) => [s.button, compact && s.compact, on ? (onDark ? s.onDarkOn : s.on) : onDark ? s.offDark : s.off, pressed && { opacity: 0.8 }]}
    >
      <Ionicons name={on ? "checkmark" : "add"} size={18} color={on ? brand.navy : onDark ? brand.navy : "white"} />
      <Text style={[s.text, { color: on || onDark ? brand.navy : "white" }]}>{on ? "Following" : ticketPlan && !signedIn ? "Create free account & follow" : compact ? "Follow" : `Follow ${name}`}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  button: { minHeight: 44, borderRadius: radius.control, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" },
  off: { backgroundColor: brand.navy },
  offDark: { backgroundColor: brand.gold },
  on: { backgroundColor: colors.border },
  onDarkOn: { backgroundColor: brand.mist },
  compact: { minHeight: 36, paddingHorizontal: 12, alignSelf: "center" },
  text: { fontFamily: "Manrope-ExtraBold", fontWeight: "800", fontSize: 15 },
});
