# TRUE-MDX

A multi-device WhatsApp bot with a web pairing hub, command menu, health endpoints, and portable session support. Bot name: **TRUE-MDX** · Owner: **TEXMEX** · Owner contact: **254715442684**.

## Start locally

Requirements: Node.js 20+ and npm.

```bash
cp .env.example .env
npm install
npm start
```

Open `http://localhost:3000` (or the port shown in the environment) and use **Pairing Hub**. Enter the WhatsApp number you want to link, then on that phone open **WhatsApp → Settings → Linked devices → Link a device → Link with phone number instead** and enter the displayed code. The default branded pairing code prefix is `TEXMEX01` where supported; use the full code shown by the hub.

For Kenya, numbers are entered without the leading zero (for example `715442684`, country Kenya); the owner default is already set to `254715442684`.

## Pairing and multiple users

The Pairing Hub is intended for users to link **their own WhatsApp account** as an independent bot slot. Every person must control the phone and approve linking in WhatsApp; never ask for or share their verification code. Slots are separate linked WhatsApp accounts, not multiple users sharing one account. The default slot ceiling is 25 (`MAX_BOT_SERVERS`). Capacity is also limited by your hosting plan and WhatsApp's linked-device rules. Deployments with ephemeral filesystems should add a persistent disk at `/app/session` or provide a protected `SESSION_ID` for the primary account; otherwise sessions may be lost on redeploy/restart.

The pairing request endpoint is public by design, so visitors can request a code for a number they control; it is throttled to three requests per number per ten minutes. A successful request still requires the phone owner to approve linking in WhatsApp. Set a strong `DASHBOARD_KEY` to protect administrative controls and protected APIs while leaving public pairing available. Public status/slot information may still be visible. Do not share or publish the key. Only pair accounts whose owners explicitly consent.

## Deploy

The app binds to `0.0.0.0` and honors hosting-provided `PORT` (then `SERVER_PORT`, `APP_PORT`, `WEB_PORT`), so the same Node app/Dockerfile works across platforms.

- **Render:** connect this repository or upload it to GitHub, choose Blueprint from `render.yaml`, and deploy. The blueprint provisions a persistent disk at `/app/session`; first deploy opens the pairing hub. Render may require a paid instance/disk. Set `DASHBOARD_KEY` in the Render environment if the dashboard should not be public. The optional `SESSION_ID` is secret; do not commit it.
- **Railway:** deploy from the included Dockerfile or `railway.json`; attach a persistent volume mounted at `/app/session` and set `OWNER_NAME`, `OWNER_NUMBER`, `BOT_NAME`, and a strong `DASHBOARD_KEY` as variables.
- **Docker:** `docker compose up -d --build`; compose maps port 3000 and persists `./session` and `./data`. Copy `.env.example` to `.env` first.
- **Heroku-compatible:** use `Procfile` / `app.json`; set required config vars and use `SESSION_ID` if the filesystem is ephemeral.
- **Koyeb:** use `koyeb.yaml` or the Dockerfile; add a persistent volume if available, otherwise use `SESSION_ID` for the primary session.
- **VPS / Pterodactyl / other panels:** Node 20+, install dependencies (`npm install`), run `npm start`; use `.env` or `config.env`. Panel ports are auto-detected from common port variables.

The repository includes health check `GET /health`, status `GET /api/status`, and the web pairing/dashboard at `/`.

## Main environment variables

| Variable | Default | Purpose |
|---|---|---|
| `BOT_NAME` | `TRUE-MDX` | Bot display name |
| `OWNER_NAME` | `TEXMEX` | Owner display name |
| `OWNER_NUMBER` | `254715442684` | Owner phone number, digits with country code |
| `PREFIX` | `.` | WhatsApp command prefix |
| `MODE` | `public` | Public or owner-only command mode |
| `CUSTOM_PAIRING_CODE` | `TEXMEX01` | Branded pairing-code prefix where supported |
| `MAX_BOT_SERVERS` | `25` | Maximum independent pairing slots |
| `SESSION_ID` | empty | Portable session string for stateless deployments; treat as a password |
| `DASHBOARD_KEY` | empty | Protect dashboard/API; configure a strong secret for private administration |
| `PUTER_AUTH_TOKEN` | empty | Optional server-side Puter fallback for WhatsApp `.ai`; store as a hosting secret |
| `PUTER_MODEL` | `openai/gpt-4o` | Puter model identifier |
| `PORT` | hosting-defined / `3000` | HTTP listening port |

## Optional Puter AI fallback for WhatsApp

Puter is added after the existing configured AI providers and before Pollinations. It only enters the chain when `PUTER_AUTH_TOKEN` is set. The browser snippet (`<script src="https://js.puter.com/v2/"></script>`) relies on browser-side Puter authentication; the WhatsApp bot runs on the server and cannot use that browser session. For server-side `.ai`, create a Puter account token and add it as `PUTER_AUTH_TOKEN` in the Render/hosting secret settings (never paste it into source code or share it in chat). `PUTER_MODEL` defaults to `openai/gpt-4o`. Usage is authenticated to that token/account, so check Puter's current usage and billing terms before enabling it. If unset or unavailable, the bot continues through the normal fallback chain.

## Security and privacy

Pairing gives the bot linked-device access to that WhatsApp account. Pair only accounts you own or are authorized to manage. Keep session credentials private, set an admin key when appropriate, and do not publish session strings, logs containing pairing codes, or `.env` files. WhatsApp may change its protocol and pairing behavior at any time.
