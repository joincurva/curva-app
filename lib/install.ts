import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { config } from "./config";

const KEY = "curva.install-id";

function uuid() {
  // Random v4 id. Anonymous: it isn't tied to the device, the fan or any advertising id.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export async function installIdOrNew() {
  let installId = await SecureStore.getItemAsync(KEY);
  if (!installId) {
    installId = uuid();
    await SecureStore.setItemAsync(KEY, installId);
  }
  return installId;
}

export type OnboardingStep = "welcome_shown" | "picked_first" | "signup_prompt" | "auth_opened" | "account_created" | "signed_in" | "welcome_done" | "apple_music_opened" | "apple_music_connected" | "apple_music_followed" | "welcome_skipped" | "welcome_later" | "ticket_plan_viewed" | "ticket_plan_signup_clicked" | "ticket_plan_registration_clicked" | "ticket_plan_venue_clicked" | "ticket_plan_shared";

/** Anonymous onboarding step, so we can see where new fans stop. Never blocks the app. */
export async function reportStep(step: OnboardingStep) {
  if (config.qaReadOnly) return;
  try {
    const installId = await installIdOrNew();
    await fetch(`${config.apiUrl}/api/mobile/step`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ installId, step, appVersion: Constants.expoConfig?.version }),
    });
  } catch {
    // Best effort.
  }
}

/** Tells Curva the app was opened, so installs and returning fans can be counted. Never blocks the app. */
export async function reportAppOpen() {
  if (config.qaReadOnly) return;
  try {
    const installId = await installIdOrNew();
    await fetch(`${config.apiUrl}/api/mobile/open`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        installId,
        platform: Platform.OS === "android" ? "android" : "ios",
        appVersion: Constants.expoConfig?.version,
      }),
    });
  } catch {
    // Counting opens is best effort.
  }
}

