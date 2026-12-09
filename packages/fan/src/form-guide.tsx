import type { Team, TeamResult } from "@fieldhouse/core";
import { useSpoiler, VisuallyHidden } from "@fieldhouse/themes";
import {
  type ComponentPropsWithoutRef,
  type ReactElement,
  useEffect,
  useRef,
  useState,
} from "react";

export interface FormGuideProps
  extends Omit<ComponentPropsWithoutRef<"section">, "children" | "results"> {
  /** The team whose form this is. */
  team: Team;
  /** Its recent results, oldest first. Needs a `SportsProvider`. */
  results: readonly TeamResult[];
  /** The teams, to name each opponent. */
  teams?: readonly Team[];
}

const LETTER: Record<TeamResult["outcome"], string> = {
  win: "W",
  loss: "L",
  draw: "D",
};
const WORD: Record<TeamResult["outcome"], string> = {
  win: "Win",
  loss: "Loss",
  draw: "Draw",
};

/**
 * "OTL" for a loss past regulation, which earns a point in some tables;
 * otherwise the outcome's letter.
 */
const letterOf = (result: TeamResult) =>
  result.extra && result.outcome === "loss" ? "OTL" : LETTER[result.outcome];
const wordOf = (result: TeamResult) =>
  result.extra
    ? `${WORD[result.outcome]} after regulation`
    : WORD[result.outcome];

function Result({
  result,
  opponent,
}: {
  result: TeamResult;
  opponent: string | undefined;
}) {
  const { hidden, reveal } = useSpoiler(result.gameId);
  const shown = useRef<HTMLLIElement>(null);
  const [focusOnReveal, setFocusOnReveal] = useState(false);
  // The button disappears on reveal; keep keyboard focus on the result.
  useEffect(() => {
    if (focusOnReveal && !hidden) {
      shown.current?.focus();
      setFocusOnReveal(false);
    }
  }, [focusOnReveal, hidden]);
  // "vs Harbor Gulls" at home, "at Harbor Gulls" away.
  const against =
    opponent === undefined
      ? undefined
      : `${result.at === "away" ? "at" : "vs"} ${opponent}`;
  const game = [result.date, against].filter(Boolean).join(", ");

  if (hidden) {
    return (
      <li className="fh-FormGuideResult" data-hidden="">
        <button
          type="button"
          className="fh-FormGuideReveal"
          onClick={() => {
            setFocusOnReveal(true);
            reveal();
          }}
        >
          <span aria-hidden="true" className="fh-FormGuideLetter">
            ?
          </span>
          <VisuallyHidden>
            {game ? `Reveal result, ${game}` : "Reveal result"}
          </VisuallyHidden>
        </button>
      </li>
    );
  }
  const score = result.score
    ? `${result.score.for}–${result.score.against}`
    : undefined;
  return (
    <li
      ref={shown}
      // Focusable from script only, to take focus on reveal.
      tabIndex={-1}
      className="fh-FormGuideResult"
      data-outcome={result.outcome}
      data-extra={result.extra ? "" : undefined}
    >
      <span aria-hidden="true" className="fh-FormGuideLetter">
        {letterOf(result)}
      </span>
      <VisuallyHidden>
        {[wordOf(result), score, game].filter(Boolean).join(", ")}
      </VisuallyHidden>
    </li>
  );
}

/**
 * A team's recent results, oldest first: W, L or D for each, written as a
 * letter (never color alone) on the outcome tokens, with the full result
 * for screen readers ("Win, 5–3, Apr 2, vs Harbor Gulls"). A result whose
 * game is hidden by spoilers shows "?" as its own reveal button, and the
 * others stay as they are. Needs a `SportsProvider`.
 */
export function FormGuide({
  team,
  results,
  teams = [],
  className,
  ...props
}: FormGuideProps): ReactElement {
  const byId = new Map(teams.map((t) => [t.id, t]));
  const name = (id: string | undefined) => {
    if (id === undefined) return undefined;
    const found = byId.get(id);
    return found ? `${found.city} ${found.name}` : id;
  };
  return (
    <section
      aria-label={`Recent form, ${team.city} ${team.name}`}
      {...props}
      className={["fh-FormGuide", className].filter(Boolean).join(" ")}
    >
      {results.length === 0 ? (
        <p className="fh-FormGuideEmpty">No results yet</p>
      ) : (
        <ol className="fh-FormGuideList">
          {results.map((result) => (
            <Result
              key={result.gameId}
              result={result}
              opponent={name(result.opponentId)}
            />
          ))}
        </ol>
      )}
    </section>
  );
}
