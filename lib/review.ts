import * as SecureStore from "expo-secure-store";
import * as StoreReview from "expo-store-review";
import { config } from "./config";

const KEY = "curva.review.lastAsked";
const GAP_MS = 120 * 24 * 60 * 60 * 1000; // at most once every ~4 months; Apple also caps it at 3 a year

/**
 * Asks for an App Store rating with Apple's own prompt, only after a good moment
 * (a fan got tickets, or has followed a few artists and teams). Never on first launch,
 * never more than once every few months, and never blocks or throws.
 */
export async function askForRatingAfterGoodMoment(delayMs = 1500) {
  if (config.qaReadOnly) return;
  try {
    const last = Number((await SecureStore.getItemAsync(KEY)) ?? 0);
    if (Date.now() - last < GAP_MS) return;
    if (!(await StoreReview.hasAction())) return;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    await StoreReview.requestReview();
    await SecureStore.setItemAsync(KEY, String(Date.now()));
  } catch {
    // Rating prompts are optional; never interrupt the fan.
  }
}

const COUNT_KEY = "curva.review.goodMoments";

/**
 * Counts small wins (a saved reminder, a new follow). From the second one on, asks for a
 * rating with the same limits as above, so a fan who is clearly getting value can say so.
 */
export async function noteGoodMoment() {
  if (config.qaReadOnly) return;
  try {
    const count = Number((await SecureStore.getItemAsync(COUNT_KEY)) ?? 0) + 1;
    await SecureStore.setItemAsync(COUNT_KEY, String(count));
    if (count >= 2) await askForRatingAfterGoodMoment(2000);
  } catch {
    // Optional; never interrupt the fan.
  }
}

