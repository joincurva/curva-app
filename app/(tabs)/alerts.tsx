import React, { useCallback, useState } from "react";
import { Alert as NativeAlert, FlatList, StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import {
  Body,
  Button,
  Card,
  Input,
  Screen,
  State,
  Title,
} from "../../components/ui";
import { request } from "../../lib/api";
import { SignupList } from "../../components/signup-list";
import { useSession } from "../../lib/session";
import type { Alert } from "../../lib/types";
import { space } from "../../lib/theme";
export default function Alerts() {
  const { session } = useSession();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    await Promise.resolve();
    if (!session) return;
    setLoading(true);
    try {
      setAlerts(
        (
          await request<{ alerts: Alert[] }>(
            "/api/ticket-alerts",
            {},
            session.token,
          )
        ).alerts,
      );
    } catch (x) {
      setError(x instanceof Error ? x.message : "Alerts unavailable.");
    } finally {
      setLoading(false);
    }
  }, [session]);
  // Reload whenever the tab is shown, so an alert just created from an event is already listed.
  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => void load(), 0);
      return () => clearTimeout(timer);
    }, [load]),
  );
  const create = async () => {
    if (!session || query.trim().length < 2) return;
    setLoading(true);
    try {
      await request(
        "/api/ticket-alerts",
        {
          method: "POST",
          body: JSON.stringify({
            email: session.user.email,
            query: query.trim(),
            // A typed search, never a leftover event ID: exact-date alerts are created from the event itself (app/alert/new).
            countryCode: "US",
            quantity: 2,
            notificationPreference: "email",
          }),
        },
        session.token,
      );
      setQuery("");
      await load();
    } catch (x) {
      setError(x instanceof Error ? x.message : "Alert could not be created.");
    } finally {
      setLoading(false);
    }
  };
  const change = async (a: Alert, status?: "active" | "paused") => {
    if (!session) return;
    setLoading(true);
    setError("");
    try {
      await request(
        `/api/ticket-alerts/${encodeURIComponent(a.id)}`,
        {
          method: status ? "PATCH" : "DELETE",
          body: status ? JSON.stringify({ status }) : undefined,
        },
        session.token,
      );
      await load();
    } catch (x) {
      setError(
        x instanceof Error
          ? x.message
          : `Alert could not be ${status ? "updated" : "deleted"}.`,
      );
    } finally {
      setLoading(false);
    }
  };
  if (!session)
    return (
      <Screen>
        <View style={s.content}>
          <Title>Ticket Alerts</Title>
          <Body muted>
            Sign in and Curva watches official listings for you, then tells you
            when tickets are released.
          </Body>
          <Button label="Sign in" onPress={() => router.push("/auth")} />
        </View>
      </Screen>
    );
  const label = (a: Alert) => (a.status === "active" ? "Watching" : a.status === "paused" ? "Paused" : a.status === "pending" ? "Starting" : a.status);
  return (
    <Screen>
      <FlatList
        data={alerts}
        keyExtractor={(a) => a.id}
        contentContainerStyle={s.content}
        refreshing={loading && alerts.length > 0}
        onRefresh={load}
        ListHeaderComponent={
          <View style={s.form}>
            <Title>My alerts</Title>
            <Body muted>Curva watches the official listing and emails you when tickets are released or returned.</Body>
            {error ? <State kind="error" message={error} onRetry={load} /> : null}
          </View>
        }
        renderItem={({ item }) => (
          <Card>
            <View style={s.itemHead}>
              <Body>{item.eventName ?? item.query}</Body>
              <View style={[s.chip, item.status === "active" ? s.chipOn : s.chipOff]} accessibilityLabel={`Status: ${label(item)}`}>
                <Body>{label(item)}</Body>
              </View>
            </View>
            {item.venue || item.city ? <Body muted>{[item.venue, item.city].filter(Boolean).join(" · ")}</Body> : null}
            <View style={s.row}>
              {item.status === "active" ? (
                <Button variant="secondary" label="Pause" disabled={loading} onPress={() => void change(item, "paused")} />
              ) : item.status === "paused" ? (
                <Button variant="secondary" label="Resume" disabled={loading} onPress={() => void change(item, "active")} />
              ) : null}
              <Button
                variant="danger"
                label="Delete"
                disabled={loading}
                onPress={() =>
                  NativeAlert.alert("Delete this alert?", "Curva will stop watching this listing for you.", [
                    { text: "Cancel", style: "cancel" },
                    { text: "Delete", style: "destructive", onPress: () => void change(item) },
                  ])
                }
              />
            </View>
          </Card>
        )}
        ItemSeparatorComponent={() => <View style={{ height: space.md }} />}
        ListEmptyComponent={
          loading ? (
            <State kind="loading" message="Loading your alerts…" />
          ) : error ? null : (
            <State kind="empty" message="No alerts yet. Open any event and tap Create a Ticket Alert, and it shows up here." />
          )
        }
        ListFooterComponent={
          <View style={s.footer}>
            <SignupList />
            <View style={s.form}>
              <Title>Add an alert</Title>
              <Body muted>For an exact date, open the event and tap Create a Ticket Alert. Or watch an artist, team or show by name:</Body>
              <Button label="Find an event" variant="secondary" onPress={() => router.navigate("/(tabs)/discover")} />
              <Input accessibilityLabel="Artist, team or show to watch" placeholder="Artist, team or show" value={query} onChangeText={setQuery} />
              <Button label="Watch by name" disabled={loading || query.trim().length < 2} onPress={create} />
            </View>
          </View>
        }
      />
    </Screen>
  );
}
const s = StyleSheet.create({
  content: { padding: space.lg, gap: space.md, paddingBottom: 120 },
  form: { gap: space.md, marginBottom: space.lg },
  footer: { gap: space.xl, marginTop: space.xl },
  row: { flexDirection: "row", gap: space.sm, flexWrap: "wrap" },
  itemHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  chipOn: { backgroundColor: "#DDF3E4" },
  chipOff: { backgroundColor: "#ECEEF3" },
});
