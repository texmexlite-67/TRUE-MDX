#!/usr/bin/env bash
# Prepare deploy/wasmer-webapp for a static Wasmer Edge deploy.
#
# Why this exists: deploying the REPO ROOT to Wasmer fails with
#   "Binary npm not runable in Wasmer yet"
# because Anybuild detects package.json, selects the Node provider, and then
# must execute `npm` inside WASIX. There is no npm binary there.
#
# This script produces a folder with NO package.json, so the detector cannot
# pick the Node provider at all. It only ships static files.
#
# Usage:
#   bash scripts/build-wasmer-webapp.sh
#   cd deploy/wasmer-webapp && wasmer deploy

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/deploy/wasmer-webapp"

echo "═══ Preparing static Wasmer payload ═══"

# 1. Rebuild Nodewave so the payload is never stale.
if [ -d "$ROOT/nodewave-app" ]; then
  echo "→ Rebuilding Nodewave"
  ( cd "$ROOT/nodewave-app" && npm install --no-audit --no-fund >/dev/null 2>&1 && npm run build >/dev/null 2>&1 )
  rm -rf "$ROOT/public/nodewave"
  mkdir -p "$ROOT/public/nodewave"
  cp -r "$ROOT/nodewave-app/dist/"* "$ROOT/public/nodewave/"
  echo "  built $(du -sh "$ROOT/public/nodewave" | cut -f1)"
fi

# 2. Stage only static assets.
echo "→ Staging static files"
rm -rf "$OUT/nodewave" "$OUT/index.html" "$OUT/fonts" "$OUT/room"
mkdir -p "$OUT"
cp -r "$ROOT/public/nodewave" "$OUT/nodewave"
cp "$ROOT/public/classic.html" "$OUT/index.html"
[ -d "$ROOT/public/fonts" ] && cp -r "$ROOT/public/fonts" "$OUT/fonts"
[ -d "$ROOT/public/room" ] && cp -r "$ROOT/public/room" "$OUT/room"

# 3. Make sure no manifest sneaks in — that is what triggers the Node provider.
find "$OUT" -maxdepth 2 -name "package.json" -delete 2>/dev/null || true
find "$OUT" -maxdepth 2 -name "package-lock.json" -delete 2>/dev/null || true

# 4. Sanity report.
COUNT=$(find "$OUT" -type f | wc -l | tr -d ' ')
SIZE=$(du -sh "$OUT" | cut -f1)
echo
echo "✓ Payload ready: $OUT"
echo "  files: $COUNT"
echo "  size : $SIZE"
echo "  package.json present: $(find "$OUT" -name package.json | wc -l | tr -d ' ') (must be 0)"
echo
echo "Next:"
echo "  1. Set your Wasmer username in wasmer.toml and app.yaml (replace REPLACE-WITH-YOUR-WASMER-USER)"
echo "  2. cd deploy/wasmer-webapp && wasmer deploy"
