// Team search for the Teams screen: match what fans type ("knicks", "ny jets", "la", "nwsl").
const ABBREVIATIONS: Record<string, string> = { ny: "new york", nyc: "new york", la: "los angeles", sf: "san francisco", kc: "kansas city", tb: "tampa bay", dc: "washington", philly: "philadelphia", vegas: "las vegas" };

export const normalizeTeamText = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[.'’]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

/** Teams whose name or league starts a word with every typed word. Empty query: nothing filtered. */
export function filterTeams<T extends { name: string }>(leagues: readonly { title: string; teams: readonly T[] }[], query: string): { title: string; teams: T[] }[] {
  const words = normalizeTeamText(query).split(" ").filter(Boolean).flatMap((w) => (ABBREVIATIONS[w] ?? w).split(" "));
  if (!words.length) return leagues.map((l) => ({ title: l.title, teams: [...l.teams] }));
  const hits: T[] = [];
  const seen = new Set<string>();
  for (const league of leagues) for (const team of league.teams) {
    const hay = ` ${normalizeTeamText(`${team.name} ${league.title}`)}`;
    if (words.every((w) => hay.includes(` ${w}`)) && !seen.has(team.name)) { seen.add(team.name); hits.push(team); }
  }
  hits.sort((a, b) => a.name.localeCompare(b.name));
  return hits.length ? [{ title: `${hits.length} ${hits.length === 1 ? "team" : "teams"}`, teams: hits }] : [];
}
