import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { otherWaysToOpen } from "../lib/official";
import { brand, colors, radius, space } from "../lib/theme";

/** The one place a fan leaves Curva to pay: framed so they know what happens and how to get back. */
export function TicketHandoff({ label, onPress, disabled, officialUrl }: { label: string; onPress: () => void; disabled?: boolean; officialUrl?: string }) {
  return (
    <View style={s.box}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Opens the official Ticketmaster page in the Ticketmaster app or your browser."
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [s.button, pressed && { opacity: 0.8 }, disabled && { opacity: 0.45 }]}
      >
        <Ionicons name="ticket-outline" size={20} color={brand.navy} />
        <Text style={s.buttonText}>{label}</Text>
      </Pressable>
      <View style={s.noteRow}>
        <Ionicons name="shield-checkmark-outline" size={16} color={colors.muted} />
        <Text style={s.note}>
          Opens the official event in the Ticketmaster app if you have it, or your browser. You check out with them at face
          value, then come back to Curva.
        </Text>
      </View>
      {officialUrl ? (
        <Pressable accessibilityRole="button" accessibilityHint="Open inside Curva, or copy or share the official link" hitSlop={8} onPress={() => otherWaysToOpen(officialUrl)}>
          <Text style={s.other}>Other ways to open</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  other: { fontFamily: "Manrope-SemiBold", fontSize: 15, fontWeight: "600", color: colors.cobalt, textDecorationLine: "underline", paddingVertical: 4 },
  box: { gap: space.sm },
  button: {
    minHeight: 52,
    borderRadius: radius.control,
    backgroundColor: brand.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    paddingHorizontal: space.lg,
  },
  buttonText: { fontFamily: "Manrope-ExtraBold", color: brand.navy, fontWeight: "800", fontSize: 16 },
  noteRow: { flexDirection: "row", gap: space.sm, alignItems: "flex-start" },
  note: { fontFamily: "Manrope-Regular", flex: 1, fontSize: 13, lineHeight: 18, color: colors.muted },
});
