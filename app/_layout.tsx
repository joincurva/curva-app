import React, { useEffect } from "react";
import { View } from "react-native";
import { BottomNav } from "../components/bottom-nav";
import { MENU_ON } from "../lib/tabs";
import { reportAppOpen } from "../lib/install";
import * as Notifications from "expo-notifications";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SessionProvider } from "../lib/session";
import { colors } from "../lib/theme";
import { AppErrorBoundary } from "../components/error-boundary";
export default function Root() {
  useEffect(() => {
    void reportAppOpen();
    // Tapping a follow alert opens that artist's or team's sales in Curva.
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const performer = response.notification.request.content.data?.performer;
      const fanEventId = response.notification.request.content.data?.fanEventId;
      if (typeof performer === "string" && /^[a-z0-9-]{2,80}$/.test(performer)) router.push(`/presales/${performer}`);
      // A sale or show reminder opens that show.
      else if (typeof fanEventId === "string" && fanEventId.length < 80) router.push({ pathname: "/show/[id]", params: { id: fanEventId } });
      else if (response.notification.request.content.data?.show) router.push("/(tabs)");
    });
    return () => sub.remove();
  }, []);
  return (
    <AppErrorBoundary>
      <SessionProvider>
        <StatusBar style="dark" />
        <Stack
          // Screens opened from a tab keep the bottom menu (lib/tabs.ts MENU_ON); swipe-back still works.
          screenLayout={({ children, route }) =>
            MENU_ON.has(route.name) ? (
              <View style={{ flex: 1, backgroundColor: colors.canvas }}>
                <View style={{ flex: 1 }}>{children}</View>
                <BottomNav />
              </View>
            ) : (
              children
            )
          }
          screenOptions={{
            headerStyle: { backgroundColor: colors.canvas },
            headerShadowVisible: false,
            headerTintColor: colors.ink,
            headerTitleStyle: { fontFamily: "Manrope-ExtraBold" },
            headerBackTitleStyle: { fontFamily: "Manrope-SemiBold" },
            contentStyle: { backgroundColor: colors.canvas },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="event/[id]" options={{ title: "", headerBackTitle: "Back" }} />
          <Stack.Screen name="sale/[key]" options={{ title: "", headerBackTitle: "Back" }} />
          <Stack.Screen name="show/[id]" options={{ title: "", headerBackTitle: "Back" }} />
          <Stack.Screen name="recap" options={{ title: "", headerBackTitle: "Back" }} />
          <Stack.Screen name="apple-music" options={{ title: "", headerBackTitle: "Back" }} />
          <Stack.Screen name="browse/[section]" options={{ title: "", headerBackTitle: "Back" }} />
          <Stack.Screen name="alert/new" options={{ title: "Ticket Alert", headerBackTitle: "Back" }} />
          <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen
            name="auth"
            options={{ title: "Sign in", presentation: "modal" }}
          />
          <Stack.Screen
            name="support"
            options={{ title: "Support", presentation: "modal" }}
          />
        </Stack>
      </SessionProvider>
    </AppErrorBoundary>
  );
}
