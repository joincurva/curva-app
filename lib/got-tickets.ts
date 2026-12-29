import { Alert } from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { markGoing, type GoingInput } from "./api";
import { openOfficialTickets, whenBackInCurva } from "./official";
import { askForRatingAfterGoodMoment } from "./review";
import { shareWithFriend } from "./share";

/** The post a fan shares once they've got tickets. Links to the app so friends can join them. */
export function goingShareText(event: GoingInput) {
  return `I'm going to ${event.name}! 🎟️ Who else is going? I keep my shows and presales in Curva: https://joincurva.com/get?src=share-going`;
}

/**
 * Opens the official page in the seller's app or the fan's browser. When they come back to Curva,
 * ask whether they got tickets, so the show lands in My Shows without them doing anything else.
 */
export async function buyThenAsk(event: GoingInput, token?: string) {
  const opened = await openOfficialTickets(event.officialUrl);
  if (!opened) return;
  if (opened === "external") whenBackInCurva(() => askAfterHandoff(event, token));
  else askAfterHandoff(event, token);
}

function askAfterHandoff(event: GoingInput, token?: string) {
  if (!token) {
    Alert.alert("Got tickets?", "Sign in and Curva keeps your shows in one place, with a countdown and a show-day plan.", [
      { text: "Not now", style: "cancel" },
      { text: "Sign in", onPress: () => router.push("/auth") },
    ]);
    return;
  }
  Alert.alert("Did you get tickets?", event.name, [
    { text: "Not this time", style: "cancel" },
    {
      text: "Yes, I'm going",
      onPress: () =>
        void markGoing(event, token)
          .then(() => {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
            Alert.alert("Added to My Shows", "We'll stop sale reminders for this one and get your show day ready.", [
              { text: "Done", style: "cancel", onPress: () => void askForRatingAfterGoodMoment() },
              { text: "Share that I'm going", onPress: () => void shareWithFriend("going", goingShareText(event)) },
              { text: "Open My Shows", onPress: () => { router.push("/(tabs)"); void askForRatingAfterGoodMoment(2500); } },
            ]);
          })
          .catch((x) => Alert.alert("Couldn't save that", x instanceof Error ? x.message : "Try again in a moment.")),
    },
  ]);
}
