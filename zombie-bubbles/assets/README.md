# Swappable assets

Replace placeholder art and sounds by updating paths in `src/assets/config.ts`.

Suggested layout:

- `hats/` — scanned hat drawings (PNG/SVG)
- `zombie/` — character art scans (`ellie-zombie-cute.png` on the start screen; `ellie-zombie.png` kept as Ellie's earlier drawing). In-game SVGs are picked per profile via `src/ui/characters/registry.ts`.
- `audio/` — recorded pop, yum, and level-up sounds