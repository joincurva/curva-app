import * as SecureStore from "expo-secure-store";
import { freshReminderReturn, type ReminderReturn } from "./reminder-return-rules";
const KEY = "curva.reminderReturn.v1";

/** Save only the selected sale/event identity; never a URL, token, or stale event payload. */
export async function rememberReminderReturn(input: Omit<ReminderReturn, "savedAt">) {
  const raw = JSON.stringify({ ...input, savedAt: Date.now() });
  if (!freshReminderReturn(raw, Date.now())) throw new Error("That sale is no longer available.");
  await SecureStore.setItemAsync(KEY, raw, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
}
export async function clearReminderReturn() {
  await SecureStore.deleteItemAsync(KEY).catch(() => undefined);
}
export async function takeReminderReturn() {
  const raw = await SecureStore.getItemAsync(KEY).catch(() => null);
  await clearReminderReturn();
  return freshReminderReturn(raw, Date.now());
}
