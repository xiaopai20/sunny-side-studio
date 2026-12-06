#!/usr/bin/env bash
# Build every project folder with a package.json plus the landing page,
# then publish the combined site to the gh-pages branch (GitHub Pages source).
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
rm -rf _site && mkdir -p _site
cp index.html _site/ && cp -r assets _site/
for dir in */; do
  name="${dir%/}"
  if [ -f "${dir}package.json" ]; then
    (cd "$dir" && npm ci && npm run build)
    mkdir -p "_site/$name" && cp -r "${dir}dist/." "_site/$name/"
  fi
done
touch _site/.nojekyll
remote="$(git remote get-url origin)"
cd _site
git init -q -b gh-pages
git add -A
git -c user.name="$(git -C "$root" config user.name)" -c user.email="$(git -C "$root" config user.email)" commit -q -m "Deploy site"
git push -f "$remote" gh-pages
echo "Deployed."
