#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════════
# TRUE-MDX — Android / Termux setup
# ═══════════════════════════════════════════════════════════════════════════
# Usage (after cd-ing into the repo):
#     bash scripts/termux-setup.sh
#
# Safe to re-run: it will not overwrite an existing .env or session.
#
# Note: `set -e` is deliberately NOT used. A failed optional package (e.g.
# cloudflared, which has no Termux build) must not abort the whole install.
# ═══════════════════════════════════════════════════════════════════════════

say()  { printf '\n\033[1;32m▸ %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m  ! %s\033[0m\n' "$*"; }
ok()   { printf '\033[1;36m  ✓ %s\033[0m\n' "$*"; }

if [ ! -d "$HOME" ]; then
  warn "HOME is not set — this does not look like Termux."
fi

# ── 1. Storage permission (needed if you keep the repo outside ~) ──────────
if command -v termux-setup-storage >/dev/null 2>&1; then
  say "Requesting storage access (approve the Android dialog)"
  termux-setup-storage || warn "storage permission skipped"
fi

# ── 2. Packages ───────────────────────────────────────────────────────────
say "Updating package lists"
pkg update -y || warn "pkg update had errors — continuing"

say "Installing core packages"
# nodejs-lts gives Node 20+ on Termux; ffmpeg powers stickers/audio/video.
pkg install -y git nodejs-lts ffmpeg libwebp python || {
  warn "some packages failed — retrying individually"
  for p in git nodejs-lts ffmpeg libwebp python; do
    pkg install -y "$p" || warn "$p failed (continuing)"
  done
}

ok  "node $(node -v 2>/dev/null || echo 'MISSING')"
ok  "npm  $(npm -v 2>/dev/null || echo 'MISSING')"
ok  "ffmpeg $(ffmpeg -version 2>/dev/null | head -1 | cut -d' ' -f1-3 || echo 'MISSING')"

# cloudflared has no Termux package — it is optional (public tunnel only).
pkg install -y cloudflared >/dev/null 2>&1 && ok "cloudflared" || warn "cloudflared unavailable (optional — only needed for the public tunnel)"

# ── 3. Node version gate ──────────────────────────────────────────────────
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)
if [ "$NODE_MAJOR" -lt 20 ]; then
  warn "Node $NODE_MAJOR detected, but this bot needs Node >= 20."
  warn "Try:  pkg install nodejs-lts   (or)  pkg install nodejs"
  exit 1
fi
ok "Node major version $NODE_MAJOR satisfies >= 20"

# ── 4. Dependencies ───────────────────────────────────────────────────────
# node-webpmux is pure JS, so there is nothing to compile on ARM64.
# sharp is NOT a dependency here — lib/env.js loads it optionally and falls
# back gracefully, so Android never hits a native-build failure.
say "Installing npm dependencies (this is the slow part — give it a few minutes)"
npm install --no-audit --no-fund || {
  warn "npm install failed. Common Termux causes:"
  warn "  · out of space  →  df -h"
  warn "  · stale cache   →  npm cache clean --force && npm install"
  exit 1
}
ok "dependencies installed"

# ── 5. .env ───────────────────────────────────────────────────────────────
if [ -f .env ]; then
  ok ".env already exists — left untouched"
else
  if [ -f .env.example ]; then
    cp .env.example .env
    ok ".env created from .env.example"
  elif [ -f config.env.example ]; then
    cp config.env.example .env
    ok ".env created from config.env.example"
  else
    warn "no .env.example found — create .env by hand"
  fi
  say "Edit .env now — at minimum set:"
  printf '     OWNER_NUMBER=2547XXXXXXXX   (your number, country code, no +)\n'
  printf '     DASHBOARD_KEY=              (locks the web panel)\n'
  printf '   For .ai, set ANY ONE of: DEEPSEEK_API_KEY, GROQ_API_KEY, GEMINI_API_KEY,\n'
  printf '     CEREBRAS_API_KEY, MISTRAL_API_KEY, OPENROUTER_API_KEY, TOGETHER_API_KEY,\n'
  printf '     HF_TOKEN, GITHUB_TOKEN, or OLLAMA_URL.\n'
  printf '   Leave them blank and .ai still works via keyless Pollinations (1 reply / 45s).\n'
  printf '   Pairing code stays TEXMEX01 — no need to change it.\n'
  printf '   Edit with:  nano .env\n'
fi

# ── 6. Keep Android from killing the process ──────────────────────────────
if command -v termux-wake-lock >/dev/null 2>&1; then
  termux-wake-lock && ok "wake-lock acquired (Android will not sleep the bot)"
fi
warn "Also do this, or Android WILL kill the bot when the screen is off:"
printf '     Settings → Apps → Termux → Battery → Unrestricted\n'
printf '     Settings → Developer options → disable "Do not keep activities"\n'

# ── 7. Sanity check ───────────────────────────────────────────────────────
say "Verifying the bot loads"
# loadPlugins() must be awaited: getPluginSummary() returns zeros until then.
if node -e "import('./lib/plugins.js').then(async m=>{await m.loadPlugins();const s=m.getPluginSummary();console.log('  ✓ '+s.totalCommands+' commands / '+s.totalAliases+' aliases');}).catch(e=>{console.error('  ✗ '+e.message);process.exit(1)})" 2>/dev/null; then
  :
else
  warn "plugin load check failed — run 'npm start' to see the real error"
fi

say "Done"
cat <<'EOF'
  Start the bot:        npm start
  Web panel (phone):    http://127.0.0.1:3000
  Pairing:              open the panel → Pairing Hub

  Run it in the background without dying:
      npm install -g pm2
      pm2 start ecosystem.config.cjs
      pm2 logs true-mdx

  Stop it:              Ctrl-C  (or: pm2 stop true-mdx)
EOF
