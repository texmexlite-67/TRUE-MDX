# Universal Multi-Platform Dockerfile for TRUE-MDX
# Compatible with Docker, Koyeb, Render, Railway, Heroku Container, Coolify, Fly.io & Hugging Face Spaces
FROM node:20-bookworm-slim

ENV NODE_ENV=production \
    BOT_NAME=TRUE-MDX \
    OWNER_NAME=TEXMEX

# Install FFmpeg (audio/video/stickers), Python3 (for yt-dlp zipimport scripts), and DejaVu fonts (Sharp HUD text)
RUN apt-get update && \
    apt-get install -y --no-install-recommends ffmpeg python3 fonts-dejavu-core fontconfig ca-certificates curl && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package manifest first for Docker layer caching
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund

# Copy bot source code (node_modules, session, data and .env are excluded by .dockerignore)
COPY . .

# Create writable session & data dirs with permissions compatible with non-root runtimes (e.g. Hugging Face UID 1000)
RUN mkdir -p /app/session /app/data && chmod -R 777 /app/session /app/data

# Koyeb / Railway / Render inject PORT at runtime; 3000 is the local default.
# Mount persistent volumes at /app/session and /app/data or state is lost on deploy.
EXPOSE 3000 7860

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD node -e "const p = process.env.PORT || process.env.SERVER_PORT || (process.env.SPACE_ID ? 7860 : 3000); fetch('http://127.0.0.1:' + p + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# `node` directly — never `npm start`. npm is a separate binary that WASIX-style
# runtimes and some minimal images do not provide. See deploy/wasmer-webapp/.
CMD ["node", "index.js"]
