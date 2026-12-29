# Puzzle data sources

## Lichess open puzzle database (CC0)

Mate-in-1, mate-in-2, fork, pin, and win-material puzzles are selected from the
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

## Regenerating

```bash
npm run generate-puzzles   # needs LICHESS_PUZZLE_DB or /tmp/lichess_db_puzzle.csv.zst
npm run validate-puzzles
```