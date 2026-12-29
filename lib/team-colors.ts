// Mirrors joincurva.com src/discover/team-colors.ts. Keep the two in sync.
// Team colors: [primary, secondary]. Accents only inside Curva's navy layout, with a text monogram. Never logos; Curva isn't affiliated with any team.
export const TEAM_COLORS: Readonly<Record<string, readonly [string, string]>> = {
  // NFL
  "arizona-cardinals": ["#97233F", "#FFB612"], "atlanta-falcons": ["#A71930", "#000000"], "baltimore-ravens": ["#241773", "#9E7C0C"],
  "buffalo-bills": ["#00338D", "#C60C30"], "carolina-panthers": ["#0085CA", "#101820"], "chicago-bears": ["#0B162A", "#C83803"],
  "cincinnati-bengals": ["#FB4F14", "#000000"], "cleveland-browns": ["#311D00", "#FF3C00"], "dallas-cowboys": ["#003594", "#869397"],
  "denver-broncos": ["#FB4F14", "#002244"], "detroit-lions": ["#0076B6", "#B0B7BC"], "green-bay-packers": ["#203731", "#FFB612"],
  "houston-texans": ["#03202F", "#A71930"], "indianapolis-colts": ["#002C5F", "#A2AAAD"], "jacksonville-jaguars": ["#006778", "#D7A22A"],
  "kansas-city-chiefs": ["#E31837", "#FFB81C"], "las-vegas-raiders": ["#000000", "#A5ACAF"], "los-angeles-chargers": ["#0080C6", "#FFC20E"],
  "los-angeles-rams": ["#003594", "#FFA300"], "miami-dolphins": ["#008E97", "#FC4C02"], "minnesota-vikings": ["#4F2683", "#FFC62F"],
  "new-england-patriots": ["#002244", "#C60C30"], "new-orleans-saints": ["#101820", "#D3BC8D"], "new-york-giants": ["#0B2265", "#A71930"],
  "new-york-jets": ["#125740", "#FFFFFF"], "philadelphia-eagles": ["#004C54", "#A5ACAF"], "pittsburgh-steelers": ["#101820", "#FFB612"],
  "san-francisco-49ers": ["#AA0000", "#B3995D"], "seattle-seahawks": ["#002244", "#69BE28"], "tampa-bay-buccaneers": ["#D50A0A", "#34302B"],
  "tennessee-titans": ["#0C2340", "#4B92DB"], "washington-commanders": ["#5A1414", "#FFB612"],
  // NBA
  "atlanta-hawks": ["#E03A3E", "#C1D32F"], "boston-celtics": ["#007A33", "#BA9653"], "brooklyn-nets": ["#000000", "#FFFFFF"],
  "charlotte-hornets": ["#1D1160", "#00788C"], "chicago-bulls": ["#CE1141", "#000000"], "cleveland-cavaliers": ["#860038", "#FDBB30"],
  "dallas-mavericks": ["#00538C", "#B8C4CA"], "denver-nuggets": ["#0E2240", "#FEC524"], "detroit-pistons": ["#C8102E", "#1D42BA"],
  "golden-state-warriors": ["#1D428A", "#FFC72C"], "houston-rockets": ["#CE1141", "#000000"], "indiana-pacers": ["#002D62", "#FDBB30"],
  "la-clippers": ["#C8102E", "#1D428A"], "los-angeles-lakers": ["#552583", "#FDB927"], "memphis-grizzlies": ["#5D76A9", "#12173F"],
  "miami-heat": ["#98002E", "#F9A01B"], "milwaukee-bucks": ["#00471B", "#EEE1C6"], "minnesota-timberwolves": ["#0C2340", "#78BE20"],
  "new-orleans-pelicans": ["#0C2340", "#C8102E"], "new-york-knicks": ["#006BB6", "#F58426"], "oklahoma-city-thunder": ["#007AC1", "#EF3B24"],
  "orlando-magic": ["#0077C0", "#C4CED4"], "philadelphia-76ers": ["#006BB6", "#ED174C"], "phoenix-suns": ["#1D1160", "#E56020"],
  "portland-trail-blazers": ["#E03A3E", "#000000"], "sacramento-kings": ["#5A2D81", "#63727A"], "san-antonio-spurs": ["#000000", "#C4CED4"],
  "toronto-raptors": ["#CE1141", "#000000"], "utah-jazz": ["#002B5C", "#F9A01B"], "washington-wizards": ["#002B5C", "#E31837"],
  // NHL
  "anaheim-ducks": ["#F47A38", "#B9975B"], "boston-bruins": ["#000000", "#FFB81C"], "buffalo-sabres": ["#003087", "#FFB81C"],
  "calgary-flames": ["#C8102E", "#F1BE48"], "carolina-hurricanes": ["#CE1126", "#000000"], "chicago-blackhawks": ["#CF0A2C", "#000000"],
  "colorado-avalanche": ["#6F263D", "#236192"], "columbus-blue-jackets": ["#002654", "#CE1126"], "dallas-stars": ["#006847", "#8F8F8C"],
  "detroit-red-wings": ["#CE1126", "#FFFFFF"], "edmonton-oilers": ["#041E42", "#FF4C00"], "florida-panthers": ["#041E42", "#C8102E"],
  "los-angeles-kings": ["#111111", "#A2AAAD"], "minnesota-wild": ["#154734", "#A6192E"], "montreal-canadiens": ["#AF1E2D", "#192168"],
  "nashville-predators": ["#FFB81C", "#041E42"], "new-jersey-devils": ["#CE1126", "#000000"], "new-york-islanders": ["#00539B", "#F47D30"],
  "new-york-rangers": ["#0038A8", "#CE1126"], "ottawa-senators": ["#C52032", "#C2912C"], "philadelphia-flyers": ["#F74902", "#000000"],
  "pittsburgh-penguins": ["#000000", "#FCB514"], "san-jose-sharks": ["#006D75", "#EA7200"], "seattle-kraken": ["#001628", "#99D9D9"],
  "st-louis-blues": ["#002F87", "#FCB514"], "tampa-bay-lightning": ["#002868", "#FFFFFF"], "toronto-maple-leafs": ["#00205B", "#FFFFFF"],
  "utah-mammoth": ["#010101", "#71AFE5"], "vancouver-canucks": ["#00205B", "#00843D"], "vegas-golden-knights": ["#B4975A", "#333F42"],
  "washington-capitals": ["#041E42", "#C8102E"], "winnipeg-jets": ["#041E42", "#004C97"],
  // MLB
  "arizona-diamondbacks": ["#A71930", "#E3D4AD"], "atlanta-braves": ["#13274F", "#CE1141"], "baltimore-orioles": ["#DF4601", "#000000"],
  "boston-red-sox": ["#BD3039", "#0C2340"], "chicago-cubs": ["#0E3386", "#CC3433"], "chicago-white-sox": ["#27251F", "#C4CED4"],
  "cincinnati-reds": ["#C6011F", "#000000"], "cleveland-guardians": ["#00385D", "#E50022"], "colorado-rockies": ["#33006F", "#C4CED4"],
  "detroit-tigers": ["#0C2340", "#FA4616"], "houston-astros": ["#002D62", "#EB6E1F"], "kansas-city-royals": ["#004687", "#BD9B60"],
  "los-angeles-angels": ["#BA0021", "#003263"], "los-angeles-dodgers": ["#005A9C", "#EF3E42"], "miami-marlins": ["#00A3E0", "#EF3340"],
  "milwaukee-brewers": ["#12284B", "#FFC52F"], "minnesota-twins": ["#002B5C", "#D31145"], "new-york-mets": ["#002D72", "#FF5910"],
  "new-york-yankees": ["#0C2340", "#C4CED3"], "athletics": ["#003831", "#EFB21E"], "philadelphia-phillies": ["#E81828", "#002D72"],
  "pittsburgh-pirates": ["#27251F", "#FDB827"], "san-diego-padres": ["#2F241D", "#FFC425"], "san-francisco-giants": ["#FD5A1E", "#27251F"],
  "seattle-mariners": ["#0C2C56", "#005C5C"], "st-louis-cardinals": ["#C41E3A", "#0C2340"], "tampa-bay-rays": ["#092C5C", "#8FBCE6"],
  "texas-rangers": ["#003278", "#C0111F"], "toronto-blue-jays": ["#134A8E", "#1D2D5C"], "washington-nationals": ["#AB0003", "#14225A"],
  // MLS
  "atlanta-united": ["#80000A", "#A19060"], "austin-fc": ["#00B140", "#000000"], "charlotte-fc": ["#1A85C8", "#000000"],
  "chicago-fire-fc": ["#9A1B2F", "#7CCDEF"], "fc-cincinnati": ["#F05323", "#263B80"], "colorado-rapids": ["#960A2C", "#9CC2EA"],
  "columbus-crew": ["#FEDD00", "#000000"], "dc-united": ["#000000", "#EF3E42"], "fc-dallas": ["#E81F3E", "#2A4076"],
  "houston-dynamo-fc": ["#FF6B00", "#101820"], "sporting-kansas-city": ["#93B1D7", "#002F65"], "la-galaxy": ["#00245D", "#FFD200"],
  "lafc": ["#000000", "#C39E6D"], "inter-miami-cf": ["#F7B5CD", "#231F20"], "minnesota-united-fc": ["#8CD2F4", "#231F20"],
  "cf-montreal": ["#000000", "#0033A1"], "nashville-sc": ["#ECE83A", "#1F1646"], "new-england-revolution": ["#0A2240", "#CE0E2D"],
  "new-york-city-fc": ["#6CACE4", "#041E42"], "new-york-red-bulls": ["#ED1E36", "#23326A"], "orlando-city-sc": ["#633492", "#FDE192"],
  "philadelphia-union": ["#071B2C", "#B19B69"], "portland-timbers": ["#004812", "#EBE72B"], "real-salt-lake": ["#B30838", "#013A81"],
  "san-diego-fc": ["#000000", "#697A7C"], "san-jose-earthquakes": ["#0067B1", "#000000"], "seattle-sounders-fc": ["#5D9741", "#005595"],
  "st-louis-city-sc": ["#DD004A", "#0A1E2C"], "toronto-fc": ["#B81137", "#455560"], "vancouver-whitecaps-fc": ["#00245E", "#9DC2EA"],
  // WNBA
  "atlanta-dream": ["#E31837", "#5091CD"], "chicago-sky": ["#418FDE", "#FFCD00"], "connecticut-sun": ["#0A2240", "#F05023"],
  "dallas-wings": ["#002B5C", "#C4D600"], "golden-state-valkyries": ["#5C2D91", "#000000"], "indiana-fever": ["#002D62", "#E03A3E"],
  "las-vegas-aces": ["#000000", "#A7A8AA"], "los-angeles-sparks": ["#552583", "#FDB927"], "minnesota-lynx": ["#0C2340", "#236192"],
  "new-york-liberty": ["#6ECEB2", "#000000"], "phoenix-mercury": ["#201747", "#E56020"], "seattle-storm": ["#2C5234", "#FBE122"],
  "washington-mystics": ["#002B5C", "#E03A3E"],
  // NWSL
  "angel-city-fc": ["#000000", "#F4B8B1"], "bay-fc": ["#061E30", "#E64E3E"], "chicago-stars-fc": ["#41B6E6", "#C8102E"],
  "gotham-fc": ["#000000", "#9ADBE8"], "houston-dash": ["#FF6B00", "#8ABBEA"], "kansas-city-current": ["#62CBC9", "#CF3339"],
  "north-carolina-courage": ["#01426A", "#AB0033"], "orlando-pride": ["#633492", "#87CEFA"], "portland-thorns-fc": ["#9E1B32", "#000000"],
  "racing-louisville-fc": ["#C5B4E3", "#14002F"], "san-diego-wave-fc": ["#21CCE0", "#032D4A"], "seattle-reign-fc": ["#1D2248", "#C3B37F"],
  "utah-royals": ["#FDB71A", "#002B5C"], "washington-spirit": ["#000000", "#E31C79"],
};

