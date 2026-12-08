// RosterBuilder's behavior, on ui-sdk (ADR 0011). Internal to the pack: no
// ui-sdk type reaches the public API. Every slot is a listbox with its own
// Tab stop; Up, Down, Home and End stay in the slot. Space or Enter picks a
// player up, the arrows carry them (Left and Right through the slots that
// take them), Space or Enter drops, Escape puts them back. Pointer drag does
// the same. A letter jumps to the slot's next player whose name starts with
// it, putting back a carried player first, as Tab does. The rules come in as `accepts` and `resolve`, the sentences as
// `message` and `refusal`.
import {
  announce,
  createChange,
  createRovingFocus,
  createTransfer,
  definePrimitive,
  isRTL,
  prepareAnnouncements,
  type RovingFocusMoveContext,
  type TransferDraft,
  type TransferLists,
  type TransferMessage,
} from "@ui-sdk/core";

export type { TransferLists, TransferMessage };

/** What moved, as the change callback hears it. */
export interface TransferMove {
  readonly key: string;
  readonly from: string;
  readonly to: string;
}

const listOf = (el: Element) => el.closest('[role="listbox"]');

/** A letter or digit typed alone: type-ahead. */
const typesAhead = (event: KeyboardEvent) =>
  event.key.length === 1 &&
  event.key.trim() !== "" &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.altKey;

