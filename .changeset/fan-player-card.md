---
"@fieldhouse/fan": minor
---

Add `PlayerCard` to the fan pack: a photo slot the app fills (Fieldhouse bundles no photos; without one the card shows the player's initials, hidden from screen readers), the player's name as a heading that names the card, number, position named by the adapter, and team, and key stats labelled and written from the adapter's stat catalog. Stats from a game in progress take a `gameId`: they hide behind one reveal button while the game is hidden and are labelled when stale, while the rest of the card always shows.
