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
  "sports": {
    "light": {
      "state": {
        "scheduled": "#60646c",
        "live": "#ce2c31",
        "delayed": "#a66000",
        "postponed": "#c54800",
        "final": "#1c2024",
        "suspended": "#6550b9"
      },
      "outcome": {
        "win": "#1f8157",
        "loss": "#ce2c31",
        "draw": "#60646c"
      },
      "change": {
        "up": "#1f8157",
        "down": "#ce2c31",
        "flat": "#60646c"
      },
      "baseball": {
        "ball": "#1f8157",
        "strike": "#a66000",
        "out": "#ce2c31",
        "runner-on": "#0972cc",
        "mark": "#cb1d63"
      },
      "basketball": {
        "bonus": "#a66000",
        "foul-out": "#ce2c31",
        "possession": "#0972cc",
        "mark": "#c44a00"
      },
      "football": {
        "possession": "#0972cc",
        "red-zone": "#ce2c31",
        "mark": "#815e46"
      },
      "soccer": {
        "yellow-card": "#a66000",
        "red-card": "#ce2c31",
        "mark": "#2a7e3b"
      },
      "hockey": {
        "power-play": "#a66000",
        "empty-net": "#ce2c31",
        "mark": "#107d98"
      },
      "tennis": {
        "serve": "#0972cc",
        "break-point": "#a66000",
        "mark": "#5c7c2f"
      },
      "surface": {
        "line": "#8a8a8a",
        "area": "#f0f0f3"
      }
    },
    "dark": {
      "state": {
        "scheduled": "#b0b4ba",
        "live": "#ff9592",
        "delayed": "#ffca16",
        "postponed": "#ff801f",
        "final": "#edeef0",
        "suspended": "#baa7ff"
      },
      "outcome": {
        "win": "#3dd68c",
        "loss": "#ff9592",
        "draw": "#b0b4ba"
      },
      "change": {
        "up": "#3dd68c",
        "down": "#ff9592",
        "flat": "#b0b4ba"
      },
      "baseball": {
        "ball": "#3dd68c",
        "strike": "#ffca16",
        "out": "#ff9592",
        "runner-on": "#70b8ff",
        "mark": "#ff92ad"
      },
      "basketball": {
        "bonus": "#ffca16",
        "foul-out": "#ff9592",
        "possession": "#70b8ff",
        "mark": "#ffa057"
      },
      "football": {
        "possession": "#70b8ff",
        "red-zone": "#ff9592",
        "mark": "#dbb594"
      },
      "soccer": {
        "yellow-card": "#ffca16",
        "red-card": "#ff9592",
        "mark": "#71d083"
      },
      "hockey": {
        "power-play": "#ffca16",
        "empty-net": "#ff9592",
        "mark": "#4ccce6"
      },
      "tennis": {
        "serve": "#70b8ff",
        "break-point": "#ffca16",
        "mark": "#bde56c"
      },
      "surface": {
        "line": "#6c6c6c",
        "area": "#212225"
      }
    }
  },
  "motion": {
    "score-flash": 600
  }
} as const;

export type Theme = typeof theme;