/** An option's name, for type-ahead. */
const nameOf = (el: HTMLElement) =>
  (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().toLowerCase();

/**
 * Up, Down, Home and End within the focused slot, and type-ahead: a letter
 * goes to the slot's next player whose name starts with it. Nothing crosses
 * slots.
 */
const moveFocus = (
  event: KeyboardEvent,
  context: RovingFocusMoveContext,
): string | undefined => {
  const list = listOf(context.from.el);
  const same = context.items.filter((item) => listOf(item.el) === list);
  const at = same.findIndex((item) => item.key === context.from.key);
  if (typesAhead(event)) {
    const letter = event.key.toLowerCase();
    const after = [...same.slice(at + 1), ...same.slice(0, at + 1)];
    return after.find((item) => nameOf(item.el).startsWith(letter))?.key;
  }
  const to =
    event.key === "ArrowDown"
      ? same[Math.min(at + 1, same.length - 1)]
      : event.key === "ArrowUp"
        ? same[Math.max(at - 1, 0)]
        : event.key === "Home"
          ? same[0]
          : event.key === "End"
            ? same.at(-1)
            : undefined;
  return to?.key;
};

export interface RosterBuilderOptions {
  lists?: TransferLists;
  onListsChange?: (lists: TransferLists, move: TransferMove) => void;
  /** Whether a slot takes a player right now. */
  accepts?: (key: string, list: string) => boolean;
  /** The order Left and Right go through the slots. */
  order?: () => string[];
  /** The sentence for each step of a move. */
  message?: (message: TransferMessage) => string;
  /** The sentence when Left or Right finds no slot that takes the player. */
  refusal?: (key: string, list: string, way: "previous" | "next") => string;
  /** Adjusts the lists a drop produces before they're committed: a swap. */
  resolve?: (lists: TransferLists, move: TransferMove) => TransferLists;
}

interface RosterBuilderState {
  lists: TransferLists;
  focused: string | null;
  moving: TransferDraft | null;
}

export const rosterBuilder = definePrimitive({
  name: "fh-roster-builder",
  options: {
    lists: "value",
    onListsChange: "callback",
    accepts: "value",
    order: "value",
    message: "value",
    refusal: "value",
    resolve: "value",
  },
  controlled: ["lists"],
  state: (options: RosterBuilderOptions): RosterBuilderState => ({
    lists: options.lists ?? {},
    focused: null,
    moving: null,
  }),
  sync: (options) =>
    options.lists === undefined ? {} : { lists: options.lists },
  api: (context) => {
    const change = createChange(context);
    const opt = () => context.options();
    const accepts = (key: string, list: string) =>
      opt().accepts?.(key, list) ?? true;
    const roving = createRovingFocus<RosterBuilderState, { value: string }>(
      context,
      { slot: "item", key: "focused", move: moveFocus },
    );
    const transfer = createTransfer<RosterBuilderState>(context, {
      key: "lists",
      draft: "moving",
      set: (value, details) => {
        const resolve = opt().resolve;
        return change(
          "lists",
          resolve ? resolve(value, details) : value,
          details,
        );
      },
      accepts,
      order: () => opt().order?.() ?? Object.keys(context.store.get().lists),
      // Ids, so `message` can name players and slots itself.
      label: (key) => key,
      listLabel: (list) => list,
      message: (m) => opt().message?.(m) ?? "",
    });
    /** The list a picked-up player is in now, if one is picked up. */
    const carriedIn = (key: string) => {
      const lists = context.store.get().moving?.lists ?? {};
      return Object.keys(lists).find((list) => lists[list]?.includes(key));
    };
    return {
      roving,
      transfer,
      accepts,
      keydown(event: KeyboardEvent, key: string, el: HTMLElement) {
        // Typing a letter, like Tab, puts a carried player back first.
        if (typesAhead(event) && context.store.get().moving) {
          transfer.cancel();
          return roving.keydown(event, el);
        }
        const before = carriedIn(key);
        if (transfer.keydown(event, key)) {
          const sideways =
            event.key === "ArrowLeft" || event.key === "ArrowRight";
          if (before !== undefined && sideways && carriedIn(key) === before) {
            const next = (event.key === "ArrowRight") !== isRTL(el);
            const text = opt().refusal?.(
              key,
              before,
              next ? "next" : "previous",
            );
            if (text) {
              announce(text, { priority: "assertive", doc: el.ownerDocument });
            }
          }
          return true;
        }
        return roving.keydown(event, el);
      },
    };
  },
  slots: (slot) => ({
    // biome-ignore lint/complexity/noBannedTypes: ui-sdk types a part with no props as `{}`
    root: slot<{}, { lists: TransferLists; moving: boolean }>({
      state: (state, { api }) => ({
        lists: api.transfer.lists(state),
        moving: state.moving !== null,
      }),
      attrs: (state) => ({
        "data-moving": state.moving !== null ? "" : undefined,
      }),
      // Some screen readers miss a live region made just before it speaks.
      bind: (el) => prepareAnnouncements(el.ownerDocument),
    }),
    list: slot<{ value: string }>({
      props: { value: "string" },
      role: "listbox",
      keys: {
        none: "Its options handle the keys, through the transfer and roving focus.",
      },
      attrs: (state, part) => {
        const moving = state.moving;
        return {
          // An empty slot keeps a Tab stop, so it can be found.
          tabindex:
            (part.api.transfer.lists(state)[part.key] ?? []).length === 0
              ? "0"
              : undefined,
          "data-accepts":
            moving && part.api.accepts(moving.key, part.key) ? "" : undefined,
          "data-over": moving?.lists[part.key]?.includes(moving.key)
            ? ""
            : undefined,
        };
      },
      bind: (el, { api, key }) => api.transfer.bindList(el, key),
    }),
    item: slot<{ value: string }, { moving: boolean }>({
      props: { value: "string" },
      role: "option",
      focus: "roving",
      press: () => {},
      state: (state, part) => ({
        moving: part.api.transfer.moving(state, part.key),
      }),
      attrs: (state, part) => {
        // One Tab stop per slot: the focused player in the focused slot,
        // and the first player in every other slot.
        const ids =
          Object.values(part.api.transfer.lists(state)).find((list) =>
            list.includes(part.key),
          ) ?? [];
        const focusedHere =
          state.focused !== null && ids.includes(state.focused);
        const stop =
          part.api.roving.tabIndex(state, part) === "0" ||
          (!focusedHere && ids[0] === part.key);
        const moving = part.api.transfer.moving(state, part.key);
        return {
          "aria-selected": String(moving),
          tabindex: stop ? "0" : "-1",
          "data-moving": moving ? "" : undefined,
          "data-dragging": part.api.transfer.dragging(state, part.key)
            ? ""
            : undefined,
        };
      },
      on: {
        keydown: (event, { el, api, key }) =>
          el ? api.keydown(event, key, el) : undefined,
        pointerdown: (event, { api, key }) =>
          api.transfer.pointerdown(event, key),
      },
      bind: (el, part) => {
        const cleanups = [
          part.api.roving.bind(el, part),
          part.api.transfer.bindItem(el, part.key),
        ];
        return () => {
          for (const cleanup of cleanups) cleanup();
        };
      },
    }),
  }),
});
