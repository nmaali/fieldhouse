import type {
  BoxScoreLines,
  Game,
  Play,
  Player,
  TeamResult,
} from "@fieldhouse/core";
import { tennisMatches, tennisPlayers } from "./more-games.js";
import { plays } from "./plays.js";

// Invented tennis data for the fixture matches (ADR 0008, ADR 0013): a
// `Player` for each invented entrant, match stats, plays and form. Each
// entrant is a `Team` of kind "individual" whose one member is the player
// below, so player-based components (PlayerCard, BoxScore) name them.

/**
 * Each invented entrant as a player, on their own side: the player's
 * `teamId` is the entrant's id. Tennis has no positions or numbers.
 * Fixtures and demos only (ADR 0008).
 */
export const tennisPlayerRecords: readonly Player[] = tennisPlayers.map(
  (entrant) => ({
    id: entrant.members?.[0] ?? `${entrant.id}-player`,
    teamId: entrant.id,
    name: `${entrant.city} ${entrant.name}`,
    position: "",
  }),
);

type Side = "away" | "home";

/**
 * ACE, DF, 1ST%, 1STW%, 2NDW%, BPS, BPW, RPW%, W, UE, TPW: one side's match
 * stats. Percentages are 0–1 ratios.
 */
type Line = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

function line(game: Game, side: Side, values: Line) {
  const [ace, df, first, firstWon, secondWon, saved, won, ret, w, ue, tpw] =
    values;
  return [
    {
      playerId: game[side].members?.[0] ?? `${game[side].id}-player`,
      stats: {
        "serve.ace": ace,
        "serve.df": df,
        "serve.1st_pct": first,
        "serve.1st_won": firstWon,
        "serve.2nd_won": secondWon,
        "serve.bp_saved": saved,
        "return.bp_won": won,
        "return.ret_won": ret,
        "points.w": w,
        "points.ue": ue,
        "points.tpw": tpw,
      },
    },
  ];
}

const live = tennisMatches.live;
const final = tennisMatches.final;

/**
 * Match stats for the tennis `live` and `final` fixture matches, one line
 * per player. Break points won match the other side's break points lost.
 * Fixtures and demos only (ADR 0008).
 */
export const tennisBoxScores: Readonly<
  Record<"live" | "final", BoxScoreLines>
> = {
  // Away took the 1st set 6–4 with one break; 3–2 in the 2nd.
  live: {
    away: line(live, "away", [4, 2, 0.62, 0.74, 0.55, 2, 1, 0.38, 18, 11, 52]),
    home: line(live, "home", [3, 3, 0.58, 0.68, 0.47, 3, 0, 0.32, 14, 16, 45]),
  },
  // Home won 3–6, 7–6, 6–4.
  final: {
    away: line(final, "away", [7, 5, 0.59, 0.71, 0.49, 5, 2, 0.3, 27, 26, 96]),
    home: line(
      final,
      "home",
      [9, 4, 0.64, 0.76, 0.52, 4, 3, 0.36, 31, 22, 101],
    ),
  },
};

const surname = (game: Game, side: Side) => game[side].name;

/**
 * Plays for the tennis `live` and `final` fixture matches, oldest first:
 * breaks of serve, set points and sets won. A set won carries the sets
 * score after it. Fixtures and demos only (ADR 0008).
 */
export const tennisPlays: Readonly<Record<"live" | "final", readonly Play[]>> =
  {
    live: plays(live, [
      [
        "Set 1, 4–4",
        "away",
        `${surname(live, "away")} breaks to lead 5–4`,
        undefined,
        true,
      ],
      [
        "Set 1, 5–4",
        "away",
        `${surname(live, "away")} holds to win the 1st set 6–4`,
        [1, 0],
        true,
      ],
      ["Set 2, 1–1", "home", `${surname(live, "home")} saves two break points`],
      [
        "Set 2, 3–2",
        "away",
        `Break point ${surname(live, "away")} on ${surname(live, "home")}'s serve`,
        undefined,
        true,
      ],
    ]),
    final: plays(final, [
      ["Set 1, 3–2", "away", `${surname(final, "away")} breaks to lead 4–2`],
      [
        "Set 1, 5–3",
        "away",
        `${surname(final, "away")} holds to win the 1st set 6–3`,
        [1, 0],
      ],
      [
        "Set 2, 6–6",
        "home",
        `${surname(final, "home")} wins the tiebreak 7–5 to take the 2nd set 7–6`,
        [1, 1],
        true,
      ],
      ["Set 3, 4–4", "home", `${surname(final, "home")} breaks to lead 5–4`],
      [
        "Set 3, 5–4",
        "home",
        `${surname(final, "home")} holds to win the 3rd set 6–4 and the match`,
        [1, 2],
        true,
      ],
    ]),
  };

/** Each entrant's last five results, oldest first: W or L. */
const FORMS: Readonly<Record<string, string>> = {
  "tennis-tal": "WLWWW",
  "tennis-vet": "LWWLL",
  "tennis-que": "WWLWL",
  "tennis-ard": "LLWLW",
};

/**
 * The last five results of each invented tennis player, by entrant id,
 * oldest first, against the other invented players. Matches have no home
 * side, so results have no venue; scores are sets. Fixtures and demos only
 * (ADR 0008).
 */
export const tennisForm: Readonly<Record<string, readonly TeamResult[]>> =
  Object.fromEntries(
    tennisPlayers.map((entrant) => {
      const rivals = tennisPlayers.filter((p) => p.id !== entrant.id);
      const list = [...(FORMS[entrant.id] ?? "")].map(
        (letter, i): TeamResult => {
          const won = letter === "W";
          const lost = i % 2; // Alternate straight sets and three sets.
          return {
            gameId: `${entrant.id}-recent-${i + 1}`,
            outcome: won ? "win" : "loss",
            opponentId: rivals[i % rivals.length]?.id ?? entrant.id,
            score: won ? { for: 2, against: lost } : { for: lost, against: 2 },
            date: `Day ${i + 1}`,
          };
        },
      );
      return [entrant.id, list];
    }),
  );
