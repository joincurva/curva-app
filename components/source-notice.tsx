import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { brand, colors, radius, space } from "../lib/theme";
import type { SaleSourceNotice } from "../lib/types";

/** Official sources don't confirm this sale yet: say so, with the date Curva checked and the official page. Same wording as the website. */
export function SourceNotice({ notice, onDark = false }: { notice: SaleSourceNotice; onDark?: boolean }) {
  const open = () => void WebBrowser.openBrowserAsync(notice.sourceUrl, { controlsColor: brand.navy, dismissButtonStyle: "done" }).catch(() => undefined);
  return (
    <View style={[s.box, onDark && s.boxDark]} accessibilityRole="summary">
      <View style={s.head}>
        <Ionicons name="alert-circle-outline" size={18} color={onDark ? brand.gold : colors.warning} />
        <Text style={[s.title, onDark && { color: brand.gold }]}>Not confirmed by the club yet</Text>
      </View>
      <Text style={[s.body, onDark && { color: brand.mist }]}>{notice.note}</Text>
      <Pressable accessibilityRole="link" accessibilityHint="Opens the official club page" onPress={open} style={s.link} hitSlop={8}>
        <Text style={[s.linkText, onDark && { color: "white" }]}>Check official club ticket information</Text>
        <Ionicons name="open-outline" size={14} color={onDark ? "white" : colors.cobalt} />
      </Pressable>
    </View>
  );
}

/** Short tag for list rows. */
export const PROVISIONAL = "Provisional";

const s = StyleSheet.create({
  box: { backgroundColor: "#FFF4D6", borderRadius: radius.control, padding: space.md, gap: space.xs },
  boxDark: { backgroundColor: "rgba(255,216,115,0.12)", borderWidth: 1, borderColor: "rgba(255,216,115,0.4)" },
  head: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { fontFamily: "Manrope-ExtraBold", fontSize: 14, fontWeight: "800", color: colors.ink },
  body: { fontFamily: "Manrope-Regular", fontSize: 14, lineHeight: 20, color: colors.ink },
  link: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 36 },
  linkText: { fontFamily: "Manrope-Bold", fontSize: 14, fontWeight: "700", color: colors.cobalt },
});
