import type { Player } from "@fieldhouse/core";
import { league } from "./teams.js";

// Invented names only (ADR 0008). Players are built from these pools in a
// fixed, seeded order, so rosters are stable between runs.
const FIRST = [
  "Alden",
  "Bram",
  "Cass",
  "Dorian",
  "Emrys",
  "Finch",
  "Gideon",
  "Hollis",
  "Ives",
  "Jory",
  "Kellan",
  "Linus",
  "Merritt",
  "Nico",
  "Orrin",
  "Pascal",
  "Quill",
  "Rowan",
  "Silas",
  "Tobin",
  "Ulric",
  "Vaughn",
  "Wren",
  "Xavi",
  "Yarrow",
  "Zeke",
  "Arlo",
  "Bennett",
  "Corwin",
  "Dashiell",
  "Ellis",
  "Fenn",
  "Grady",
  "Hale",
  "Idris",
  "Jasper",
  "Keir",
  "Lachlan",
  "Milo",
  "Niall",
  "Oakley",
  "Perrin",
  "Rafe",
  "Soren",
  "Thane",
  "Callum",
  "Tiago",
  "Malik",
  "Desmond",
  "Rory",
];

const LAST = [
  "Ashgrove",
  "Blackwood",
  "Calloway",
  "Dunmore",
  "Ellery",
  "Fairbrook",
  "Galloway",
  "Hartwell",
  "Ingram",
  "Jessup",
  "Kittredge",
  "Larkspur",
  "Merriweather",
  "Northcott",
  "Oakhurst",
  "Pemberton",
  "Quartermain",
  "Ravensworth",
  "Stonebridge",
  "Thistlewood",
  "Underhill",
  "Vantongeren",
  "Wexford",
  "Yardley",
  "Abernethy",
  "Birchall",
  "Copperfield",
  "Drummond",
  "Everhart",
  "Fennimore",
  "Glasswell",
  "Holloway",
  "Ironside",
  "Juniper",
  "Kestrel",
  "Lockhart",
  "Marchetti",
  "Nightingale",
  "Okonkwo",
  "Penhallow",
  "Quimby",
  "Redgrave",
  "Saltonstall",
  "Treadwell",
  "Umber",
  "Valdivieso",
  "Whitlock",
  "Yellowley",
  "Zabriskie",
  "Achterberg",
  "Brightwater",
  "Castellane",
  "Delacroix",
  "Esterhazy",
  "Featherstone",
  "Grimaldi",
  "Halvorsen",
  "Iwasaki",
  "Jaramillo",
  "Kowalczyk",
];

/** mulberry32: a small seeded PRNG, so rosters never change between runs. */
function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Invented players for every league team, one per position, seeded. */
export function buildRoster(
  sport: string,
  seed: number,
  positions: readonly string[],
  numbers: readonly string[],
): readonly Player[] {
  const next = random(seed);
  const pick = <T>(items: readonly T[]): T => {
    const item = items[Math.floor(next() * items.length)];
    if (item === undefined) throw new Error("empty pool");
    return item;
  };
  const used = new Set<string>();
  const name = () => {
    for (;;) {
      const candidate = `${pick(FIRST)} ${pick(LAST)}`;
      if (!used.has(candidate)) {
        used.add(candidate);
        return candidate;
      }
    }
  };

  return league.flatMap((team) => {
    const taken = new Set<string>();
    return positions.map((position, i) => {
      let number = pick(numbers);
      while (taken.has(number)) number = pick(numbers);
      taken.add(number);
      return {
        id: `${team.id}-${sport}-${String(i + 1).padStart(2, "0")}`,
        teamId: team.id,
        name: name(),
        number,
        position,
      };
    });
  });
}

/** Jersey numbers from `from` to `to`, as strings. */
export const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => String(from + i));

/**
 * Invented baseball players: 13 per team, a starter at every position plus
 * four pitchers. Fixtures and demos only; components never import them,
 * apps pass players in (ADR 0008).
 */
export const mlbPlayers: readonly Player[] = buildRoster(
  "mlb",
  1901,
  ["C", "1B", "2B", "3B", "SS", "LF", "CF", "RF", "DH", "P", "P", "P", "P"],
  range(1, 99),
);

/** Invented basketball players: 10 per team. */
export const nbaPlayers: readonly Player[] = buildRoster(
  "nba",
  1946,
  ["PG", "SG", "SF", "PF", "C", "G", "F", "G", "F", "C"],
  ["00", ...range(0, 55)],
);
