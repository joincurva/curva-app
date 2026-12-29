import { ActionSheetIOS, Alert, AppState, Linking, Platform, Share } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { brand } from "./theme";

/** Only verified official ticket pages open from Curva. */
export function officialTicketUrl(raw?: string): URL | undefined {
  if (!raw) return undefined;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:") return undefined;
  if (!(url.hostname === "ticketmaster.com" || url.hostname.endsWith(".ticketmaster.com"))) return undefined;
  return url;
}

/** Any https page (official team, club or venue source). */
export function httpsUrl(raw?: string): URL | undefined {
  try {
    const url = raw ? new URL(raw) : undefined;
    return url?.protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}

/** The in-Curva sheet (Safari view). Used only when the fan chooses it, or when the system can't open the link. */
async function openInCurva(url: string) {
  try {
    await WebBrowser.openBrowserAsync(url, {
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
      controlsColor: brand.navy,
      toolbarColor: brand.navy,
      dismissButtonStyle: "done",
      readerMode: false,
      enableBarCollapsing: true,
    });
    return true;
  } catch {
    Alert.alert("Could not open the official page", "Check your connection and try again.");
    return false;
  }
}

/**
 * Hands the exact official page to iOS. If the seller's app is installed and the link supports it,
 * iOS opens that app at the event; otherwise the fan's default browser (Chrome, Safari or another).
 * Falls back to the in-Curva sheet if the system can't open it.
 */
export async function openExternally(raw: string) {
  try {
    await Linking.openURL(raw);
    return "external" as const;
  } catch {
    return (await openInCurva(raw)) ? ("sheet" as const) : undefined;
  }
}

/** Opens the verified official ticket page in the seller's app or the fan's browser. */
export async function openOfficialTickets(raw?: string) {
  const url = officialTicketUrl(raw);
  if (!url) {
    Alert.alert("Official link unavailable", "Curva only opens verified official ticket pages, and this listing doesn't have one yet.");
    return undefined;
  }
  return openExternally(url.toString());
}

/** Opens an official https source (team, club, venue) in the fan's browser or its app. */
export function openOfficialSource(raw?: string) {
  const url = httpsUrl(raw);
  if (url) void openExternally(url.toString());
}

/** Other ways to open an official ticket page: inside Curva, or share/copy the link. */
export function otherWaysToOpen(raw?: string) {
  const url = officialTicketUrl(raw)?.toString();
  if (!url) return;
  const inCurva = () => void openInCurva(url);
  const share = () => void Share.share(Platform.OS === "ios" ? { url } : { message: url }).catch(() => undefined);
  if (Platform.OS === "ios") {
    ActionSheetIOS.showActionSheetWithOptions(
      { title: "Official ticket page", message: url.replace(/^https:\/\//, "").slice(0, 80), options: ["Open inside Curva", "Copy or share link", "Cancel"], cancelButtonIndex: 2 },
      (i) => (i === 0 ? inCurva() : i === 1 ? share() : undefined),
    );
  } else {
    Alert.alert("Official ticket page", undefined, [{ text: "Open inside Curva", onPress: inCurva }, { text: "Copy or share link", onPress: share }, { text: "Cancel", style: "cancel" }]);
  }
}

/** Runs once when the fan comes back to Curva after a handoff (within 3 hours). */
export function whenBackInCurva(run: () => void, maxMs = 3 * 60 * 60 * 1000) {
  let left = false;
  const started = Date.now();
  const sub = AppState.addEventListener("change", (state) => {
    if (state === "background" || state === "inactive") left = true;
    else if (state === "active" && left) {
      sub.remove();
      if (Date.now() - started <= maxMs) setTimeout(run, 400);
    }
  });
  setTimeout(() => sub.remove(), maxMs);
}
