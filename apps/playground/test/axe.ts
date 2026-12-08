import axe from "axe-core";

/**
 * Rules jsdom can never settle: they need the rendered text, which takes
 * layout. Every other rule axe can't settle counts as a failure, since in
 * jsdom "incomplete" is how real problems show up: a focusable control
 * under `aria-hidden`, for one, comes back incomplete rather than violated.
 */
const UNDECIDABLE_IN_JSDOM = new Set(["label-content-name-mismatch"]);

/**
 * axe's findings in `root`, as readable lines (rule, impact, element), so a
 * failure says what broke: its violations, and what it could not decide.
 * Rules that judge the page rather than a component are off: landmarks
 * and a page heading are the app's to give. Colour contrast needs layout
 * and a canvas, which jsdom doesn't have, so it's off too; the tokens
 * package checks contrast instead.
 */
export async function axeViolations(root: Element): Promise<string[]> {
  const { violations, incomplete } = await axe.run(root, {
    resultTypes: ["violations", "incomplete"],
    rules: {
      region: { enabled: false },
      "landmark-one-main": { enabled: false },
      "page-has-heading-one": { enabled: false },
      "color-contrast": { enabled: false },
    },
  });
  const undecided = incomplete.filter(
    (result) => !UNDECIDABLE_IN_JSDOM.has(result.id),
  );
  return [
    ...violations.map((result) => ["violation", result] as const),
    ...undecided.map((result) => ["undecided", result] as const),
  ].flatMap(([kind, result]) =>
    result.nodes.map(
      (node) =>
        `${result.id} (${kind}, ${result.impact ?? "unknown"}): ${result.help}\n  at ${node.target.join(" ")}\n  ${node.failureSummary ?? ""}`,
    ),
  );
}
