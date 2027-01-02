import React from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import type { ColorValue } from "react-native";
import { brand } from "../../lib/theme";
import { TABS } from "../../lib/tabs";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

// One icon family, one size, filled when selected: every tab reads the same.
const icon =
  (name: string) =>
  ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <Ionicons name={(focused ? name : `${name}-outline`) as IconName} size={24} color={color as string} />
  );

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: brand.gold,
        tabBarInactiveTintColor: brand.mist,
        tabBarStyle: {
          height: 84,
          paddingTop: 8,
          paddingBottom: 20,
          backgroundColor: brand.navy,
          borderTopColor: brand.navy,
        },
        tabBarLabelStyle: { fontFamily: "Manrope-Bold", fontSize: 11, fontWeight: "700" },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title, tabBarIcon: icon(tab.icon) }} />
      ))}
    </Tabs>
  );
}
