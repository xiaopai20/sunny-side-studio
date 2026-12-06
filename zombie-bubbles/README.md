# Baby Zombie Bubbles

A cute, kid-friendly maths game for **Ellie** and **Youmi**. Teach a friendly baby zombie by popping the numbered soap bubble with the right answer. Runs in the browser on iPad (touch) and laptop (mouse)—no install, no backend.

![Start screen](docs/screenshots/start-screen.png)

![Gameplay](docs/screenshots/gameplay.png)

## Features

- Two separate profiles (Ellie / Youmi) with independent progress in `localStorage`
- **Youmi:** count dots, addition within 10, “which number is bigger?” — auto read-aloud + speaker button
- **Ellie:** add/subtract within 100, ×2/×5/×10, missing-number puzzles
- Wrong answers are gentle (no timer or red X): the zombie does a silly ~1s reaction and may drop one brain piece (never below 0, never a level-down); after two misses the question glows as a hint
- 10 brain pieces → level up, zombie grows, new hats for the wardrobe
- Calm looping **background music** (Web Audio, 🎵 toggle) plus synth SFX; **🔊/🔇** mutes pops, silly voice lines, and boings (pink **🔈** still reads the question)
- Each profile has its own zombie character (see `src/ui/characters/registry.ts`): **Ellie** (`ellie-cute`), **Youmi** (`youmi-spiky`, inspired by her drawing); **classic** remains in the registry for later
- Start screen credits both kids’ drawings side by side (`ellie-zombie-cute.png`, `youmi-zombie.png`)
- Art/sounds centralized in `src/assets/config.ts` and `public/assets/` for easy swaps later

## Run locally

From this folder (`zombie-bubbles/`):

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

Production build + preview (matches GitHub Pages base path):

```bash
npm run build
npm run preview
```

**Live on GitHub Pages:** [https://xiaopai20.github.io/sunny-side-studio/zombie-bubbles/](https://xiaopai20.github.io/sunny-side-studio/zombie-bubbles/) — deployed from the [Sunny Side Studio](https://github.com/xiaopai20/sunny-side-studio) monorepo on push to `main`.

## Deploy (standalone static hosting)

Build output is in `dist/`. For hosts other than GitHub Pages, set `base` in `vite.config.ts` to match your URL prefix (or `./` for a dedicated domain).

### Vercel

1. Push this repo to GitHub (or connect your Origin remote).
2. Import the project in [Vercel](https://vercel.com).
3. Framework preset: **Vite** (build: `npm run build`, output: `dist`).
4. Deploy.

### GitHub Pages

1. In `vite.config.ts`, `base` is already `./` for relative assets—fine for a project site.
2. For `https://<user>.github.io/<repo>/`, set `base: '/<repo>/'` in `vite.config.ts`.
3. Add a workflow or use `npm run build` and publish the `dist/` folder (e.g. `peaceiris/actions-gh-pages`).

### Netlify / Cloudflare Pages

- Build command: `npm run build`
- Publish directory: `dist`

## Project layout

| Path | Purpose |
|------|---------|
| `src/questions/` | Question generators per child (+ shared types/utils) |
| `src/assets/config.ts` | Hats, game tuning, future sound/image paths |
| `src/game/bubbles.ts` | Canvas bubble physics and rendering |
| `src/ui/zombie.ts` | Animated SVG baby zombie (inspired by Ellie’s drawing) + hats |
| `src/storage/profile.ts` | Per-profile save data |
| `public/assets/` | Drop-in custom art and audio |

## Swapping kids’ art and sounds

1. Add files under `public/assets/` (e.g. `hats/crown.png`).
2. Point `ASSET_CONFIG` in `src/assets/config.ts` at those paths.
3. Update `renderZombie` / hat rendering when you move from SVG placeholders to images.

## License

Private family project — use and hack as you like.