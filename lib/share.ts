import { Share } from "react-native";
import Constants from "expo-constants";
import { config } from "./config";
import { installIdOrNew } from "./install";

/** Where in the app a fan opened the share sheet. Kept short so the website can count each place. */
export type ShareSurface = "reminder" | "sale" | "home" | "going" | "show" | "invite" | "event" | "recap" | "ticket-mission";

/** Anonymous: which share button was used and whether the fan sent it. No message, contact or app they picked. */
async function reportShare(surface: ShareSurface, outcome: "opened" | "sent" | "dismissed") {
  try {
    const installId = await installIdOrNew();
    await fetch(`${config.apiUrl}/api/mobile/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ installId, surface, outcome, appVersion: Constants.expoConfig?.version }),
    });
  } catch {
    // Best effort.
  }
}

/** Opens the iPhone share sheet and counts whether it was sent. Never throws. */
export async function shareWithFriend(surface: ShareSurface, message: string) {
  if (config.qaReadOnly) return "failed" as const;
  void reportShare(surface, "opened");
  try {
    const result = await Share.share({ message });
    const outcome = result.action === Share.sharedAction ? "sent" : "dismissed";
    void reportShare(surface, outcome);
    return outcome;
  } catch {
    // Sharing failed; callers can offer a retry, never treat this as sent.
    return "failed" as const;
  }
}

