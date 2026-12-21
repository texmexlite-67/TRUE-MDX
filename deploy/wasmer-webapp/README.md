# Wasmer Edge — static webapp payload

This directory contains **only the static front-end** (Nodewave + the classic
dashboard shell). It has no `package.json`, so Wasmer's auto-detector cannot
select the Node/npm provider and cannot fail on `Binary npm not runable in
Wasmer yet`.

## Deploy

```bash
cd deploy/wasmer-webapp
wasmer app create --template static-site   # once, to generate the configs
```

Then replace the generated `wasmer.toml` with:

```toml
[package]
name = "<your-wasmer-user>/texmex-webapp"
version = "0.1.0"
description = "TRUE-MDX static webapp"

[dependencies]
"sharrattj/static-web-server" = "^2"

[fs]
"/public" = "."
```

and `app.yaml` with:

```yaml
kind: wasmer.io/App.v0
owner: <your-wasmer-user>
name: texmex-webapp
package: .texmex-webapp
```

Then:

```bash
wasmer deploy
```

## Why the bot is not here

The WhatsApp bot cannot run on Wasmer Edge:

- **Long-lived WebSocket** — Baileys holds a persistent socket to WhatsApp.
  Wasmer Edge runs request-scoped WASIX instances.
- **Persistent writable state** — `session/` and `data/texmex-db.json` must
  survive restarts. Edge filesystems are ephemeral.
- **Native binaries** — sticker/audio/video work needs ffmpeg and friends.
  WASIX provides no native binaries.
- **Build step** — Edge's builder runs `npm install` and `npm start`, which
  require a runnable `npm` binary. WASIX does not have one.

Deploy the bot on a Node host with a real filesystem: Koyeb, Railway, Fly.io,
or a VPS. The configs for those already exist in the repo root.
