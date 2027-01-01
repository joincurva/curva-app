import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Stack, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import { getFollowSuggestions, getPresales } from "../lib/api";
import { reportStep } from "../lib/install";
import { dayLabel } from "../lib/time";
import type { PresaleWindow } from "../lib/types";
import { followKey, useFollows } from "../lib/follows";
import { turnOnSaleAlerts } from "../lib/push";
import { useSession } from "../lib/session";
import { brand, colors, radius, space } from "../lib/theme";

import { ONBOARDED_KEY } from "../lib/onboarding";
import { continueLabel } from "../lib/welcome-copy";
const markOnboarded = () => SecureStore.setItemAsync(ONBOARDED_KEY, "1").catch(() => undefined);

/**
 * The first screen a new fan sees: follow who you never want to miss, before any account.
 * Then show what's coming up for them, and only then ask them to sign in to get the reminders.
 */
export default function Welcome() {
  const { session } = useSession();
  const insets = useSafeAreaInsets();
  const { follows, isFollowing, follow, unfollow } = useFollows();
  const [ideas, setIdeas] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string>();
  const [payoff, setPayoff] = useState<PresaleWindow[] | null>(null);
  const [upcoming, setUpcoming] = useState<PresaleWindow[]>([]);
  useEffect(() => {
    void reportStep("welcome_shown");
    // Show real sales first, so a new fan sees what Curva does before doing anything.
    void getPresales()
      .then((r) => {
        const seen = new Set<string>();
        setUpcoming(
          r.sales
            .filter((x) => x.kind !== "offer" && new Date(x.start).getTime() > Date.now())
            .sort((a, b) => a.start.localeCompare(b.start))
            .filter((x) => {
              const k = followKey(x.performer ?? x.title);
              if (seen.has(k)) return false;
              seen.add(k);
              return true;
            })
            .slice(0, 40),
        );
      })
      .catch(() => undefined);
    void getFollowSuggestions()
      .then((r) => setIdeas(r.suggestions.map((s) => s.name)))
      .catch(() => undefined);
  }, []);
  const toggle = async (name: string) => {
    setBusy(followKey(name));
    try {
      if (isFollowing(name)) await unfollow(name);
      else {
        if (!follows.length) void reportStep("picked_first");
        await follow(name);
      }
    } finally {
      setBusy(undefined);
    }
  };
  const add = () => {
    const name = query.trim();
    if (name.length < 2) return;
    setQuery("");
    void toggle(name);
  };
  const done = async () => {
    if (!session && follows.length) {
      // Show what's coming up for the fan's picks before asking for an account.
      void reportStep("signup_prompt");
      const found: PresaleWindow[] = [];
      for (const f of follows.slice(0, 4)) {
        const r = await getPresales(f.name).catch(() => undefined);
        const next = r?.sales.find((x) => x.kind !== "offer" && new Date(x.start).getTime() > Date.now());
        if (next) found.push(next);
      }
      setPayoff(found.sort((a, b) => a.start.localeCompare(b.start)));
      return;
    }
    await markOnboarded();
    void reportStep("welcome_done");
    if (session && follows.length) await turnOnSaleAlerts(session.token).catch(() => undefined);
    router.replace("/(tabs)");
  };
  const later = async () => {
    void reportStep(follows.length ? "welcome_later" : "welcome_skipped");
    await markOnboarded();
    router.replace("/(tabs)");
  };
  const signUp = async () => {
    await markOnboarded();
    void reportStep("auth_opened");
    router.replace("/auth");
  };

  if (payoff)
    return (
      <ScrollView style={s.page} contentContainerStyle={s.content}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={s.band}>
          <Text style={s.brand}>curva</Text>
          <Text style={s.title} accessibilityRole="header">{payoff.length ? "Here's what's coming up" : "You're all set to follow"}</Text>
          <Text style={s.sub}>
            {payoff.length
              ? "Get a reminder the day before and right before each queue opens. Free, and tickets come from the official seller at face value."
              : "No sales are announced for your picks yet. Curva will alert you the moment new dates and presales appear."}
          </Text>
        </View>
        {payoff.map((sale) => (
          <View key={sale.key} style={s.sale}>
            <Text style={s.saleTitle}>{sale.performer ?? sale.title}</Text>
            <Text style={s.saleLabel}>{sale.label}</Text>
            <Text style={s.saleWhen}>{dayLabel(sale.start, sale.timeZone)} · {sale.time}</Text>
          </View>
        ))}
        <Pressable accessibilityRole="button" onPress={() => void signUp()} style={s.done}>
          <Text style={s.doneText}>{payoff.length ? "Get my free reminders" : "Turn on free alerts"}</Text>
        </Pressable>
        <Text style={s.note}>Takes one tap with Sign in with Apple. Your picks are saved.</Text>
        <Pressable accessibilityRole="button" onPress={() => void later()} style={s.later}>
          <Text style={s.laterText}>Not now, just browse</Text>
        </Pressable>
      </ScrollView>
    );
  // Lead with sales for names fans follow most, so a new fan sees artists they know, not the next small-club show.
  const popular = new Set(ideas.map(followKey));
  const shown = [...upcoming]
    .sort((a, b) => Number(popular.has(followKey(b.performer ?? b.title))) - Number(popular.has(followKey(a.performer ?? a.title))))
    .slice(0, 5);
  const names = [...follows.map((f) => f.name), ...ideas.filter((i) => !isFollowing(i))];
  return (
    <View style={s.page}>
    <ScrollView style={s.page} contentContainerStyle={[s.content, follows.length ? { paddingBottom: 140 + insets.bottom } : null]} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ headerShown: false }} />
      <Pressable accessibilityRole="button" onPress={() => void later()} style={s.skip} hitSlop={12}>
        <Text style={s.skipText}>Skip</Text>
      </Pressable>
      <View style={s.band}>
        <Text style={s.brand}>curva</Text>
        <Text style={s.title} accessibilityRole="header">Never miss a presale</Text>
        <Text style={s.sub}>Tap Remind me on any sale, or follow who you love. Free, and tickets come from the official seller at face value.</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.push("/apple-music")} style={s.music}>
        <Ionicons name="musical-notes" size={20} color={brand.navy} />
        <Text style={s.musicText}>Connect Apple Music</Text>
      </Pressable>
      <Text style={s.note}>Curva finds your artists and picks the ones with sales coming up. One tap.</Text>
      {shown.length ? <Text style={s.hint}>Sales coming up</Text> : null}
      {shown.map((sale) => {
        const name = sale.performer ?? sale.title;
        const on = isFollowing(name);
        return (
          <View key={sale.key} style={[s.sale, s.saleRow]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.saleTitle} numberOfLines={1}>{name}</Text>
              <Text style={s.saleLabel} numberOfLines={1}>{sale.label}</Text>
              <Text style={s.saleWhen}>{dayLabel(sale.start, sale.timeZone)} · {sale.time}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={on ? `Reminders on for ${name}` : `Remind me about ${name}`}
              accessibilityState={{ checked: on, disabled: busy === followKey(name) }}
              onPress={() => void toggle(name)}
              style={[s.remind, on && s.chipOn]}
            >
              <Ionicons name={on ? "checkmark" : "notifications-outline"} size={16} color={brand.navy} />
              <Text style={s.remindText}>{on ? "On" : "Remind me"}</Text>
            </Pressable>
          </View>
        );
      })}
      <Text style={s.hint}>Or follow who you never want to miss</Text>
      <View style={s.search}>
        <Ionicons name="search" size={20} color={colors.muted} />
        <TextInput
          accessibilityLabel="Artist, team or show"
          autoCapitalize="words"
          onChangeText={setQuery}
          onSubmitEditing={add}
          placeholder="Artist, team or show"
          placeholderTextColor={colors.muted}
          returnKeyType="done"
          style={s.input}
          value={query}
        />
        {query.trim().length >= 2 ? (
          <Pressable accessibilityRole="button" onPress={add} style={s.addBtn}>
            <Text style={s.addText}>Follow</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={s.chips}>
        {names.map((name) => {
          const on = isFollowing(name);
          return (
            <Pressable
              key={followKey(name)}
              accessibilityRole="button"
              accessibilityState={{ checked: on, disabled: busy === followKey(name) }}
              onPress={() => void toggle(name)}
              style={[s.chip, on && s.chipOn]}
            >
              <Ionicons name={on ? "checkmark" : "add"} size={16} color={on ? brand.navy : colors.ink} />
              <Text style={[s.chipText, on && { color: brand.navy }]}>{name}</Text>
            </Pressable>
          );
        })}
      </View>
      {follows.length ? null : (
        <Text style={s.note}>Pick at least one artist, team or show above, and Curva starts watching their sales for you.</Text>
      )}
    </ScrollView>
      {follows.length ? (
        // Pinned once a fan picks someone: the next step used to sit below every suggestion, off screen,
        // and 6 of 7 fans who picked (Dec 17-31) never reached it.
        <View style={[s.bar, { paddingBottom: space.md + insets.bottom }]}>
          <Text style={s.barHint} numberOfLines={1}>{continueLabel(follows.length, Boolean(session)).hint}</Text>
          <Pressable accessibilityRole="button" onPress={() => void done()} style={[s.done, { marginTop: 0 }]}>
            <Text style={s.doneText}>{continueLabel(follows.length, Boolean(session)).button}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: space.lg, paddingTop: space.md, gap: space.sm, backgroundColor: colors.canvas, borderTopWidth: 1, borderTopColor: colors.border },
  barHint: { fontFamily: "Manrope-SemiBold", color: colors.muted, fontSize: 14, textAlign: "center" },
  skip: { position: "absolute", top: 20, right: space.lg, zIndex: 2, padding: 4 },
  skipText: { fontFamily: "Manrope-Bold", fontWeight: "700", fontSize: 15, color: colors.muted },
  music: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: brand.gold, borderRadius: 999, minHeight: 52, paddingHorizontal: 20 },
  musicText: { fontFamily: "Manrope-Bold", fontWeight: "800", fontSize: 16, color: brand.navy },
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: space.lg, gap: space.lg, paddingTop: 64, paddingBottom: 60 },
  band: { backgroundColor: brand.navy, borderRadius: radius.card, padding: space.xl, gap: space.sm, borderBottomWidth: 4, borderBottomColor: brand.gold },
  brand: { fontFamily: "Manrope-ExtraBold", color: brand.periwinkle, fontSize: 18, fontWeight: "800" },
  title: { fontFamily: "Manrope-ExtraBold", color: "white", fontSize: 28, lineHeight: 33, fontWeight: "800", letterSpacing: -0.5 },
  sub: { fontFamily: "Manrope-Regular", color: brand.mist, fontSize: 16, lineHeight: 22 },
  search: { flexDirection: "row", alignItems: "center", gap: space.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.control, paddingLeft: space.md, minHeight: 52 },
  input: { fontFamily: "Manrope-Regular", flex: 1, fontSize: 16, color: colors.ink, paddingVertical: 12 },
  addBtn: { backgroundColor: brand.gold, borderRadius: radius.control, paddingHorizontal: 16, minHeight: 40, justifyContent: "center", marginRight: 6 },
  addText: { color: brand.navy, fontWeight: "800" },
  hint: { fontFamily: "Manrope-Bold", color: colors.muted, fontWeight: "700", fontSize: 13 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  chipOn: { backgroundColor: brand.gold, borderColor: brand.gold },
  chipText: { fontFamily: "Manrope-Bold", fontWeight: "700", fontSize: 15, color: colors.ink },
  done: { backgroundColor: brand.navy, minHeight: 54, borderRadius: radius.control, alignItems: "center", justifyContent: "center", marginTop: space.md },
  sale: { backgroundColor: colors.surface, borderRadius: radius.card, padding: space.lg, gap: 4, borderWidth: 1, borderColor: colors.border },
  saleRow: { flexDirection: "row", alignItems: "center", gap: space.md },
  remind: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 999, backgroundColor: brand.gold },
  remindText: { fontFamily: "Manrope-ExtraBold", color: brand.navy, fontWeight: "800", fontSize: 14 },
  saleTitle: { fontFamily: "Manrope-ExtraBold", color: colors.ink, fontSize: 18, fontWeight: "800" },
  saleLabel: { fontFamily: "Manrope-SemiBold", color: colors.muted, fontSize: 14 },
  saleWhen: { fontFamily: "Manrope-Bold", color: brand.navy, fontSize: 15, fontWeight: "700" },
  note: { fontFamily: "Manrope-Regular", color: colors.muted, fontSize: 14, textAlign: "center" },
  later: { alignItems: "center", minHeight: 44, justifyContent: "center" },
  laterText: { fontFamily: "Manrope-Bold", color: colors.muted, fontWeight: "700", fontSize: 15 },
  doneText: { fontFamily: "Manrope-ExtraBold", color: "white", fontWeight: "800", fontSize: 16 },
});
