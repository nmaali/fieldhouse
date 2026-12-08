import type { Game } from "@fieldhouse/core";
import type { SportAdapter } from "@fieldhouse/sports";
import { MatchCard } from "@fieldhouse/themes";
import { type ComponentPropsWithoutRef, type ReactElement, useId } from "react";

/** One game with its sport's adapter, so a list can mix sports. */
export interface Fixture {
  readonly game: Game<unknown>;
  readonly adapter: SportAdapter<unknown>;
}

/** Pairs a game with its adapter, checking that their states match. */
export function fixture<State>(
  adapter: SportAdapter<State>,
  game: Game<State>,
): Fixture {
  return { adapter, game };
}

export interface FixtureListProps
  extends Omit<ComponentPropsWithoutRef<"section">, "children"> {
  /** The games, in any order and any mix of sports; see `fixture()`. */
  fixtures: readonly Fixture[];
  /**
   * The IANA time zone days are counted in, e.g. "America/Chicago".
   * Defaults to the user's.
   */
  timeZone?: string;
  /** The level of each day's heading. Defaults to 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** The section's name. Defaults to "Fixtures". */
  label?: string;
  /** Announce score changes through `LiveRegion`. Defaults to `true`. */
  announce?: boolean;
  /** Display names for situation items that name a player, e.g. who's at bat. */
  playerName?: (playerId: string) => string | undefined;
}

interface Day {
  readonly key: string;
  readonly heading: string;
  readonly fixtures: Fixture[];
}

/**
 * Days in start order, each with its games in start order. A day is a
 * calendar date in `timeZone`; games with the same start keep input order.
 */
function byDay(
  fixtures: readonly Fixture[],
  timeZone: string | undefined,
): Day[] {
  // en-CA writes dates as YYYY-MM-DD, which sorts as text.
  const dayKey = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const heading = new Intl.DateTimeFormat(undefined, {
    timeZone,
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const sorted = [...fixtures].sort(
    (a, b) => Date.parse(a.game.startsAt) - Date.parse(b.game.startsAt),
  );
  const days = new Map<string, Day>();
  for (const each of sorted) {
    const start = new Date(each.game.startsAt);
    const key = dayKey.format(start);
    const day = days.get(key);
    if (day) day.fixtures.push(each);
    else
      days.set(key, {
        key,
        heading: heading.format(start),
        fixtures: [each],
      });
  }
  return [...days.values()];
}

/**
 * Games grouped by day, each day under a heading, each game as the
 * `MatchCard` variant its status calls for: scheduled (with its start
 * time), live or final. Every game brings its own adapter, so MLB and NBA
 * games mix in one list with no sport branching. Spoilers and freshness
 * follow each game, as `MatchCard` does. Needs a `SportsProvider`.
 */
export function FixtureList({
  fixtures,
  timeZone,
  headingLevel = 3,
  label = "Fixtures",
  announce = true,
  playerName,
  className,
  ...props
}: FixtureListProps): ReactElement {
  const id = useId();
  const Heading = `h${headingLevel}` as const;
  const time = new Intl.DateTimeFormat(undefined, {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  });
  const days = byDay(fixtures, timeZone);
  return (
    <section
      aria-label={label}
      {...props}
      className={["fh-FixtureList", className].filter(Boolean).join(" ")}
    >
      {days.length === 0 ? (
        <p className="fh-FixtureListEmpty">No games</p>
      ) : (
        days.map((day) => {
          const headingId = `${id}-${day.key}`;
          return (
            <section
              key={day.key}
              aria-labelledby={headingId}
              className="fh-FixtureListDay"
              data-day={day.key}
            >
              <Heading id={headingId} className="fh-FixtureListHeading">
                {day.heading}
              </Heading>
              <ul className="fh-FixtureListGames">
                {day.fixtures.map(({ adapter, game }) => (
                  <li key={game.id} className="fh-FixtureListGame">
                    <MatchCard
                      adapter={adapter}
                      game={game}
                      // The day is in the heading; the card needs the time.
                      formatStart={(iso) => time.format(new Date(iso))}
                      announce={announce}
                      {...(playerName ? { playerName } : {})}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </section>
  );
}