const hex = (value: string) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);
const channel = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export function luminance(value: string) {
  const [r, g, b] = hex(value).map(channel) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const saturation = (value: string) => {
  const [r, g, b] = hex(value) as [number, number, number];
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
};

/**
 * The team's most usable accent on Curva navy: the more colorful of its two colors that stands out on navy.
 * Undefined when a team isn't listed or neither color works.
 */
export function teamAccent(slug: string): string | undefined {
  const pair = TEAM_COLORS[slug];
  if (!pair) return undefined;
  // Must stand out on Curva navy (#0B1633): luminance ≥ 0.057 (about 1.8:1), and not near-white.
  const visible = pair.filter((c) => luminance(c) >= 0.057 && luminance(c) < 0.85);
  const colorful = visible.filter((c) => saturation(c) > 0.25);
  const pick = (colorful.length ? colorful : visible).sort((a, b) => saturation(b) - saturation(a))[0];
  if (pick) return pick;
  // Dark-only palettes (navy and white, black and blue): lighten the more colorful dark color until it shows on navy.
  const dark = pair.filter((c) => luminance(c) < 0.057 && saturation(c) > 0.25).sort((a, b) => saturation(b) - saturation(a))[0];
  return dark ? lighten(dark) : undefined;
}

function lighten(value: string) {
  let [r, g, b] = hex(value) as [number, number, number];
  for (let i = 0; i < 20; i++) {
    const next = `#${[r, g, b].map((c) => Math.round(c * 255).toString(16).padStart(2, "0")).join("")}`;
    if (luminance(next) >= 0.08) return next.toUpperCase();
    [r, g, b] = [r + (1 - r) * 0.12, g + (1 - g) * 0.12, b + (1 - b) * 0.12];
  }
  return undefined;
}

/** The team's colors if listed: accent for the hero glow, and both raw colors for small details. */
export function teamColors(slug: string) {
  const pair = TEAM_COLORS[slug];
  const accent = teamAccent(slug);
  return pair && accent ? { primary: pair[0], secondary: pair[1], accent } : undefined;
}

/** Same slug the website uses: "CF Montréal" → "cf-montreal", "St. Louis Blues" → "st-louis-blues". */
export const teamKey = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[.'’]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Team colors looked up by display name. */
export const teamColorsByName = (name: string) => teamColors(teamKey(name));
