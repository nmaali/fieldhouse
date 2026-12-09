import type { Lineup, LineupSlot, Player } from "@fieldhouse/core";
import type { SportAdapter } from "@fieldhouse/sports";
import { createParts } from "@ui-sdk/react/primitive";
import {
  type ComponentPropsWithoutRef,
  type ReactElement,
  useId,
  useMemo,
  useState,
} from "react";
import {
  canPlace,
  type LineupMove,
  settleMove,
  slotOf,
  swapPartner,
} from "./logic/lineup.js";
import {
  rosterBuilder,
  type TransferLists,
  type TransferMessage,
} from "./roster-builder.primitive.js";

const { Root, List, Item } = createParts(rosterBuilder, {
  root: "div",
  list: "ul",
  item: "li",
});

export interface RosterBuilderProps<State>
  extends Omit<
    ComponentPropsWithoutRef<"section">,
    "children" | "defaultValue" | "onChange"
  > {
  /** The players' sport adapter: it names their positions. */
  adapter: SportAdapter<State>;
  /**
   * The league's slot setup, in order, bench included. The app supplies it,
   * since fantasy leagues vary; Fieldhouse ships none.
   */
  slots: readonly LineupSlot[];
  /** Every player on the roster. */
  players: readonly Player[];
  /** The lineup (controlled): player ids by slot id. */
  lineup?: Lineup;
  /** The starting lineup when `lineup` isn't controlled. */
  defaultLineup?: Lineup;
  /** Hears each move once, on drop, with the lineup it made. */
  onLineupChange?: (lineup: Lineup, move: LineupMove) => void;
  /** The lineup's name, e.g. "Basepath Bandits lineup". Defaults to "Lineup". */
  label?: string;
}

/** The slot's name, with how full it is when that isn't obvious. */
function slotName(slot: LineupSlot, count: number): string {
  if (slot.capacity > 1) return `${slot.name}, ${count} of ${slot.capacity}`;
  return count === 0 ? `${slot.name}, empty` : slot.name;
}

/**
 * Places players into a fantasy lineup's slots. Each slot is a list with
 * its own Tab stop. Space or Enter picks a player up, Left and Right carry
 * them through the slots that take them, Up and Down move within a slot,
 * Space or Enter drops and Escape cancels; a pointer can drag them too. A
 * slot takes a player only if it lists their position (`"*"` takes anyone)
 * and has room, or someone there can swap back into the player's slot. Each
 * step is announced, swaps and refusals included. Positions are named by the
 * adapter; the rules are `@fieldhouse/fan/logic`'s.
 */
export function RosterBuilder<State>({
  adapter,
  slots,
  players,
  lineup,
  defaultLineup,
  onLineupChange,
  label = "Lineup",
  className,
  ...props
}: RosterBuilderProps<State>): ReactElement {
  const helpId = useId();
  const [own, setOwn] = useState<Lineup>(defaultLineup ?? {});
  const current = lineup ?? own;
  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const lists = useMemo(
    (): TransferLists =>
      Object.fromEntries(slots.map((s) => [s.id, [...(current[s.id] ?? [])]])),
    [slots, current],
  );

  const nameOf = (id: string) => byId.get(id)?.name ?? id;
  const slotOfId = (id: string | undefined) => slots.find((s) => s.id === id);
  const named = (id: string | undefined) => slotOfId(id)?.name ?? id ?? "";
  const positionOf = (id: string) => {
    const code = byId.get(id)?.position ?? "";
    return adapter.positions.find((p) => p.code === code)?.name ?? code;
  };
  const fits = (key: string, list: string) =>
    canPlace(current, slots, byId, key, list);

  const message = (m: TransferMessage): string => {
    const name = nameOf(m.key);
    const slot = named(m.list);
    if (m.type === "grab") {
      const elsewhere = slots.some((s) => s.id !== m.list && fits(m.key, s.id));
      const position = positionOf(m.key);
      // "Catcher, from Catcher" says the same thing twice.
      const from = position === slot ? "" : `, from ${slot}`;
      return `Picked up ${name}, ${position}${from}.${
        elsewhere ? "" : ` No other slot can take ${name}.`
      }`;
    }
    const partner = swapPartner(current, slots, byId, m.key, m.list);
    if (m.type === "move") {
      return partner ? `${slot}, swaps with ${nameOf(partner)}.` : `${slot}.`;
    }
    if (m.type === "drop") {
      const back = partner
        ? ` ${nameOf(partner)} goes to ${named(slotOf(current, m.key))}.`
        : "";
      return `${name} placed in ${slot}.${back}`;
    }
    return `${name} back in ${slot}.`;
  };

  return (
    <section
      aria-label={label}
      aria-describedby={helpId}
      {...props}
      className={["fh-RosterBuilder", className].filter(Boolean).join(" ")}
    >
      <p id={helpId} className="fh-RosterBuilderHelp">
        Space picks a player up, arrows move them between slots, Space drops
        them, Escape cancels.
      </p>
      <Root
        className="fh-RosterBuilderSlots"
        lists={lists}
        onListsChange={(next, move) => {
          if (lineup === undefined) setOwn(next);
          onLineupChange?.(next, {
            playerId: move.key,
            from: move.from,
            to: move.to,
          });
        }}
        accepts={fits}
        order={() => slots.map((s) => s.id)}
        message={message}
        refusal={(key, list, way) =>
          `No slot ${way === "next" ? "after" : "before"} ${named(list)} can take ${nameOf(key)}.`
        }
        resolve={(after, move) =>
          settleMove(after, current, slots, byId, {
            playerId: move.key,
            from: move.from,
            to: move.to,
          }) as TransferLists
        }
      >
        {({ lists: shown }) =>
          slots.map((slot) => {
            const ids = shown[slot.id] ?? [];
            return (
              <div
                key={slot.id}
                className="fh-RosterBuilderSlot"
                data-slot-id={slot.id}
                data-full={ids.length >= slot.capacity ? "" : undefined}
              >
                <div className="fh-RosterBuilderSlotLabel" aria-hidden="true">
                  <span>{slot.label}</span>
                  {slot.capacity > 1 && (
                    <span className="fh-RosterBuilderCount">
                      {ids.length}/{slot.capacity}
                    </span>
                  )}
                </div>
                <div className="fh-RosterBuilderWell">
                  <List
                    value={slot.id}
                    aria-label={slotName(slot, ids.length)}
                    className="fh-RosterBuilderList"
                  >
                    {ids.map((id) => {
                      const player = byId.get(id);
                      if (!player) return null;
                      return (
                        <Item
                          key={id}
                          value={id}
                          aria-label={`${player.name}, ${positionOf(id)}`}
                          className="fh-RosterBuilderPlayer"
                        >
                          <span className="fh-RosterBuilderName">
                            {player.name}
                          </span>
                          <span className="fh-RosterBuilderPosition">
                            {player.position}
                          </span>
                        </Item>
                      );
                    })}
                  </List>
                  {ids.length === 0 && (
                    <span className="fh-RosterBuilderEmpty" aria-hidden="true">
                      Empty
                    </span>
                  )}
                </div>
              </div>
            );
          })
        }
      </Root>
    </section>
  );
}
