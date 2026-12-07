import type { StatFormat } from "./adapter.js";

/**
 * Write a stat value the way the sport prints it.
 *
 * - `average`: three decimals without a leading zero (".313", "1.000").
 * - `percent`: a 0–1 ratio as a percentage with one decimal.
 * - `innings`: a count of outs as innings and thirds ("6.1" is 19 outs).
 */
export function formatStat(format: StatFormat, value: number): string {
  switch (format) {
    case "integer":
      return String(Math.round(value));
    case "average": {
      const text = value.toFixed(3);
      return text.startsWith("0.") ? text.slice(1) : text;
    }
    case "decimal1":
      return value.toFixed(1);
    case "decimal2":
      return value.toFixed(2);
    case "percent":
      return `${(value * 100).toFixed(1)}%`;
    case "innings": {
      const outs = Math.round(value);
      return `${Math.floor(outs / 3)}.${outs % 3}`;
    }
  }
}
