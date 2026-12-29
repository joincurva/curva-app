import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { Body, Button, Input, Screen, State, Title } from "../../components/ui";
import { FollowButton } from "../../components/follow-button";
import { Ionicons } from "@expo/vector-icons";
import { getPerformer, getPresales, searchPerformers, type PerformerMatch } from "../../lib/api";
import { useReminders } from "../../lib/remind";
import { saleCountdown, dayLabel, showDate, useNow } from "../../lib/time";
import { brand, colors, radius, space } from "../../lib/theme";
import { isBonJoviSale, otherPlanSales, ticketPlanFor, type TicketPlan } from "../../lib/ticket-plan";
import type { PresaleWindow } from "../../lib/types";

function openSale(sale: PresaleWindow) {
  router.push({ pathname: "/sale/[key]", params: { key: sale.key, title: sale.title, sale: JSON.stringify(sale) } });
}

function Window({ sale, reminders }: { sale: PresaleWindow; reminders: ReturnType<typeof useReminders> }) {
  const { saved, checking, remind } = reminders;
  const now = useNow(sale.start);
  return (
    <View style={s.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${sale.title}, ${sale.label}${sale.sourceNotice ? ", provisional" : ""}. Open sale details`}
        onPress={() => openSale(sale)}
        style={({ pressed }) => [s.head, pressed && { opacity: 0.7 }]}
      >
        <View style={s.when}>
          <Text style={s.day}>{dayLabel(sale.start, sale.timeZone)}</Text>
          <Text style={s.time}>{sale.time}</Text>
        </View>
        <View style={s.titleRow}>
          <Text style={s.title} accessibilityRole="header">
            {sale.title}
          </Text>
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </View>
        <View style={s.metaRow}>
          <Text style={[s.badge, sale.kind === "onsale" ? s.onsale : sale.kind === "offer" ? s.offer : s.presale]}>{sale.label}</Text>
          <Text style={s.count}>{saleCountdown(sale, now)}</Text>
        </View>
        {sale.sourceNotice ? <Text style={s.provisional}>Provisional — confirm with club and seller</Text> : null}
      </Pressable>
      {sale.dates.map((date) => {
        const state = saved[date.id];
        const opened = Date.parse(sale.start) <= now;
        const disabled = checking || state === "saving" || state === "on" || state === "not-watching";
        return (
          <View key={date.id} style={s.date}>
            <View style={s.dateText}>
              <Text style={s.dateLine}>{showDate(date.date)}</Text>
              <Text style={s.venue}>
                {date.venue}, {date.city}
                {date.region ? `, ${date.region}` : ""}
              </Text>
            </View>
            <View style={s.actions}>
              {!opened ? <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remind me about ${date.name} on ${showDate(date.date)}`}
                accessibilityState={{ disabled, checked: state === "on" }}
                disabled={disabled}
                onPress={() => void remind(date, sale)}
                style={[s.remind, state === "on" && s.remindOn]}
              >
                <Ionicons
                  name={state === "on" ? "notifications" : "notifications-outline"}
                  size={16}
                  color={state === "on" ? brand.navy : "white"}
                />
                <Text style={[s.remindText, state === "on" && s.remindTextOn]}>
                  {checking ? "Checking…" : state === "on" ? "Reminder saved" : state === "saving" ? "Saving…" : state === "off" ? "Enable reminders" : state === "not-watching" ? "Not watching" : "Remind me"}
                </Text>
              </Pressable> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Sale details for ${date.name}`}
                onPress={() => openSale(sale)}
                style={s.official}
              >
                <Text style={s.officialText}>Details</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export default function Presales() {
  const reminders = useReminders();
  const [query, setQuery] = useState("");
  const [sales, setSales] = useState<PresaleWindow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [match, setMatch] = useState<PerformerMatch>();
  const [ticketPlan, setTicketPlan] = useState<TicketPlan>();
  const load = useCallback(async (q = "") => {
    setLoading(true);
    setError("");
    try {
      // A search for an artist, team or show leads with them, even when no new sale is opening soon.
      const [r, m, pilot] = await Promise.all([getPresales(q).catch((x) => { setError(x instanceof Error ? x.message : "The presale calendar could not load."); return undefined; }), q.trim().length >= 2 ? searchPerformers(q.trim()).catch(() => ({ matches: [] })) : Promise.resolve({ matches: [] as PerformerMatch[] }), getPerformer("bon-jovi").catch(() => undefined)]);
      const plan = ticketPlanFor(pilot?.ticketPlan, "bon-jovi");
      setTicketPlan(plan);
      setSales((r?.sales ?? []).flatMap((sale) => plan && isBonJoviSale(sale) ? otherPlanSales([sale], plan) : [sale]));
      setMatch(m.matches.find((x) => x.name.toLowerCase().startsWith(q.trim().toLowerCase())));
    } catch (x) {
      setError(x instanceof Error ? x.message : "The presale calendar could not load.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);
  const planMatches = ticketPlan && (!query.trim() || "bon jovi".includes(query.trim().toLowerCase()) || ticketPlan.cities.some((c) => c.city.toLowerCase().includes(query.trim().toLowerCase())));
  return (
    <Screen>
      <FlatList
        data={sales}
        keyExtractor={(sale) => sale.key}
        renderItem={({ item, index }) => (
          <>
            {item.kind === "offer" && sales[index - 1]?.kind !== "offer" ? (
              <View style={s.offers}>
                <Text style={s.offersTitle} accessibilityRole="header">Official offers</Text>
                <Text style={s.offersBody}>
                  Discounts, card-member seats and packages that open with or after the general on-sale, so they aren&apos;t
                  presales. Which seats, how many and when each one ends are on its official page.
                </Text>
              </View>
            ) : null}
            <Window sale={item} reminders={reminders} />
          </>
        )}
        ItemSeparatorComponent={() => <View style={{ height: space.md }} />}
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={loading && sales.length > 0} onRefresh={() => void load(query)} />}
        ListHeaderComponent={
          <View style={s.header}>
            <View style={s.band}>
              <Text style={s.bandTitle}>Presales</Text>
              <Text style={s.bandBody}>
                Supported official presales and on-sales in the next 30 days, in the venue&apos;s local time. Confirm ticket prices and access on the official page.
              </Text>
            </View>
            <Input
              accessibilityLabel="Search artist, team, venue or city"
              placeholder="Artist, team, venue or city"
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => void load(query)}
              returnKeyType="search"
            />
            <Button label="Search" variant="secondary" onPress={() => void load(query)} disabled={loading} />
            {planMatches ? <View style={s.card}>
              <Text style={s.title} accessibilityRole="header">Bon Jovi 2027 ticket plan</Text>
              <Text style={s.matchMeta}>Check registration and official city-specific sale details, even if a provider listing is missing.</Text>
              <Button label="Open ticket plan" onPress={() => router.push({ pathname: "/presales/[performer]", params: { performer: "bon-jovi" } })} />
            </View> : null}
            {match && !loading && !(ticketPlan && match.slug === "bon-jovi") ? (
              <View style={s.match}>
                <Text style={s.matchName}>{match.name}</Text>
                <Text style={s.matchMeta}>
                  {match.dates ? `${match.dates} upcoming ${match.dates === 1 ? "date" : "dates"} on official listings. ` : "No dates listed right now. "}
                  {sales.length ? "New sales opening soon are below." : match.dates ? "Tickets are on sale now from the official seller. Follow and Curva tells you about any new presale." : "Follow and Curva tells you the moment dates are announced."}
                </Text>
                <View style={s.matchActions}>
                  <FollowButton compact kind={match.kind === "venue" ? "artist" : match.kind} name={match.name} />
                  {match.dates ? (
                    <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/presales/[performer]", params: { performer: match.slug, name: match.name, kind: match.kind } })}>
                      <Text style={s.matchLink}>See every date</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <State kind="loading" message="Loading official sale times…" />
          ) : error ? (
            <State kind="error" message={error} onRetry={() => void load(query)} />
          ) : (
            <State kind="empty" message={planMatches ? "No other supported sale windows in the next 30 days." : match ? `No new ${match.name} sales are opening in the next 30 days.` : "No official sales match that search in the next 30 days."} />
          )
        }
        ListFooterComponent={
          sales.length ? (
            <Body muted>
              From Ticketmaster&apos;s official listing. Curva isn&apos;t affiliated with any artist, team, venue or ticket seller.
            </Body>
          ) : null
        }
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  offers: { gap: space.xs, marginTop: space.lg, marginBottom: space.md },
  offersTitle: { fontFamily: "Manrope-ExtraBold", color: colors.ink, fontSize: 22, fontWeight: "800" },
  offersBody: { fontFamily: "Manrope-Regular", color: colors.muted, fontSize: 15, lineHeight: 21 },
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  header: { gap: space.md, marginBottom: space.md },
  band: {
    backgroundColor: brand.navy,
    borderRadius: radius.card,
    padding: space.lg,
    gap: space.sm,
    borderBottomWidth: 4,
    borderBottomColor: brand.gold,
  },
  bandTitle: { fontFamily: "Manrope-ExtraBold", color: "white", fontSize: 30, fontWeight: "800", letterSpacing: -0.6 },
  bandBody: { fontFamily: "Manrope-Regular", color: brand.mist, fontSize: 15, lineHeight: 22 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopWidth: 3,
    borderTopColor: brand.periwinkle,
    padding: space.lg,
    gap: space.sm,
  },
  head: { gap: space.sm },
  titleRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  metaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm },
  provisional: { fontFamily: "Manrope-Bold", fontSize: 13, fontWeight: "700", color: colors.warning },
  count: { fontFamily: "Manrope-Bold", fontSize: 13, fontWeight: "700", color: colors.muted, fontVariant: ["tabular-nums"] },
  when: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  day: { fontFamily: "Manrope-ExtraBold", fontSize: 14, fontWeight: "800", color: colors.cobalt },
  time: { fontFamily: "Manrope-Bold", fontSize: 14, fontWeight: "700", color: colors.ink },
  title: { fontFamily: "Manrope-ExtraBold", flex: 1, fontSize: 19, lineHeight: 24, fontWeight: "800", color: colors.ink },
  badge: {
    fontFamily: "Manrope-Bold", alignSelf: "flex-start",
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
  },
  presale: { backgroundColor: "#E9EDFE", color: colors.cobalt },
  onsale: { backgroundColor: "#FFF4D6", color: colors.warning },
  offer: { backgroundColor: brand.gold, color: brand.navy },
  date: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: space.sm,
    gap: space.sm,
  },
  dateText: { gap: 2 },
  dateLine: { fontFamily: "Manrope-Bold", fontSize: 15, fontWeight: "700", color: colors.ink },
  venue: { fontFamily: "Manrope-Regular", fontSize: 14, color: colors.muted },
  actions: { flexDirection: "row", gap: space.sm },
  remind: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.control,
    backgroundColor: brand.navy,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  remindOn: { backgroundColor: brand.gold },
  remindText: { fontFamily: "Manrope-Bold", color: "white", fontWeight: "700", fontSize: 14 },
  remindTextOn: { color: brand.navy },
  official: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
  },
  officialText: { fontFamily: "Manrope-Bold", color: colors.cobalt, fontWeight: "700", fontSize: 14 },
  match: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.card, padding: space.lg, gap: space.sm },
  matchName: { fontFamily: "Manrope-ExtraBold", color: colors.ink, fontSize: 20, fontWeight: "800" },
  matchMeta: { fontFamily: "Manrope-Regular", color: colors.muted, fontSize: 15, lineHeight: 21 },
  matchActions: { flexDirection: "row", alignItems: "center", gap: space.lg, marginTop: space.xs },
  matchLink: { fontFamily: "Manrope-ExtraBold", color: colors.cobalt, fontSize: 15, fontWeight: "800" },
});
