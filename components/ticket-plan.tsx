import React, { useEffect, useRef } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { FollowButton } from "./follow-button";
import { isOfficialPlanUrl, ticketPlanShareUrl, type TicketPlan } from "../lib/ticket-plan";
import { reportStep } from "../lib/install";
import { shareWithFriend } from "../lib/share";
import { brand, colors, radius, space } from "../lib/theme";

function openSource(url: string, step?: "ticket_plan_registration_clicked" | "ticket_plan_venue_clicked") {
  if (!isOfficialPlanUrl(url)) return;
  if (step) void reportStep(step);
  void WebBrowser.openBrowserAsync(url, { controlsColor: brand.navy, dismissButtonStyle: "done" }).catch(() => Alert.alert("Couldn't open the official source", "Try again in a moment."));
}
function sourceLabel(url: string) {
  const host = new URL(url).hostname;
  if (host === "www.bonjovi.com") return "Artist";
  if (host === "www.ticketmaster.com") return "Ticketmaster";
  if (host === "support.seatgeek.com") return "SeatGeek";
  return "Venue";
}
function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="link" onPress={onPress} style={s.action}><Text style={s.link}>{label}</Text></Pressable>;
}
export function NativeTicketPlan({ plan }: { plan: TicketPlan }) {
  const viewed = useRef(false);
  useEffect(() => {
    if (!viewed.current) { viewed.current = true; void reportStep("ticket_plan_viewed"); }
  }, []);
  const share = async () => {
    const outcome = await shareWithFriend("sale", `Bon Jovi ticket plan: official registration, city-by-city sale details and sources. ${ticketPlanShareUrl}`);
    if (outcome === "sent") void reportStep("ticket_plan_shared");
    if (outcome === "failed") Alert.alert("Couldn't share", "Try again in a moment.");
  };
  return <View style={s.section}>
    <Text style={s.heading} accessibilityRole="header">Your ticket plan</Text>
    <Text style={s.body}>Pick your show, check registration and confirm local sale times. Curva does not sell tickets or know whether seats are available.</Text>
    <View style={s.card}>
      <Text style={s.title} accessibilityRole="header">First: check artist registration</Text>
      <Text style={s.body}>{plan.registration.detail}</Text>
      <Action label="Official artist registration information" onPress={() => openSource(plan.registration.signupUrl, "ticket_plan_registration_clicked")} />
      <Action label={`Artist announcement · Checked ${plan.registration.checkedOn}`} onPress={() => openSource(plan.registration.sourceUrl)} />
    </View>
    <View style={s.card}>
      <Text style={s.title} accessibilityRole="header">Keep this ticket plan close</Text>
      <FollowButton name="Bon Jovi" ticketPlan />
      <Text style={s.body}>Free Curva account. Follow on web and iPhone for supported listings; following does not secure presale access or tickets.</Text>
      <Pressable accessibilityRole="button" style={s.action} onPress={() => void share()}><Text style={s.link}>Send to your group</Text></Pressable>
    </View>
    {plan.cities.map((city) => <View key={city.eventDate} style={s.card}>
      <Text style={s.title} accessibilityRole="header">{city.city}, {city.region}</Text>
      <Text style={s.body}>{city.dateLabel} · {city.venue}</Text>
      <Text style={s.body}>Primary seller: {city.primarySeller ? `${city.primarySeller} (last reviewed)` : "Not verified"}</Text>
      {city.windows.map((window) => <View key={window.label} style={s.window}>
        <Text style={s.label}>{window.label}{window.kind === "presale" ? " presale" : ""}</Text>
        <Text style={s.body}>{window.detail}</Text>
        {window.sources.map((url) => <Action key={url} label={`Source: ${sourceLabel(url)}`} onPress={() => openSource(url)} />)}
        {window.checkedOn.length ? <Text style={s.note}>Checked {window.checkedOn.join(", ")}</Text> : null}
      </View>)}
      <Action label={`Check official venue information for ${city.city}`} onPress={() => openSource(city.officialInfoUrl, "ticket_plan_venue_clicked")} />
    </View>)}
    <View style={s.card}>
      <Text style={s.title} accessibilityRole="header">Before you join the queue</Text>
      <Text style={s.body}>Confirm eligibility, time and account with the official seller. Set a total budget with fees and ticket quantity. If you miss a sale, check remaining official sale windows and official fan-to-fan options.</Text>
    </View>
  </View>;
}
const s = StyleSheet.create({
  section: { gap: space.md },
  heading: { fontFamily: "Manrope-ExtraBold", color: colors.ink, fontSize: 21, fontWeight: "800" },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.card, padding: space.lg, gap: space.sm },
  title: { fontFamily: "Manrope-ExtraBold", color: colors.ink, fontSize: 18, fontWeight: "800" },
  label: { fontFamily: "Manrope-Bold", color: colors.ink, fontSize: 16, fontWeight: "700" },
  body: { fontFamily: "Manrope-Regular", color: colors.ink, fontSize: 15, lineHeight: 22 },
  note: { fontFamily: "Manrope-Regular", color: colors.muted, fontSize: 13 },
  action: { minHeight: 44, justifyContent: "center" },
  link: { fontFamily: "Manrope-Bold", color: colors.cobalt, fontSize: 15, fontWeight: "700", textDecorationLine: "underline" },
  window: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space.sm, gap: space.sm },
});
