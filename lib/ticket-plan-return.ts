import * as SecureStore from "expo-secure-store";
import { freshTicketPlanReturn } from "./ticket-plan";
const KEY = "curva.ticketPlanReturn.v1";
export async function rememberTicketPlanReturn() {
  await SecureStore.setItemAsync(KEY, String(Date.now()));
}
export async function clearTicketPlanReturn() {
  await SecureStore.deleteItemAsync(KEY).catch(() => undefined);
}
/** Only the one reviewed pilot route can be resumed, not an arbitrary URL. */
export async function takeTicketPlanReturn() {
  const value = await SecureStore.getItemAsync(KEY).catch(() => null);
  await clearTicketPlanReturn();
  return freshTicketPlanReturn(value, Date.now());
}
