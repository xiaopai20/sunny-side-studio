# Sunny Side Studio

A family monorepo of small, cheerful web projects — games and tools we build to learn and play together.

**Live site:** [https://xiaopai20.github.io/sunny-side-studio/](https://xiaopai20.github.io/sunny-side-studio/)

## Layout

```
sunny-side-studio/
├── index.html          # Studio landing page (project cards)
├── assets/             # Shared static assets for the landing page
├── .github/workflows/  # GitHub Actions → GitHub Pages
└── zombie-bubbles/     # Baby Zombie Bubbles (Vite + TypeScript)
    ├── package.json
    ├── src/
    └── dist/           # produced by `npm run build` (not committed)
```

Each **project** is a self-contained folder with its own `package.json`. The root landing page links into built apps under `/<repo-name>/<project-folder>/`.

| Project | Folder | Play URL |
|--------|--------|----------|
| Baby Zombie Bubbles | `zombie-bubbles/` | [/zombie-bubbles/](https://xiaopai20.github.io/sunny-side-studio/zombie-bubbles/) |

## Local development

### Landing page

Open `index.html` in a browser, or serve the repo root:

```bash
python3 -m http.server 8080
# http://localhost:8080/
```

### A single project

```bash
cd zombie-bubbles
npm install
npm run dev
```

For production-like paths locally, build and preview:

```bash
npm run build
npm run preview -- --base /sunny-side-studio/zombie-bubbles/
```

## Deploy

Pushing to **`main`** runs [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml), which:

1. Finds every top-level folder that contains a `package.json`
2. Runs `npm ci` and `npm run build` in each
3. Publishes the landing page plus each `dist/` output to **GitHub Pages**

Enable **Settings → Pages → Build and deployment → GitHub Actions** on the repo if Pages is not already wired up.

## Add a new project

1. Create a folder, e.g. `my-game/`, with its own `package.json` and build script that writes to `dist/`.
2. Set Vite (or your bundler) **`base`** to `/sunny-side-studio/<folder-name>/` so assets load on GitHub Pages.
3. Add a card on the root `index.html` linking to `my-game/`.
4. Add a row to the table in this README.
5. Push to `main` — the workflow picks up the new folder automatically.

## Baby Zombie Bubbles

See [zombie-bubbles/README.md](zombie-bubbles/README.md) for game details, profiles (Ellie / Youmi), and how to swap art and sounds.
## Deploying (current setup)

The site is published from the `gh-pages` branch. Run `./scripts/deploy.sh` from the repo root to build every project and push the combined site.
`docs/deploy-pages.workflow.yml` is a GitHub Actions version of the same deploy; move it to `.github/workflows/` once the pushing token has the `workflow` scope to deploy automatically on every push.
