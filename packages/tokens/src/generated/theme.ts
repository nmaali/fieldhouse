// Generated from src/tokens.json by `pnpm generate`. Do not edit.

export const theme = {
  "color": {
    "red": {
      "9": "#e5484d"
    },
    "status": {
      "live": "#e5484d"
    }
  },
  "space": {
    "1": 4,
    "2": 8,
    "3": 12,
    "4": 16
  },
  "radius": {
    "card": 8
  },
  "font": {
    "weight": {
      "regular": 400,
      "bold": 700
    },
    "family": {
      "body": [
        "system-ui",
        "sans-serif"
      ]
    }
  },
  "motion": {
    "score-flash": 600
  }
} as const;

export type Theme = typeof theme;
