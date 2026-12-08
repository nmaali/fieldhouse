import type { PitchEvent } from "@fieldhouse/core";

// Invented pitch sequences for the live MLB fixture games' current at-bats
// (ADR 0008). Each adds up to its game's count: balls and strikes as called,
// with fouls holding at two strikes.

const ball = (type: string, speed: string): PitchEvent => ({
  result: "Ball",
  call: "ball",
  type,
  speed,
});
const strike = (result: string, type: string, speed: string): PitchEvent => ({
  result,
  call: "strike",
  type,
  speed,
});

/**
 * The current at-bat's pitches for the MLB `live` and `extraInnings` fixture
 * games, in order. Fixtures and demos only; apps pass their own pitches.
 */
export const mlbPitches: Readonly<
  Record<"live" | "extraInnings", readonly PitchEvent[]>
> = {
  // Full count, two fouls with two strikes.
  live: [
    ball("Fastball", "95 mph"),
    strike("Called strike", "Slider", "86 mph"),
    strike("Foul", "Fastball", "96 mph"),
    ball("Changeup", "88 mph"),
    ball("Slider", "85 mph"),
    strike("Foul", "Fastball", "97 mph"),
    strike("Foul", "Changeup", "87 mph"),
  ],
  extraInnings: [ball("Curveball", "79 mph")],
};
