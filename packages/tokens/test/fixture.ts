/** A small seed set covering every supported $type and an alias chain. */
export const seed = {
  color: {
    $type: "color",
    red: {
      $value: {
        colorSpace: "srgb",
        components: [0.898, 0.282, 0.302],
        hex: "#e5484d",
      },
    },
    ink: { $value: "oklch(0.2 0.01 260)" },
    danger: { $value: "{color.red}" },
    live: { $value: "{color.danger}" },
  },
  space: {
    $type: "dimension",
    "1": { $value: { value: 4, unit: "px" } },
    "2": { $value: { value: 8, unit: "px" } },
  },
  radius: { card: { $value: "{space.2}" } },
  font: {
    weight: { $type: "fontWeight", bold: { $value: 700 } },
    family: {
      $type: "fontFamily",
      score: { $value: ["Barlow Condensed", "system-ui", "sans-serif"] },
    },
  },
  motion: {
    $type: "duration",
    flash: { $value: { value: 600, unit: "ms" } },
  },
  opacity: { $type: "number", muted: { $value: 0.6 } },
};
