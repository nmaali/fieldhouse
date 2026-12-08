// Spike (#68): RosterBuilder's behavior as a ui-sdk primitive. ui-sdk does
// the keyboard pick-up/carry/drop, pointer drag, focus and announcements;
// the lineup rules come in as `accepts`.
import {
  createChange,
  createRovingFocus,
  createTransfer,
  definePrimitive,
  type RovingFocusMoveContext,
  spatialMove,
  type TransferDraft,
  type TransferLists,
  type TransferMessage,
} from "@ui-sdk/core";

const spatial = spatialMove();

/**
 * Arrows go to the nearest player in any slot, but Home and End stay in the
 * focused slot's list, as the listbox pattern expects.
 */
const moveFocus = (
  event: KeyboardEvent,
  context: RovingFocusMoveContext,
): string | undefined => {
  if (event.key !== "Home" && event.key !== "End")
    return spatial(event, context);
  const list = context.from.el.closest('[role="listbox"]');
  const same = context.items.filter(
    (item) => item.el.closest('[role="listbox"]') === list,
  );
  return (event.key === "Home" ? same[0] : same.at(-1))?.key;
};

export interface RosterBuilderOptions {
  lists?: TransferLists;
  /** Starting lists when `lists` isn't controlled. */
  defaultLists?: TransferLists;
  onListsChange?: (lists: TransferLists) => void;
  /** Whether a list (slot) takes a player right now. */
  accepts?: (key: string, list: string) => boolean;
  /** A player's name for screen readers. */
  label?: (key: string) => string | undefined;
  /** A slot's name for screen readers. */
  listLabel?: (list: string) => string | undefined;
  /** The order Left and Right go through the slots. */
  order?: () => string[];
  /** Sentences for screen readers; defaults to ui-sdk's English. */
  message?: (message: TransferMessage) => string;
  /**
   * Adjusts the lists a drop produces before they're committed, e.g. to swap
   * a slot's occupant back to where the moved player came from.
   */
  resolve?: (
    lists: TransferLists,
    move: { key: string; from: string; to: string },
  ) => TransferLists;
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
    defaultLists: "value",
    onListsChange: "callback",
    accepts: "value",
    label: "value",
    listLabel: "value",
    order: "value",
    message: "value",
    resolve: "value",
  },
  controlled: ["lists"],
  state: (options: RosterBuilderOptions): RosterBuilderState => ({
    lists: options.lists ?? options.defaultLists ?? {},
    focused: null,
    moving: null,
  }),
  sync: (options) =>
    options.lists === undefined ? {} : { lists: options.lists },
  api: (context) => {
    const change = createChange(context);
    const opt = () => context.options();
    return {
      roving: createRovingFocus<RosterBuilderState, { value: string }>(
        context,
        {
          slot: "item",
          key: "focused",
          move: moveFocus,
        },
      ),
      transfer: createTransfer<RosterBuilderState>(context, {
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
        accepts: (key, list) => opt().accepts?.(key, list) ?? true,
        label: (key) => opt().label?.(key),
        listLabel: (list) => opt().listLabel?.(list),
        ...(context.options().order
          ? { order: () => opt().order?.() ?? [] }
          : {}),
        ...(context.options().message
          ? { message: (m: TransferMessage) => opt().message?.(m) ?? "" }
          : {}),
      }),
    };
  },
  slots: (slot) => ({
    // biome-ignore lint/complexity/noBannedTypes: ui-sdk types a part with no props as `{}`
    root: slot<{}, { lists: TransferLists; moving: boolean }>({
      state: (state, { api }) => ({
        lists: api.transfer.lists(state),
        moving: state.moving !== null,
      }),
    }),
    list: slot<{ value: string }>({
      props: { value: "string" },
      role: "listbox",
      keys: {
        none: "Its options handle the keys, through the transfer and roving focus.",
      },
      attrs: (state, part) => ({
        "data-over": state.moving?.lists[part.key]?.includes(state.moving.key)
          ? ""
          : undefined,
      }),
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
      attrs: (state, part) => ({
        "aria-selected": String(part.api.transfer.moving(state, part.key)),
        tabindex: part.api.roving.tabIndex(state, part),
        "data-moving": part.api.transfer.moving(state, part.key)
          ? ""
          : undefined,
        "data-dragging": part.api.transfer.dragging(state, part.key)
          ? ""
          : undefined,
      }),
      on: {
        keydown: (event, { el, api, key }) =>
          api.transfer.keydown(event, key) ||
          (el ? api.roving.keydown(event, el) : undefined),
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
