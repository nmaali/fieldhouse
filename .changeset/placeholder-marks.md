---
"@fieldhouse/tokens": minor
"@fieldhouse/core": minor
"@fieldhouse/sports": minor
"@fieldhouse/themes": minor
"@fieldhouse/league": minor
---

Placeholder art in place of initials for teams and sports. `Team` takes an optional `mark` (a `Glyph`: plain SVG path data), which `TeamCrest` draws when there is no logo; an app's logo still wins, and a team without a mark still shows its code. Each sport adapter has an optional `mark` (name, glyph, palette), drawn by the new `SportMark` component in the sport's new `--fh-sports-<sport>-mark` token. Crests are now circles at every theme radius. The fictional league's 30 teams get generic mascots. Icons are from Phosphor Icons (MIT), copied in with the license notice.
