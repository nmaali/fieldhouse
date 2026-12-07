export interface LeagueTeam {
  /** Stable lowercase id, e.g. "hbg". */
  readonly id: string;
  /** Three-letter display code, e.g. "HBG". */
  readonly code: string;
  readonly city: string;
  readonly name: string;
  readonly colors: { readonly primary: string; readonly secondary?: string };
}

const team = (
  code: string,
  city: string,
  name: string,
  primary: string,
  secondary?: string,
): LeagueTeam => ({
  id: code.toLowerCase(),
  code,
  city,
  name,
  colors: secondary === undefined ? { primary } : { primary, secondary },
});

/**
 * The fictional league: 30 invented teams with deliberately hard brand
 * colors. Used as fixtures, demos and the team-theming test suite.
 * Never add real league, team or player names, logos or colors (ADR 0008).
 */
export const league: readonly LeagueTeam[] = [
  // Near-black and very dark brands
  team("IRF", "Ironridge", "Forge", "#141414", "#e8590c"),
  team("MJC", "Midnight Junction", "Conductors", "#0d0d0d", "#00e5ff"),
  team("SFM", "Starfall", "Meteors", "#1a1a2e", "#e94560"),
  // Near-white and very light brands
  team("SMH", "Saltmarsh", "Herons", "#f3f1e8", "#4a5a6a"),
  team("FLG", "Frostline", "Glaciers", "#9ed8f0", "#5c6670"),
  team("DSN", "Dune Sea", "Nomads", "#d2b48c", "#5d4037"),
  // Yellows and golds
  team("SHC", "Sunhollow", "Canaries", "#ffd400"),
  team("CBP", "Copper Basin", "Prospectors", "#c99700", "#4e2a1e"),
  team("MGB", "Marigold", "Beekeepers", "#ffb000", "#111111"),
  team("LFL", "Lantern Falls", "Lamplighters", "#d4e157", "#263238"),
  // Red and green
  team("RWF", "Redwater", "Foxes", "#c8102e", "#00843d"),
  team("GVH", "Greenvale", "Hollies", "#00a651", "#d22630"),
  // Single-color teams
  team("DFN", "Duskfield", "Nightjars", "#5f259f"),
  // Close or same-hue pairs (clash cases)
  team("EMS", "Emberton", "Salamanders", "#b22222", "#ff8c00"),
  team("GHS", "Glenhaven", "Stags", "#2e7d32", "#81c784"),
  team("SRC", "Summit Ridge", "Climbers", "#7a7a7a", "#e0e0e0"),
  // The rest of the league
  team("HBG", "Harborview", "Gulls", "#00a3ad", "#1b2a4a"),
  team("NGO", "Northgate", "Owls", "#0b2265", "#6cace4"),
  team("PCS", "Pinecrest", "Sawyers", "#1f4d2b", "#c9a66b"),
  team("EBS", "Eastbay", "Swells", "#1d4ed8", "#f5f5f5"),
  team("CHS", "Cinder Hill", "Smelters", "#ff6f00", "#2b2b2b"),
  team("RWB", "Rosewood", "Briars", "#ff5fa2", "#6d1a36"),
  team("BSQ", "Bluestone", "Quarrymen", "#2f6f8f", "#d9d4c7"),
  team("KPS", "Kestrel Point", "Skippers", "#0e7c66", "#f2c14e"),
  team("AFE", "Ashford", "Engineers", "#8a1538", "#c4b28f"),
  team("WMS", "Westmoor", "Shepherds", "#003b5c", "#b5121b"),
  team("RBM", "Riverbend", "Muskrats", "#6b4226", "#e9c46a"),
  team("CPD", "Coralport", "Divers", "#ff7f50", "#00577a"),
  team("VHI", "Violet Hills", "Irises", "#8e44ad", "#f1c40f"),
  team("TWF", "Tidewater", "Ferrymen", "#1565c0", "#ffca28"),
];
