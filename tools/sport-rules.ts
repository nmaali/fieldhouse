// The phase 2 gate's sport-rule check (ADR 0004), shared by the themes fork
// and the packs: components render from the adapter and contain no sport
// ids, sport branching or (outside sport-named components) sport words.
// Comments are ignored.
const SPORT_IDS = /['"`](mlb|nba|football|soccer|hockey|tennis)['"`]/i;
const SPORT_BRANCH =
  /\.sport\b|adapter\.id\b|\bsport\s*===|===\s*['"`]\w+['"`]\s*\?\s*mlb|instanceof/;
const SPORT_WORDS =
  /\b(baseball|basketball|innings?|quarters?|overtime|pitch(?:er|ing)?|batter|strikes?|balls|outs|runners?|bases|fouls?|possession|bonus|rebounds?|assists?|touchdowns?|yards?|power plays?|shootouts?|penalt(?:y|ies)|goalies?|deuce|tiebreaks?|serv(?:e|er|ing)|(?:red|yellow) cards?)\b/i;

const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

export interface SportRuleOptions {
  /**
   * A sport-named component (in a pack's sport folder: `mlb/`, `nba/`,
   * `football/`, `soccer/`, `hockey/` or `tennis/`) may use its
   * sport's words, but never sport ids or branching.
   */
  readonly sportNamed?: boolean;
}

/** The sport rules a component's source breaks, if any (ADR 0004). */
export function sportRules(
  source: string,
  options: SportRuleOptions = {},
): string[] {
  const code = stripComments(source);
  const found: string[] = [];
  if (SPORT_IDS.test(code)) found.push("sport id");
  if (SPORT_BRANCH.test(code)) found.push("sport branching");
  const word = options.sportNamed ? null : code.match(SPORT_WORDS);
  if (word) found.push(`sport word "${word[0]}"`);
  return found;
}
