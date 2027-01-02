import test from "node:test";import assert from"node:assert/strict";import{readFileSync}from"node:fs";const read=p=>readFileSync(new URL(`../${p}`,import.meta.url),"utf8");
test("production profile is pinned to canonical backend",()=>{const eas=JSON.parse(read("eas.json"));assert.ok(eas.build.production);assert.equal(JSON.parse(read("app.json")).expo.extra.apiUrl,"https://joincurva.com")});
test("native paid purchases stay absent",()=>{const pkg=read("package.json");assert.doesNotMatch(pkg,/stripe-react-native|purchases|revenuecat/i);assert.doesNotMatch(read("app/(tabs)/account.tsx"),/Subscribe|Upgrade now|Buy Plus|checkout/i)});
test("official handoff allowlists Ticketmaster HTTPS and stays in Curva",()=>{const o=read("lib/official.ts");assert.match(o,/url\.protocol\s*!==\s*"https:"/);assert.match(o,/ticketmaster\.com/);assert.match(o,/openBrowserAsync/);for(const p of["app/event/[id].tsx","app/sale/[key].tsx","app/(tabs)/presales.tsx"]){const f=read(p);assert.doesNotMatch(f,/WebView|Linking\.openURL/)}assert.match(read("app/event/[id].tsx"),/buyThenAsk/);assert.match(read("app/sale/[key].tsx"),/openOfficialTickets/)});
test("session uses SecureStore and bearer auth",()=>{assert.match(read("lib/session.tsx"),/SecureStore/);assert.match(read("lib/api.ts"),/Authorization/);assert.doesNotMatch(read("lib/session.tsx"),/AsyncStorage/)});
test("push alerts register through the authenticated API and can be turned off",()=>{const p=read("lib/push.ts");assert.match(p,/getExpoPushTokenAsync/);assert.match(p,/\/api\/mobile\/push-token/);assert.match(p,/method: "DELETE"/);assert.match(read("app/(tabs)/account.tsx"),/turnOffSaleAlerts\(session\.token, pushToken\)/)});
test("required native journeys exist",()=>{for(const path of["app/(tabs)/index.tsx","app/(tabs)/presales.tsx","app/(tabs)/discover.tsx","app/(tabs)/ask.tsx","app/(tabs)/alerts.tsx","app/(tabs)/account.tsx","app/event/[id].tsx","app/sale/[key].tsx"])assert.ok(read(path).length>100)});
test("expected HTTP failures receive safe messages",()=>{const api=read("lib/api.ts");for(const status of[401,403,404,409,429,500])assert.match(api,new RegExp(`status ${status}|status === ${status}|status >= ${status}`));assert.match(api,/unreadable server response/);assert.match(api,/AbortError/)});
test("401 clears the secure native session",()=>{assert.match(read("lib/api.ts"),/response\.status === 401.*unauthorizedHandler/);assert.match(read("lib/session.tsx"),/configureUnauthorizedHandler/);assert.match(read("lib/session.tsx"),/setSession\(\)\.catch/)});
test("alert mutations surface failures",()=>{const alerts=read("app/(tabs)/alerts.tsx");assert.match(alerts,/Alert could not be/);assert.match(alerts,/try \{/);assert.match(alerts,/catch \(x\)/)});
test("account destructive actions handle storage and API failures",()=>{const account=read("app/(tabs)/account.tsx");assert.match(account,/Your account could not be deleted/);assert.match(account,/could not clear the secure session/);assert.match(account,/disabled=\{busy\}/)});
test("accessible state and touch controls are present",()=>{const ui=read("components/ui.tsx");assert.match(ui,/accessibilityLiveRegion/);assert.match(ui,/accessibilityState/);assert.match(ui,/minHeight: 48/)});
test("presales open in-app sale screens",()=>{const p=read("app/(tabs)/presales.tsx");assert.match(p,/\/sale\/\[key\]/);assert.match(read("app/(tabs)/index.tsx"),/\/sale\/\[key\]/)});
test("tab icons share one family and size",()=>{const t=read("app/(tabs)/_layout.tsx");assert.match(t,/Ionicons/);assert.match(t,/size=\{24\}/);assert.doesNotMatch(t,/fontSize: 18/)});
test("app uses Curva brand colors",()=>{const t=read("lib/theme.ts");assert.match(t,/#0B1633/);assert.match(t,/#6F8CFF/);assert.match(t,/#FFD873/)});
test("buying hands back to Curva and asks about tickets",()=>{const g=read("lib/got-tickets.ts");assert.match(g,/openOfficialTickets/);assert.match(g,/MARKED_GOING|markGoing/);assert.match(read("app/sale/[key].tsx"),/buyThenAsk/);assert.match(read("app/event/[id].tsx"),/buyThenAsk/);assert.match(read("app/(tabs)/index.tsx"),/My shows/)});
test("follow is available on sale and performer screens and in Account",()=>{assert.match(read("app/sale/[key].tsx"),/FollowButton/);assert.match(read("app/presales/[performer].tsx"),/FollowButton/);assert.match(read("app/(tabs)/account.tsx"),/Following/);assert.match(read("lib/api.ts"),/\/api\/follows/)});
test("sign-in lands on the follow step",()=>{assert.match(read("app/auth/native.tsx"),/\/welcome/);assert.match(read("app/welcome.tsx"),/never want to miss/)});
test("near me asks for location only when tapped and explains why",()=>{const a=JSON.parse(read("app.json"));const p=a.expo.plugins.find((x)=>Array.isArray(x)&&x[0]==="expo-location");assert.ok(p&&/never stored/.test(p[1].locationWhenInUsePermission));assert.match(read("app/(tabs)/discover.tsx"),/deviceCity/)});
test("show screen uses official venue info, directions, forecast and calendar",()=>{const s=read("app/show/[id].tsx");assert.match(s,/getCompanion/);assert.match(s,/Directions/);assert.match(s,/subscribeCalendar/);assert.match(s,/official Ticketmaster listing/)});
test("artist and team hub links from search, sales and Following",()=>{assert.match(read("app/presales/[performer].tsx"),/Nearest to you/);assert.match(read("app/(tabs)/discover.tsx"),/getPerformer/);assert.match(read("app/sale/[key].tsx"),/See every/);assert.match(read("app/(tabs)/account.tsx"),/dates and sales/)});
test("presale sign-ups and sold-out help are in the app",()=>{assert.match(read("app/sale/[key].tsx"),/SignupTracker/);assert.match(read("app/event/[id].tsx"),/SoldOutHelp/);assert.match(read("app/(tabs)/alerts.tsx"),/SignupList/);assert.doesNotMatch(read("app/(tabs)/alerts.tsx"),/Push delivery is not/)});
test("after the show: memories and Your year",()=>{assert.match(read("app/show/[id].tsx"),/ShowNotes/);assert.match(read("app/recap.tsx"),/Share your year/);assert.match(read("app/(tabs)/index.tsx"),/in live events/)});
test("new fans can create an account in the app with Terms acceptance",()=>{const a=read("app/auth.tsx");assert.match(a,/intent: "signup"/);assert.match(a,/affirmativeLegalAcceptance: true/);assert.match(a,/accessibilityRole="checkbox"/);assert.match(a,/postalCode/);assert.match(a,/noAccount/);});
test("rating prompt only after good moments, rate-limited",()=>{const r=read("lib/review.ts");assert.match(r,/requestReview/);assert.match(r,/GAP_MS/);assert.match(read("lib/got-tickets.ts"),/askForRatingAfterGoodMoment/);assert.match(read("lib/follows.ts"),/askForRatingAfterGoodMoment/);assert.doesNotMatch(read("app/_layout.tsx"),/requestReview|askForRating/)});
test("show screen invites the crew with the free app link",()=>{const s=read("app/show/[id].tsx");assert.match(s,/Who's going with you\?/);assert.match(s,/get\?src=invite/)});
test("official offers are kept apart from presales",()=>{assert.match(read("app/(tabs)/presales.tsx"),/Official offers/);assert.match(read("app/sale/[key].tsx"),/BEFORE_OFFER/);for(const p of["app/(tabs)/index.tsx","app/welcome.tsx","app/apple-music.tsx"])assert.match(read(p),/kind !== "offer"/)});

test("native ticket plan is rendered from the shared API with supported follow and share",()=>{
  const hub=read("app/presales/[performer].tsx"), plan=read("components/ticket-plan.tsx");
  assert.match(hub,/ticketPlanFor\(data\?\.ticketPlan, performer\)/);
  assert.match(hub,/<NativeTicketPlan plan=\{plan\}/);
  assert.match(hub,/otherPlanSales/);
  assert.match(plan,/Official artist registration information/);
  assert.match(plan,/<FollowButton name="Bon Jovi" ticketPlan/);
  assert.match(plan,/shareWithFriend\("sale"/);
  assert.match(plan,/outcome === "sent"/);
  assert.match(read("lib/share.ts"),/Share.sharedAction/);
  assert.match(plan,/isOfficialPlanUrl/);
});
test("ticket plan signup persists an intent and resumes the correct hub after all fan auth methods",()=>{
  const f=read("components/follow-button.tsx"), a=read("app/auth.tsx"), n=read("app/auth/native.tsx"), pending=read("lib/ticket-plan-return.ts");
  assert.match(f,/await follow\(name, kind, "bon-jovi-ticket-plan"\)/);
  assert.match(f,/await rememberTicketPlanReturn\(\)/);
  assert.match(a,/await finishAuth\(r.created\)/);
  assert.match(a,/await finishAuth\(Boolean\(read\("created"\)\)\)/);
  for(const x of [a,n]) { assert.match(x,/await takeTicketPlanReturn\(\)/); assert.match(x,/performer: "bon-jovi"/); }
  assert.match(pending,/SecureStore/);
  assert.match(read("lib/follows.ts"),/latest.filter\(\(f\) => !confirmed.has\(f.name_key\)\)/);
  assert.doesNotMatch(read("lib/follows.ts"),/writePending\(\[\]\)/);
  assert.match(read("lib/api.ts"),/context, platform: "ios"/);
});

test("the native presale tab provides the reviewed plan even without provider matches",()=>{const p=read("app/(tabs)/presales.tsx");assert.match(p,/getPerformer\("bon-jovi"\)/);assert.match(p,/Open ticket plan/);assert.match(p,/isBonJoviSale\(sale\)/)});

test("friend sharing is on Home and every share is counted",()=>{const sh=read("lib/share.ts");assert.match(sh,/\/api\/mobile\/share/);assert.match(sh,/Share\.sharedAction/);assert.doesNotMatch(sh,/JSON\.stringify\(\{[^}]*message/);const home=read("app/(tabs)/index.tsx");assert.match(home,/shareWithFriend\("home"/);assert.match(home,/Going with someone\?/);for(const p of["lib/remind.ts","lib/got-tickets.ts","app/sale/[key].tsx","app/show/[id].tsx","app/event/[id].tsx","app/recap.tsx"]){const f=read(p);assert.match(f,/shareWithFriend\(/);assert.doesNotMatch(f,/Share\.share\(/)}});

test("provisional sale windows are labeled everywhere and never shared as confirmed",()=>{
  const types=read("lib/types.ts"), remind=read("lib/remind.ts"), notice=read("components/source-notice.tsx");
  assert.match(types,/sourceNotice\?: SaleSourceNotice;\n\};\nexport type MySale/);
  assert.match(types,/ticketPlan\?: TicketPlan; sourceNotice\?: SaleSourceNotice/);
  assert.match(remind,/if \(sale\.sourceNotice\) return `\$\{sale\.sourceNotice\.shareText\}/);
  assert.match(notice,/Not confirmed by the club yet/);
  assert.match(notice,/openOfficialSource\(notice\.sourceUrl/);
  assert.match(read("app/sale/[key].tsx"),/<SourceNotice notice=\{sale\.sourceNotice\} onDark \/>/);
  assert.match(read("app/presales/[performer].tsx"),/<SourceNotice notice=\{data\.sourceNotice\} \/>/);
  assert.match(read("app/(tabs)/presales.tsx"),/Provisional — confirm with club and seller/);
  assert.equal((read("app/(tabs)/index.tsx").match(/sale\.sourceNotice \? `\$\{sale\.label\} · Provisional`/g)??[]).length,2);
});

test("provisional sales never show a firm countdown", async () => {
  const time = await import("../lib/time.ts").catch(() => null);
  const src = (await import("node:fs")).readFileSync(new URL("../lib/time.ts", import.meta.url), "utf8");
  assert.match(src, /export function saleCountdown/);
  for (const f of ["app/sale/[key].tsx", "app/(tabs)/presales.tsx", "app/presales/[performer].tsx"]) {
    const s = (await import("node:fs")).readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    assert.doesNotMatch(s, /countdown\(sale\.start/, `${f} must use saleCountdown for sale windows`);
  }
  if (time?.saleCountdown) {
    const now = Date.parse("2027-01-01T00:00:00Z");
    assert.match(time.saleCountdown({ start: "2027-01-08T15:00:00Z", sourceNotice: { status: "provisional" } }, now), /^Seller-listed · opens in/);
    assert.match(time.saleCountdown({ start: "2027-01-08T15:00:00Z" }, now), /^Opens in/);
  }
});

test("teams screen has search that finds a team by nickname or city", async () => {
  const { filterTeams } = await import("../lib/team-search.ts");
  const leagues = [{ title: "NBA", teams: [{ name: "New York Knicks", slug: "new-york-knicks" }, { name: "Boston Celtics", slug: "boston-celtics" }] }, { title: "NFL", teams: [{ name: "New York Jets", slug: "new-york-jets" }] }];
  assert.deepEqual(filterTeams(leagues, "knicks")[0].teams.map((t) => t.slug), ["new-york-knicks"]);
  assert.equal(filterTeams(leagues, "ny")[0].teams.length, 2);
  assert.equal(filterTeams(leagues, "ny jets")[0].teams[0].slug, "new-york-jets");
  assert.equal(filterTeams(leagues, "nfl")[0].teams.length, 1);
  assert.equal(filterTeams(leagues, "zzz").length, 0);
  assert.match(read("app/browse/[section].tsx"), /accessibilityLabel="Search teams"/);
});

test("official ticket handoff uses the system (seller app or default browser) with fallbacks", () => {
  const src = read("lib/official.ts");
  assert.match(src, /Linking\.openURL\(raw\)/, "hand the exact https URL to iOS so universal links and the default browser apply");
  assert.match(src, /openInCurva/, "keeps an in-Curva fallback");
  assert.match(src, /Copy or share link/, "copy/share fallback");
  assert.doesNotMatch(src, /ticketmaster:\/\/|tmapp:/i, "no undocumented app schemes");
  assert.match(read("lib/got-tickets.ts"), /whenBackInCurva/, "asks 'got tickets?' when the fan comes back");
  assert.match(read("components/handoff.tsx"), /Other ways to open/);
  for (const f of ["app/presales/[performer].tsx", "app/browse/[section].tsx", "components/source-notice.tsx", "components/ticket-plan.tsx"]) assert.doesNotMatch(read(f), /WebBrowser\.openBrowserAsync/, `${f} should open official sources via openOfficialSource`);
});

test("team colors: real accents for pro teams, readable, never logos", async () => {
  const t = await import("../lib/team-colors.ts");
  assert.ok(Object.keys(t.TEAM_COLORS).length >= 180);
  assert.equal(t.teamKey("CF Montréal"), "cf-montreal");
  assert.equal(t.teamKey("St. Louis Blues"), "st-louis-blues");
  assert.equal(t.teamColorsByName("New York Knicks")?.primary, "#006BB6");
  const none = Object.keys(t.TEAM_COLORS).filter((slug) => !t.teamAccent(slug));
  assert.ok(none.length <= 3, `black-and-white teams fall back to Curva colors: ${none}`);
  assert.equal(t.teamColorsByName("Noah Kahan"), undefined);
  assert.doesNotMatch(read("app/presales/[performer].tsx"), /<Image[^>]*logo/i);
});

test("signed-out fans can sign in right from Home", () => {
  const home = read("app/(tabs)/index.tsx");
  assert.match(home, /accessibilityLabel="Sign in or create a free account"/);
  assert.match(home, /ready && !session \? \(/);
});

test("signed-out fans never hit a dead end", () => {
  const auth = read("app/auth.tsx");
  assert.match(auth, /if \(router\.canGoBack\(\)\) router\.back\(\);/, "sign-in returns to the screen the fan came from");
  assert.match(read("app/recap.tsx"), /Sign in to see your year/, "recap has a signed-out state, not an endless spinner");
  assert.doesNotMatch(read("app/show/[id].tsx"), /onPress=\{\(\) => session && /, "no silent no-op buttons when signed out");
});

test("Ticket Alert creation: own screen with Back/Cancel, exact date, no stale params, no writes until Create", async () => {
  const screen = read("app/alert/new.tsx");
  assert.match(read("app/_layout.tsx"), /name="alert\/new" options=\{\{ title: "Ticket Alert", headerBackTitle: "Back" \}\}/);
  assert.match(screen, /accessibilityLabel="Cancel and go back"/);
  assert.match(screen, /label="Cancel" variant="secondary"/);
  assert.match(screen, /Change date/);
  assert.match(screen, /eventId: chosen\.id/, "submits the date the fan sees");
  assert.match(screen, /Curva never guesses/);
  assert.match(screen, /Sign in to create this alert/);
  for (const f of ["app/event/[id].tsx", "components/sold-out.tsx"]) assert.doesNotMatch(read(f), /tabs\)\/alerts/, `${f} opens the alert screen, not the Alerts tab`);
  assert.match(read("app/sale/[key].tsx"), /<SoldOutHelp dates=\{sale\.dates\.map\(/, "multi-date sales pass every date so the fan chooses");
  assert.doesNotMatch(read("app/(tabs)/alerts.tsx"), /useLocalSearchParams|params\.eventId/, "Alerts tab never reuses an old event");
  const { parseAlertDates, alertDateLabel } = await import("../lib/alert-dates.ts");
  assert.equal(parseAlertDates('[{"id":"a","name":"X","date":"2027-06-18"},{"id":""},{}]').length, 1);
  assert.equal(parseAlertDates("not json").length, 0);
  assert.match(alertDateLabel({ date: "2027-06-18" }), /Jun 18, 2027/);
});

test("event screen shows getting there and venue essentials without marking going", () => {
  const e = read("app/event/[id].tsx");
  assert.match(e, /<VenueEssentials eventId=\{event\.id\}/);
  const v = read("components/venue-essentials.tsx");
  assert.match(v, /getCompanion\(eventId\)/);
  assert.match(v, /filter\(\(\[, , text\]\) => Boolean\(text\)\)/, "sections without a source are left out");
  assert.match(v, /doesn&apos;t include the venue&apos;s bag, parking or accessibility policies/, "says so when the listing has nothing");
});

test("Artists tile and screen: search any artist, newest search wins, honest list label", () => {
  assert.match(read("components/browse-tiles.tsx"), /section: "artists", label: "Artists"/);
  const b = read("app/browse/[section].tsx");
  assert.match(b, /function Artists\(\)/);
  assert.match(b, /accessibilityLabel="Search artists"/);
  assert.match(b, /id === latest\.current/);
  assert.match(b, /isn't a popularity ranking/);
  assert.match(b, /kind: "artist" \} \}\)/, "opens the existing artist hub");
});

test("no dead ends: unavailable event, failed hub load, failed sale load and missing show all offer a way forward", () => {
  assert.match(read("app/event/[id].tsx"), /label="Go back"/);
  const hub = read("app/presales/[performer].tsx");
  assert.match(hub, /onRetry=\{\(\) => setAttempt/);
  assert.doesNotMatch(hub, /setError\("none"\)/, "a network failure is not shown as 'no dates'");
  assert.match(read("app/sale/[key].tsx"), /error === "network"/);
  assert.match(read("app/show/[id].tsx"), />Go back</);
});

test("Discover ignores stale search responses", () => {
  const d = read("app/(tabs)/discover.tsx");
  assert.match(d, /const id = next \? latest\.current : \+\+latest\.current;/);
  assert.match(d, /if \(!current\(\)\) return;/);
  assert.match(d, /current\(\) && setArtist/);
});

test("event screen shows where to sit for the event type, with the official seating chart", () => {
  const v = read("components/venue-essentials.tsx");
  assert.match(v, /info\?\.seatGuide/);
  assert.match(v, /Open the official seating chart/);
  assert.match(v, /\{seats\.note\}/, "labeled as general guidance");
});

test("my alerts are easy to find: listed first on the Alerts tab, refreshed on focus, bell on Home", () => {
  const a = read("app/(tabs)/alerts.tsx");
  assert.match(a, /<Title>My alerts<\/Title>/);
  assert.ok(a.indexOf("<Title>My alerts</Title>") < a.indexOf("<SignupList />"), "existing alerts come before sign-ups and the create form");
  assert.match(a, /useFocusEffect/);
  assert.doesNotMatch(a, /Monitoring status follows server state/);
  assert.match(read("app/(tabs)/index.tsx"), /accessibilityLabel="My alerts"/);
});

test("the bottom menu stays visible on screens opened from a tab", async () => {
  const root = read("app/_layout.tsx");
  assert.match(root, /screenLayout=\{\(\{ children, route \}\) =>/);
  assert.match(root, /MENU_ON\.has\(route\.name\)/);
  const { TABS, MENU_ON } = await import("../lib/tabs.ts");
  assert.deepEqual(TABS.map((t) => t.title), ["Home", "Presales", "Discover", "Ask", "Alerts", "Account"]);
  for (const r of ["event/[id]", "sale/[key]", "presales/[performer]", "browse/[section]", "alert/new"]) assert.ok(MENU_ON.has(r), r);
  for (const r of ["auth", "welcome", "support"]) assert.ok(!MENU_ON.has(r), `${r} stays full screen`);
  assert.match(read("app/(tabs)/_layout.tsx"), /TABS\.map/, "tab bar and bottom menu share one definition");
});
