import { describe, expect, it } from "vitest";
import { type ScoreSnapshot, scoreAnnouncement } from "../src/index.ts";

const snap = (
  away: number,
  home: number,
  status: ScoreSnapshot["status"] = "live",
): ScoreSnapshot => ({ away, home, status });
const names = { away: "Owls", home: "Gulls" };

describe("scoreAnnouncement", () => {
  it("says nothing on the first snapshot or when nothing changed", () => {
    expect(scoreAnnouncement(null, snap(0, 0), names)).toBeNull();
    expect(scoreAnnouncement(snap(1, 0), snap(1, 0), names)).toBeNull();
  });

  it("reads a score change that keeps the leader politely, away team first", () => {
    expect(scoreAnnouncement(snap(1, 0), snap(2, 0), names)).toEqual({
      text: "Owls 2, Gulls 0.",
      priority: "normal",
    });
  });

  it("marks a lead change, a tie and a broken tie as important", () => {
    expect(scoreAnnouncement(snap(2, 1), snap(2, 3), names)).toEqual({
      text: "Gulls take the lead. Owls 2, Gulls 3.",
      priority: "important",
    });
    expect(scoreAnnouncement(snap(2, 1), snap(2, 2), names)).toEqual({
      text: "Tied. Owls 2, Gulls 2.",
      priority: "important",
    });
    expect(scoreAnnouncement(snap(2, 2), snap(3, 2), names)).toEqual({
      text: "Owls take the lead. Owls 3, Gulls 2.",
      priority: "important",
    });
  });

  it("announces a final as important, naming the winner", () => {
    expect(scoreAnnouncement(snap(3, 2), snap(3, 2, "final"), names)).toEqual({
      text: "Final. Owls win, 3 to 2.",
      priority: "important",
    });
    expect(scoreAnnouncement(snap(3, 3), snap(3, 3, "final"), names)).toEqual({
      text: "Final. Tied, 3 to 3.",
      priority: "important",
    });
  });

  it("does not repeat the final", () => {
    expect(
      scoreAnnouncement(snap(3, 2, "final"), snap(3, 2, "final"), names),
    ).toBeNull();
  });
});
