import React, { useEffect, useMemo, useState } from "react";
import { openOfficialSource } from "../../lib/official";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { State } from "../../components/ui";
import { FollowButton } from "../../components/follow-button";
import { NativeTicketPlan } from "../../components/ticket-plan";
import { SourceNotice } from "../../components/source-notice";
import { otherPlanSales, ticketPlanFor, withoutPlanDates } from "../../lib/ticket-plan";
import { getPerformer } from "../../lib/api";
import { monogram } from "../../lib/identity";
import { teamColorsByName } from "../../lib/team-colors";
import { brand, colors, radius, space } from "../../lib/theme";
import { saleCountdown, dayLabel, showDate, useNow } from "../../lib/time";
import type { Event, Performer, PerformerDate } from "../../lib/types";

/** Artist, team or show hub: follow, official sales, the dates nearest you, and every date. */
export default function PerformerHub() {
  const { performer = "", name: givenName, kind = "artist", officialUrl } = useLocalSearchParams<{ performer: string; name?: string; kind?: "artist" | "team" | "show"; officialUrl?: string }>();
  const [data, setData] = useState<Performer>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const now = useNow();
  useEffect(() => {
    let live = true;
    setData(undefined);
    setError("");
    getPerformer(performer)
      .then((r) => live && setData(r))
      .catch(() => live && setError("failed"));
    return () => {
      live = false;
    };
  }, [performer, attempt]);
  const plan = useMemo(() => ticketPlanFor(data?.ticketPlan, performer), [data, performer]);
  const dates = useMemo(() => withoutPlanDates(data?.dates ?? [], plan), [data, plan]);
  const sales = useMemo(() => otherPlanSales(data?.sales ?? [], plan), [data, plan]);
  const nearest = useMemo(
    () => dates.filter((d) => d.milesAway != null).sort((a, b) => (a.milesAway ?? 0) - (b.milesAway ?? 0)).slice(0, 3),
    [dates],
  );
  const fallbackName = decodeURIComponent(performer).replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const name = data?.name ?? givenName ?? fallbackName;
  const openOfficial = () => openOfficialSource(officialUrl);
  const team = kind === "team" ? teamColorsByName(name) : undefined;
  const openDate = (d: PerformerDate) => {
    const event: Event = { id: d.id, name: d.name, category: "", date: d.date, time: d.time, venue: d.venue, city: d.city, region: d.region, officialUrl: d.officialUrl, saleStatus: d.saleStatus, source: "Ticketmaster" };
    router.push({ pathname: "/event/[id]", params: { id: d.id, event: JSON.stringify(event) } });
  };
  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <Stack.Screen options={{ title: "", headerBackTitle: "Back" }} />
      <View style={[s.band, team && { borderBottomColor: team.accent, borderBottomWidth: 6 }]}>
        {team ? (
          <View style={s.teamRow} accessibilityElementsHidden importantForAccessibility="no">
            <View style={[s.teamBadge, { backgroundColor: team.accent }]}>
              <Text style={s.teamBadgeText}>{monogram(name)}</Text>
            </View>
            <View style={[s.teamStripe, { backgroundColor: team.primary }]} />
            <View style={[s.teamStripe, { backgroundColor: team.secondary }]} />
          </View>
        ) : null}
        <Text style={s.title} accessibilityRole="header">{name}</Text>
        <Text style={s.sub}>
          {plan ? "Official registration, city-by-city timing and venue information" : data ? `${data.dates.length} upcoming date${data.dates.length === 1 ? "" : "s"} on official listings` : "Official dates and sales"}
        </Text>
        {!plan ? <FollowButton name={name} kind={kind} onDark /> : null}
        {officialUrl && !plan ? (
          <Pressable accessibilityRole="link" onPress={openOfficial} style={s.officialLink}>
            <Text style={s.officialText}>Official tickets</Text>
            <Ionicons name="open-outline" size={15} color={brand.gold} />
          </Pressable>
        ) : null}
      </View>

      {error ? <State kind="error" message={`Curva couldn't load ${name}'s dates just now. Check your connection and try again${officialUrl ? ", or tap Official tickets for the full schedule" : ""}.`} onRetry={() => setAttempt((n) => n + 1)} /> : !data ? <State kind="loading" message="Loading official dates…" /> : null}

      {data?.sourceNotice && !plan ? <SourceNotice notice={data.sourceNotice} /> : null}

      {plan ? <NativeTicketPlan plan={plan} /> : null}

      {sales.length ? (
        <View style={s.section}>
          <Text style={s.h2}>{plan ? "Other Ticketmaster sales" : "Official sales"}</Text>
          {sales.map((sale) => (
            <Pressable
              key={sale.key}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: "/sale/[key]", params: { key: sale.key, title: sale.title, sale: JSON.stringify(sale) } })}
              style={s.row}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.rowTitle}>{sale.label}{sale.sourceNotice ? " · Provisional" : ""}</Text>
                <Text style={s.rowMeta}>{dayLabel(sale.start, sale.timeZone)} · {sale.time} · {saleCountdown(sale, now)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          ))}
        </View>
      ) : null}

      {nearest.length ? (
        <View style={s.section}>
          <Text style={s.h2}>Nearest to you</Text>
          {nearest.map((d) => <DateRow key={d.id} d={d} onPress={() => openDate(d)} />)}
        </View>
      ) : null}

      {dates.length ? (
        <View style={s.section}>
          <Text style={s.h2}>{plan ? "Other upcoming dates" : "All dates"}</Text>
          {dates.map((d) => <DateRow key={d.id} d={d} onPress={() => openDate(d)} />)}
        </View>
      ) : data && !plan ? (
        <State kind="empty" message={`No upcoming dates listed right now. Follow ${name} and Curva tells you the moment new dates are announced.`} />
      ) : null}

      <Text style={s.foot}>{plan ? "Ticket plan uses reviewed official sources. Other dates come from Ticketmaster." : "From Ticketmaster’s official listings."} Curva isn&apos;t affiliated with {name}.</Text>
    </ScrollView>
  );
}

