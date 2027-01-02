import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Body, Button, Title } from "../../components/ui";
import { request } from "../../lib/api";
import { useSession } from "../../lib/session";
import { alertDateLabel, parseAlertDates } from "../../lib/alert-dates";
import { brand, colors, radius, space } from "../../lib/theme";

/**
 * Create a Ticket Alert for one exact event date. Pushed on top of the screen the fan came from, so Back and
 * Cancel always return there. Nothing is saved until the fan taps Create.
 */
export default function NewTicketAlert() {
  const { session, ready } = useSession();
  const params = useLocalSearchParams<{ dates?: string; selected?: string }>();
  const dates = useMemo(() => parseAlertDates(params.dates), [params.dates]);
  // One date: it's the one. Several dates (a tour or season) and none picked yet: the fan chooses; Curva never guesses.
  const initial = params.selected && dates.some((d) => d.id === params.selected) ? params.selected : dates.length === 1 ? dates[0]!.id : undefined;
  const [selectedId, setSelectedId] = useState<string | undefined>(initial);
  const [choosing, setChoosing] = useState(!initial && dates.length > 1);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");
  const chosen = dates.find((d) => d.id === selectedId);

  const close = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)"));

  const create = async () => {
    if (!session || !chosen || state === "saving") return;
    setState("saving");
    setError("");
    try {
      await request(
        "/api/ticket-alerts",
        {
          method: "POST",
          body: JSON.stringify({
            email: session.user.email,
            query: chosen.name,
            eventId: chosen.id,
            eventName: chosen.name,
            venue: chosen.venue,
            city: chosen.city,
            countryCode: "US",
            quantity: 2,
            notificationPreference: "email",
          }),
        },
        session.token,
      );
      setState("saved");
    } catch (x) {
      setState("idle");
      setError(x instanceof Error ? x.message : "The alert couldn't be created. Nothing was saved. Try again.");
    }
  };

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{
          title: "Ticket Alert",
          headerBackTitle: "Back",
          headerRight: () => (state === "saved" ? null : (
            <Pressable accessibilityRole="button" accessibilityLabel="Cancel and go back" hitSlop={12} onPress={close}>
              <Text style={s.cancel}>Cancel</Text>
            </Pressable>
          )),
        }}
      />
      {!dates.length ? (
        <View style={s.gap}>
          <Title>Choose an event first</Title>
          <Body muted>Go back, open the exact event and date you want, then set the alert from there.</Body>
          <Button label="Go back" onPress={close} />
        </View>
      ) : state === "saved" && chosen ? (
        <View style={s.gap}>
          <Ionicons name="checkmark-circle" size={44} color={colors.success} />
          <Title>Alert created</Title>
          <Body>Curva will email you when the official seller releases or returns tickets for {chosen.name}, {alertDateLabel(chosen)}.</Body>
          <Button label="Done" onPress={close} />
          <Button label="See all my alerts" variant="secondary" onPress={() => router.replace("/(tabs)/alerts")} />
        </View>
      ) : (
        <View style={s.gap}>
          <Title>Get told when tickets are released</Title>
          <Body muted>Curva watches the official listing for this date and emails you when tickets are released or returned. You buy directly from the official seller.</Body>

          {chosen ? (
          <View style={s.card} accessible accessibilityLabel={`Alert for ${chosen.name}, ${alertDateLabel(chosen)}${chosen.venue ? `, ${chosen.venue}` : ""}`}>
            <Text style={s.kicker}>This alert is for</Text>
            <Text style={s.name}>{chosen.name}</Text>
            <Text style={s.when}>{alertDateLabel(chosen)}</Text>
            {chosen.venue || chosen.city ? <Text style={s.where}>{[chosen.venue, chosen.city].filter(Boolean).join(" · ")}</Text> : null}
            <Pressable accessibilityRole="button" accessibilityHint={dates.length > 1 ? "Pick a different date from the list" : "Go back and choose a different event or date"} hitSlop={8} onPress={() => (dates.length > 1 ? setChoosing((v) => !v) : close())}>
              <Text style={s.change}>{dates.length > 1 ? (choosing ? "Hide dates" : "Change date") : "Wrong event or date? Go back"}</Text>
            </Pressable>
          </View>
          ) : (
            <Text style={s.kicker} accessibilityRole="header">Choose the date you want ({dates.length} dates)</Text>
          )}

          {choosing ? (
            <View style={s.list} accessibilityRole="radiogroup">
              {dates.map((d) => {
                const on = d.id === selectedId;
                return (
                  <Pressable
                    key={d.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => {
                      setSelectedId(d.id);
                      setChoosing(false);
                    }}
                    style={[s.option, on && s.optionOn]}
                  >
                    <Ionicons name={on ? "radio-button-on" : "radio-button-off"} size={20} color={on ? brand.navy : colors.muted} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.optionTitle}>{alertDateLabel(d)}</Text>
                      <Text style={s.optionMeta}>{[d.venue, d.city].filter(Boolean).join(" · ")}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {error ? <Text style={s.error} accessibilityLiveRegion="polite">{error}</Text> : null}

          {ready && !session ? (
            <>
              <Button label="Sign in to create this alert" disabled={!chosen} onPress={() => router.push("/auth")} />
              <Body muted>You'll come back here after signing in. Nothing is saved until you tap Create.</Body>
            </>
          ) : (
            <Button label={state === "saving" ? "Creating…" : chosen ? "Create Ticket Alert" : "Choose a date first"} disabled={state === "saving" || !ready || !chosen} onPress={() => void create()} />
          )}
          <Button label="Cancel" variant="secondary" onPress={close} />
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: space.lg, paddingBottom: space.xl * 2 },
  gap: { gap: space.md },
  cancel: { fontFamily: "Manrope-SemiBold", fontSize: 17, color: colors.cobalt },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.card, backgroundColor: colors.surface, padding: space.md, gap: 4 },
  kicker: { fontFamily: "Manrope-SemiBold", fontSize: 13, color: colors.muted },
  name: { fontFamily: "Manrope-ExtraBold", fontSize: 19, color: colors.ink },
  when: { fontFamily: "Manrope-SemiBold", fontSize: 16, color: colors.ink },
  where: { fontFamily: "Manrope-Medium", fontSize: 15, color: colors.muted },
  change: { fontFamily: "Manrope-SemiBold", fontSize: 15, color: colors.cobalt, textDecorationLine: "underline", marginTop: space.sm },
  list: { gap: space.sm },
  option: { flexDirection: "row", alignItems: "center", gap: space.sm, borderWidth: 1, borderColor: colors.border, borderRadius: radius.control, padding: space.md, minHeight: 56, backgroundColor: colors.surface },
  optionOn: { borderColor: brand.navy, borderWidth: 2 },
  optionTitle: { fontFamily: "Manrope-SemiBold", fontSize: 16, color: colors.ink },
  optionMeta: { fontFamily: "Manrope-Medium", fontSize: 14, color: colors.muted },
  error: { fontFamily: "Manrope-SemiBold", fontSize: 15, color: colors.danger },
});
