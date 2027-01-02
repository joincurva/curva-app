import React, { useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getCompanion } from "../lib/api";
import { openOfficialTickets } from "../lib/official";
import type { Companion } from "../lib/types";
import { colors, radius, space } from "../lib/theme";

/**
 * Getting there and venue essentials for any event, no "going" required: directions, transit, the forecast when it's
 * close enough to be reliable, and the venue's own policies from its official listing. Sections with no source are left out.
 */
export function VenueEssentials({ eventId, venue, city, officialUrl }: { eventId?: string; venue?: string; city?: string; officialUrl?: string }) {
  const [info, setInfo] = useState<Companion>();
  useEffect(() => {
    if (!eventId) return;
    let live = true;
    void getCompanion(eventId).then((c) => live && setInfo(c)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [eventId]);
  const place = encodeURIComponent([venue, city].filter(Boolean).join(", "));
  if (!venue && !info) return null;
  const guide = info?.venueGuide;
  const rows = guide
    ? ([
        ["shield-checkmark-outline", "Bags and venue rules", guide.rules],
        ["car-outline", "Parking", guide.parking],
        ["accessibility-outline", "Accessibility", guide.accessibility],
        ["ticket-outline", "Will call", guide.willCall],
        ["time-outline", "Box office", guide.boxOfficeHours],
        ["people-outline", "Kids", guide.childPolicy],
      ] as const).filter(([, , text]) => Boolean(text))
    : [];
  const seats = info?.seatGuide;
  return (
    <>
    {seats ? (
      <View style={s.card}>
        <Text accessibilityRole="header" style={s.h2}>{seats.heading}</Text>
        {seats.tips.map((tip) => (
          <View key={tip.title} style={s.tip}>
            <Ionicons name="star-outline" size={22} color={colors.cobalt} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.tipTitle}>{tip.title}</Text>
              <Text style={s.tipText}>{tip.text}</Text>
            </View>
          </View>
        ))}
        {officialUrl ? (
          <Pressable accessibilityRole="link" accessibilityHint="Opens the official event page with its seating chart" hitSlop={8} onPress={() => void openOfficialTickets(officialUrl)}>
            <Text style={s.link}>Open the official seating chart</Text>
          </Pressable>
        ) : null}
        <Text style={s.small}>{seats.note}</Text>
      </View>
    ) : null}
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.h2}>Getting there{venue ? ` · ${venue}` : ""}</Text>
      <View style={s.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Directions to ${venue ?? "the venue"}`} style={s.action} onPress={() => void Linking.openURL(info?.directions.apple ?? `https://maps.apple.com/?daddr=${place}`)}>
          <Ionicons name="navigate" size={18} color={colors.cobalt} />
          <Text style={s.actionText}>Directions</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Public transit to ${venue ?? "the venue"}`} style={s.action} onPress={() => void Linking.openURL(info?.directions.appleTransit ?? `https://maps.apple.com/?daddr=${place}&dirflg=r`)}>
          <Ionicons name="train" size={18} color={colors.cobalt} />
          <Text style={s.actionText}>Transit</Text>
        </Pressable>
      </View>
      {info?.weather ? (
        <View style={s.tip}>
          <Ionicons name="partly-sunny-outline" size={22} color={colors.cobalt} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.tipTitle}>{info.weather.label}: {info.weather.temperature}°{info.weather.unit} · {info.weather.summary}</Text>
            <Text style={s.small}>{info.weather.rainChance != null ? `${info.weather.rainChance}% chance of rain. ` : ""}Forecast from the {info.weather.source}.</Text>
          </View>
        </View>
      ) : null}
      {rows.map(([icon, title, text]) => (
        <View key={title} style={s.tip}>
          <Ionicons name={icon} size={22} color={colors.cobalt} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.tipTitle}>{title}</Text>
            <Text style={s.tipText}>{text}</Text>
          </View>
        </View>
      ))}
      {rows.length ? (
        <Text style={s.small}>From the venue&apos;s official Ticketmaster listing. Policies can change, so check the venue&apos;s website before you go.</Text>
      ) : info ? (
        <Text style={s.small}>The official listing doesn&apos;t include the venue&apos;s bag, parking or accessibility policies. Check the venue&apos;s website before you go.</Text>
      ) : null}
    </View>
    </>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, padding: space.lg, gap: space.md },
  h2: { fontFamily: "Manrope-ExtraBold", fontSize: 19, fontWeight: "800", color: colors.ink },
  actions: { flexDirection: "row", gap: space.sm },
  action: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderWidth: 1, borderColor: colors.border, borderRadius: radius.control, minHeight: 44, paddingHorizontal: space.md },
  actionText: { fontFamily: "Manrope-Bold", fontSize: 15, fontWeight: "700", color: colors.cobalt },
  tip: { flexDirection: "row", gap: space.md, alignItems: "flex-start" },
  tipTitle: { fontFamily: "Manrope-Bold", fontSize: 15, fontWeight: "700", color: colors.ink },
  tipText: { fontFamily: "Manrope-Regular", flex: 1, fontSize: 15, lineHeight: 21, color: colors.muted },
  link: { fontFamily: "Manrope-SemiBold", fontSize: 15, color: colors.cobalt, textDecorationLine: "underline" },
  small: { fontFamily: "Manrope-Regular", fontSize: 12, lineHeight: 17, color: colors.muted },
});
