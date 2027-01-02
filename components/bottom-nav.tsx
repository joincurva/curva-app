import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { TABS } from "../lib/tabs";
import { brand } from "../lib/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

/** The same menu as the tab bar, shown on screens opened from a tab so the menu never disappears. */
export function BottomNav() {
  return (
    <View style={s.bar} accessibilityRole="tablist">
      {TABS.map((tab) => (
        <Pressable
          key={tab.name}
          accessibilityRole="tab"
          accessibilityLabel={tab.title}
          style={s.item}
          onPress={() => router.navigate(tab.href)}
        >
          <Ionicons name={`${tab.icon}-outline` as IconName} size={24} color={brand.mist} />
          <Text style={s.label}>{tab.title}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: "row", height: 84, paddingTop: 8, paddingBottom: 20, backgroundColor: brand.navy },
  item: { flex: 1, alignItems: "center", justifyContent: "flex-start", gap: 2 },
  label: { fontFamily: "Manrope-Bold", fontSize: 11, fontWeight: "700", color: brand.mist },
});
