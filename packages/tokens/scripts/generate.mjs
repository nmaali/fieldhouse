// Regenerates tokens.css and src/generated/theme.ts from src/tokens.json.
// Runs against the built package (`pnpm generate` builds first).
import { readFileSync, writeFileSync } from "node:fs";
import {
  resolveTokens,
  TOKEN_MODES,
  toCss,
  toThemeModule,
} from "../dist/build.js";

const at = (file) => new URL(`../${file}`, import.meta.url);
const tokens = resolveTokens(JSON.parse(readFileSync(at("src/tokens.json"))));

writeFileSync(at("tokens.css"), toCss(tokens, { modes: TOKEN_MODES }));
writeFileSync(at("src/generated/theme.ts"), toThemeModule(tokens));
console.log(`Generated ${tokens.length} tokens.`);