function DateRow({ d, onPress }: { d: PerformerDate; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={s.row}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={s.rowTitle}>{showDate(d.date)}</Text>
        <Text style={s.rowMeta}>
          {d.venue}, {d.city}{d.region ? `, ${d.region}` : ""}{d.milesAway != null ? ` · ${d.milesAway} mi away` : ""}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: space.lg, gap: space.lg, paddingBottom: 60 },
  teamRow: { flexDirection: "row", alignItems: "center", gap: space.sm, marginBottom: space.xs },
  teamBadge: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "rgba(255,255,255,0.45)" },
  teamBadgeText: { fontFamily: "Manrope-ExtraBold", color: "white", fontSize: 17, fontWeight: "800", letterSpacing: 0.5, textShadowColor: "rgba(0,0,0,0.45)", textShadowRadius: 3 },
  teamStripe: { width: 22, height: 6, borderRadius: 3, borderWidth: 1, borderColor: "rgba(255,255,255,0.35)" },
  band: { backgroundColor: brand.navy, borderRadius: radius.card, padding: space.xl, gap: space.sm, borderBottomWidth: 4, borderBottomColor: brand.gold },
  title: { fontFamily: "Manrope-ExtraBold", color: "white", fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  sub: { fontFamily: "Manrope-Regular", color: brand.mist, fontSize: 15, lineHeight: 21 },
  section: { gap: space.sm },
  h2: { fontFamily: "Manrope-ExtraBold", fontSize: 19, fontWeight: "800", color: colors.ink },
  row: { backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, padding: space.lg, flexDirection: "row", alignItems: "center", gap: space.md },
  rowTitle: { fontFamily: "Manrope-Bold", fontSize: 16, fontWeight: "700", color: colors.ink },
  rowMeta: { fontFamily: "Manrope-Regular", fontSize: 13, color: colors.muted },
  foot: { fontFamily: "Manrope-Regular", fontSize: 12, lineHeight: 17, color: colors.muted, textAlign: "center" },
  officialLink: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 36 },
  officialText: { fontFamily: "Manrope-ExtraBold", color: brand.gold, fontWeight: "800", fontSize: 15 },
});
