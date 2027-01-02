// The app's main menu, shared by the tab bar and the bottom menu on screens opened from it.
export const TABS = [
  { name: "index", href: "/(tabs)", title: "Home", icon: "home" },
  { name: "presales", href: "/(tabs)/presales", title: "Presales", icon: "calendar" },
  { name: "discover", href: "/(tabs)/discover", title: "Discover", icon: "search" },
  { name: "ask", href: "/(tabs)/ask", title: "Ask", icon: "chatbubbles" },
  { name: "alerts", href: "/(tabs)/alerts", title: "Alerts", icon: "notifications" },
  { name: "account", href: "/(tabs)/account", title: "Account", icon: "person-circle" },
] as const;

/** Screens that keep the bottom menu visible when opened on top of the tabs. Sign-in, welcome and support stay full screen. */
export const MENU_ON = new Set(["event/[id]", "sale/[key]", "show/[id]", "recap", "apple-music", "browse/[section]", "alert/new", "presales/[performer]"]);
