import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Body, Button, Screen, State, Title } from "../../components/ui";
import { request } from "../../lib/api";
import { useSession } from "../../lib/session";
import { clearMissionReturn, takeMissionReturn } from "../../lib/ticket-mission-return";
import { clearTicketPlanReturn, takeTicketPlanReturn } from "../../lib/ticket-plan-return";
import { takeReminderReturn } from "../../lib/reminder-return";
import { reportStep } from "../../lib/install";
import type { User } from "../../lib/types";
import { space } from "../../lib/theme";
export default function NativeAuthExchange() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const { setSession } = useSession();
  const [error, setError] = useState(
    typeof token === "string" ? "" : "This sign-in link is incomplete.",
  );
  useEffect(() => {
    if (typeof token !== "string") return;
    request<{ sessionToken: string; user: User; firstVerification?: boolean }>("/api/auth/native-session", {
      method: "POST",
      body: JSON.stringify({ token }),
    })
      .then(async (result) => {
        await setSession({ token: result.sessionToken, user: result.user });
        void reportStep(result.firstVerification ? "account_created" : "signed_in");
        const pendingReminder = await takeReminderReturn();
        if (pendingReminder) {
          await clearTicketPlanReturn();
          await clearMissionReturn();
          router.replace({ pathname: "/sale/[key]", params: { key: pendingReminder.saleKey, title: pendingReminder.title, confirmEventId: pendingReminder.eventId } });
        } else if (await takeTicketPlanReturn()) {
          await clearMissionReturn();
          router.replace({ pathname: "/presales/[performer]", params: { performer: "bon-jovi" } });
        } else {
          const mission = await takeMissionReturn();
          if (mission) router.replace({ pathname: "/ticket-missions", params: mission });
          else router.replace("/welcome");
        }
      })
      .catch((x) =>
        setError(
          x instanceof Error
            ? x.message
            : "This sign-in link could not be verified.",
        ),
      );
  }, [setSession, token]);
  return (
    <Screen>
      <View style={s.content}>
        <Title>Signing you in</Title>
        {error ? (
          <>
            <State kind="error" message={error} />
            <Button
              label="Request a new link"
              onPress={() => router.replace("/auth")}
            />
          </>
        ) : (
          <Body muted>Securely verifying your one-time Curva link…</Body>
        )}
      </View>
    </Screen>
  );
}
const s = StyleSheet.create({ content: { padding: space.xl, gap: space.lg } });
