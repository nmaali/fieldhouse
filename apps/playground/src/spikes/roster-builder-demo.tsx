// Spike (#68): a RosterBuilder rendered from the ui-sdk primitive, with
// Radix Themes' tokens for the look. Not a shipped component.
import type { Player } from "@fieldhouse/core";
import { Flex, Heading, Text, Theme } from "@fieldhouse/themes";
import type { TransferMessage } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";
import { useMemo, useState } from "react";
import {
  canPlace,
  type Lineup,
  type LineupSlot,
  swapOverflow,
} from "./lineup.js";
import { rosterBuilder } from "./roster-builder.js";

const { Root, List, Item } = createParts(rosterBuilder, {
  root: "div",
  list: "ul",
  item: "li",
});

export interface RosterBuilderDemoProps {
  appearance: "light" | "dark";
  players: readonly Player[];
  slots: readonly LineupSlot[];
  initial: Lineup;
  /** Position names from the sport adapter, e.g. "Shortstop" for "SS". */
  positionName: (code: string) => string | undefined;
}

export function RosterBuilderDemo({
  appearance,
  players,
  slots,
  initial,
  positionName,
}: RosterBuilderDemoProps) {
  const [lineup, setLineup] = useState<Lineup>(initial);
  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const slotById = useMemo(() => new Map(slots.map((s) => [s.id, s])), [slots]);
  const slotByName = useMemo(
    () => new Map(slots.map((s) => [s.name, s])),
    [slots],
  );

  const accepts = (key: string, list: string) => {
    const slot = slotById.get(list);
    return !!slot && canPlace(lineup, slots, byId, key, slot);
  };
  const label = (key: string) => byId.get(key)?.name;
  const listLabel = (list: string) => slotById.get(list)?.name;
  const positionOf = (key: string) => {
    const p = byId.get(key);
    return p && (positionName(p.position) ?? p.position);
  };

  // ui-sdk's default says "position 2 of 4", which clashes with fielding
  // positions; say where the player went, and when a drop would swap.
  const message = (m: TransferMessage) => {
    const slot = slotByName.get(m.list);
    const where =
      slot && slot.capacity > 1 ? `, ${m.position} of ${m.total}` : "";
    const swaps =
      slot && m.total > slot.capacity ? ", swaps with the player there" : "";
    if (m.type === "grab") {
      return `Picked up ${m.label}, ${positionOf(m.key)}, from ${m.list}${where}.`;
    }
    if (m.type === "move") return `${m.list}${where}${swaps}.`;
    if (m.type === "drop") return `${m.label} placed in ${m.list}.`;
    return `${m.label} back in ${m.list}.`;
  };

  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex
        direction="column"
        gap="3"
        p="5"
        className="spike-roster"
        data-spike-roster=""
      >
        <Heading as="h3" size="3">
          Lineup
        </Heading>
        <Text size="1" color="gray" id={`roster-help-${appearance}`}>
          Space picks a player up, arrows move them, Space drops, Escape
          cancels.
        </Text>
        <Root
          lists={lineup}
          onListsChange={setLineup}
          accepts={accepts}
          label={label}
          listLabel={listLabel}
          order={() => slots.map((s) => s.id)}
          message={message}
          resolve={(lists, move) =>
            swapOverflow(lists, slots, byId, move, lineup)
          }
          className="spike-roster-board"
        >
          {({ lists }) =>
            slots.map((slot) => {
              const ids = lists[slot.id] ?? [];
              const headingId = `roster-${appearance}-${slot.id}`;
              return (
                <section
                  key={slot.id}
                  className="spike-roster-slot"
                  data-slot-id={slot.id}
                >
                  <h4 id={headingId} className="spike-roster-slot-label">
                    <abbr title={slot.name}>{slot.label}</abbr>
                    {slot.capacity > 1 && (
                      <span className="spike-roster-count">
                        {ids.length}/{slot.capacity}
                      </span>
                    )}
                  </h4>
                  <List
                    value={slot.id}
                    aria-label={slot.name}
                    aria-describedby={`roster-help-${appearance}`}
                    className="spike-roster-list"
                  >
                    {ids.map((id) => {
                      const p = byId.get(id);
                      if (!p) return null;
                      return (
                        <Item
                          key={id}
                          value={id}
                          aria-label={`${p.name}, ${positionOf(id)}`}
                          className="spike-roster-player"
                        >
                          <span className="spike-roster-name">{p.name}</span>
                          <span className="spike-roster-pos">{p.position}</span>
                        </Item>
                      );
                    })}
                  </List>
                  {ids.length === 0 && (
                    <span className="spike-roster-empty" aria-hidden="true">
                      Empty
                    </span>
                  )}
                </section>
              );
            })
          }
        </Root>
      </Flex>
    </Theme>
  );
}
