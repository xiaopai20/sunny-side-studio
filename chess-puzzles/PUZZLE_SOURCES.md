# Puzzle data sources

## Lichess open puzzle database (CC0)

Mate-in-1, mate-in-2, two-move tactic lines (fork/skewer/deflection and similar),
“Mate in 2: easy”, “Sneaky tricks”, fork, pin, and win-material puzzles are selected from the
[Lichess puzzle database](https://database.lichess.org/#puzzles), which is released
under **CC0 (public domain)**.

- **Dataset:** `lichess_db_puzzle.csv.zst`
- **Credit:** Puzzles © contributors to the Lichess database; curated and
  distributed by Lichess.
- **Licence:** CC0 — no attribution required, but we credit Lichess as the source.

Lichess stores each puzzle with a FEN **before** the opponent’s setup move; our
build applies that move so the player faces the position to solve.

## Hand-crafted puzzles

Star hunts, beginner captures, checks, and “save your piece” puzzles are
authored for this app (distinct positions, kid-friendly copy).

## Regenerating (maintainers only)

Production builds use the committed `src/puzzles.json` only. `npm run build` runs
`validate-puzzles` via `prebuild`; it does **not** regenerate data.

To refresh the catalog locally (requires `zstd` and the Lichess dump):

```bash
npm run generate-puzzles   # needs LICHESS_PUZZLE_DB or /tmp/lichess_db_puzzle.csv.zst
node scripts/merge-youmi-tricks.mjs   # add Two-move tricks / Mate in 2: easy / Sneaky tricks worlds
node scripts/backfill-setup-uci.mjs   # opponent setup highlights for Lichess puzzles
npm run validate-puzzles   # also runs automatically on build after you commit puzzles.json
```

Commit the updated `src/puzzles.json` after a successful generate + validate.