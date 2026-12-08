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
      ],
      "score": [
        "Barlow Condensed",
        "Roboto Condensed",
        "Arial Narrow",
        "system-ui",
        "sans-serif"
      ],
      "clock": [
        "ui-monospace",
        "SFMono-Regular",
        "Menlo",
        "Consolas",
        "Liberation Mono",
        "monospace"
      ]
    },
    "size": {
      "score": 72
    },
    "line-height": {
      "score": 1
    }
  },
  "density": {
    "glance": {
      "row-height": 48,
      "cell-padding-x": 16,
      "cell-padding-y": 12,
      "gap": 16,
      "font-size": 16
    },
    "default": {
      "row-height": 36,
      "cell-padding-x": 12,
      "cell-padding-y": 8,
      "gap": 12,
      "font-size": 14
    },
    "analyst": {
      "row-height": 28,
      "cell-padding-x": 8,
      "cell-padding-y": 4,
      "gap": 8,
      "font-size": 12
    }
  },
  "motion": {
    "score-flash": 600
  }
} as const;

export type Theme = typeof theme;
