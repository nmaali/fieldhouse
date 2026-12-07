import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "../src/App.js";

describe("playground smoke page", () => {
  const html = renderToString(<App />);

  it("renders a light and a dark theme root", () => {
    expect(html).toMatch(/class="[^"]*radix-themes[^"]*light/);
    expect(html).toMatch(/class="[^"]*radix-themes[^"]*dark/);
  });

  it.each([
    ["Button", "rt-Button"],
    ["Badge", "rt-Badge"],
    ["Card", "rt-Card"],
    ["Dialog trigger", "Open dialog"],
    ["Tabs", "rt-TabsList"],
  ])("renders %s from the fork in both modes", (_name, marker) => {
    expect(html.split(marker).length - 1).toBeGreaterThanOrEqual(2);
  });
});
