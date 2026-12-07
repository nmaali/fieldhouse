import { test } from "vitest";
import { createTeamTheme } from "../src/index.ts";

// Full light + dark theme per call. Two-color teams do twice the work, so
// they are the budget case. Throttled, phone-class numbers: ADR 0005 and
// `pnpm --filter @fieldhouse/playground bench:device`.
test("createTeamTheme", async ({ bench }) => {
  await bench.compare(
    bench("two colors (primary + secondary)", () => {
      createTeamTheme({ primary: "#b22222", secondary: "#ff8c00" });
    }),
    bench("near-black two colors", () => {
      createTeamTheme({ primary: "#141414", secondary: "#e8590c" });
    }),
    bench("one color", () => {
      createTeamTheme("#5f259f");
    }),
  );
});
