# 1 Million Checkboxes

[![Live Demo](https://img.shields.io/badge/Live%20App-Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://onem-checkboxes-x6lx.onrender.com)
[![Node.js](https://img.shields.io/badge/Node.js-v18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5.x-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-Real--Time-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)
[![Redis](https://img.shields.io/badge/Redis-Bitmaps%20%2B%20Pub%2FSub-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)

> **Live Web Application:** [https://onem-checkboxes-x6lx.onrender.com](https://onem-checkboxes-x6lx.onrender.com)

A real-time collaborative grid of **1,000,000 checkboxes** built with Node.js, Express 5, Socket.IO, Redis (Valkey) Bitmaps + Pub/Sub, custom Redis rate limiting, and an OAuth 2.0 / OIDC authentication server (**DEV-OPS Auth**).

## System Architecture

```mermaid
flowchart LR
    B["Browser (Virtualized Grid ~480 DOM nodes)"] <-->|HTTP & Socket.IO| S["Express 5 + Socket.IO Server"]
    S <-->|"SETBIT / GETRANGE / BITCOUNT (125 KB)"| R["Redis / Valkey"]
    S <-->|"Pub/Sub (pubsub:checkbox:change)"| R
    S <-->|"Fixed-Window Rate Limit (INCR/EXPIRE)"| R
    B -->|"OIDC PKCE S256 (/api/auth/login)"| O["OAuth-OIDC-Core (DEV-OPS Auth)"]
    S <-->|"Token Exchange & UserInfo"| O
```

## Tech Stack

- **Frontend:** HTML, CSS, Vanilla JavaScript (virtualized grid rendering)
- **Backend:** Node.js, Express 5, Socket.IO
- **State & Pub/Sub:** Redis / Valkey (`ioredis`)
- **Auth Provider:** Custom OAuth 2.0 + OIDC server (`oidc-server/` using MongoDB, Express, `jose`, PKCE S256)

## Features Implemented

- **1,000,000 Checkboxes in ~125 KB** using a single Redis Bitmap (`cb:bitmap`)
- **Virtualized Frontend Grid** rendering only ~480 visible DOM nodes at a time + Jump-to-Index (`0–999,999`)
- **Real-Time Sync Across Servers** via Socket.IO + Redis Pub/Sub (`pubsub:checkbox:change`)
- **OAuth 2.0 / OIDC Authentication (PKCE S256)** via `oidc-server` ("Login with DEV-OPS Auth")
- **Role Separation:** Logged-in users can toggle checkboxes; Guests are read-only and see a login modal when clicking
- **Custom Redis Rate Limiting** (no external packages) for both HTTP APIs (by IP) and WebSocket events (by User ID + IP)
- **Refresh Persistence:** Page reloads restore auth session and fetch the current bitmap slice directly from Redis

## Architecture & Flow Explanations

### 1. Why Redis Bitmaps? (`SETBIT` / `GETRANGE` / `BITCOUNT`)

Storing 1,000,000 booleans as JSON takes ~6 MB and causes race conditions on concurrent edits. Using a Redis Bitmap (`cb:bitmap`):

- **1,000,000 bits = 125 KB** total in memory.
- `SETBIT cb:bitmap <index> <0|1>` flips one bit atomically in $O(1)$ time.
- `GETRANGE` (`getrangeBuffer`) fetches only the bytes needed for the visible viewport slice in a single Redis command.
- `BITCOUNT cb:bitmap` returns the global checked count in microseconds.

### 2. WebSocket & Redis Pub/Sub Flow

1. Client connects to Socket.IO; `io.use(...)` reads the HTTP-only `cb_session` cookie and attaches `socket.data.user` (or `null` for read-only guests).
2. Authenticated user clicks a checkbox → client emits `client:checkbox:change` (`{ index, checked }`).
3. Server validates auth, checks rate limits, validates `0 <= index < 1,000,000`, and updates Redis (`SETBIT`).
4. Server publishes `{ index, checked }` to Redis channel `pubsub:checkbox:change`.
5. All backend instances subscribed to that channel receive the event and broadcast `server:checkbox:change` via `io.emit(...)` to their connected clients.

### 3. OIDC / OAuth 2.0 Flow (DEV-OPS Auth)

1. Clicking **Login with DEV-OPS Auth** hits `GET /api/auth/login`, generates PKCE `code_verifier` + `state` (stored in Redis with a 5-min TTL), and redirects to `oidc-server` (`/oidc/authorize`).
2. User signs up / verifies / logs in on `oidc-server`, which redirects back to `/api/auth/callback?code=...&state=...`.
3. Backend exchanges the `code` + `code_verifier` + `client_secret` at `/oidc/token`, fetches user profile from `/oidc/userinfo`, and sets an HMAC-SHA256 signed HTTP-only cookie (`cb_session`).

### 4. Custom Rate Limiting Logic (No External Packages)

Implemented in `src/common/services/rateLimit.service.js` using Redis `INCR`, `EXPIRE`, and `TTL` (fixed-window counter):

- **HTTP API (`rateLimit.middleware.js`):** Limits by IP (`rl:http:ip:<ip>`, 120 req / 60s), returning `429 Too Many Requests` and `Retry-After`.
- **WebSocket Toggles (`checkSocketToggleLimit`):**
  - **Per-User (`rl:ws:user:<userId>`):** max 10 toggles per 5s (persists across page refreshes).
  - **Per-IP (`rl:ws:ip:<ip>`):** max 20 toggles per 5s (prevents multi-account spam).

## Running Locally

### 1. Start Redis (Valkey)

```bash
docker compose up -d
```

### 2. Start the OIDC Auth Server (`oidc-server`)

```bash
cd oidc-server
npm install
node scripts/generate-keys.js
docker compose up -d
# Create oidc-server/.env (PORT=4001, NODE_ENV=development, MONGODB_URI, JWT secrets, OIDC_ISSUER=http://localhost:4001)
npm run dev
```

Register the 1M Checkboxes client once:

```bash
curl -X POST http://localhost:4001/api/client/register \
  -H "Content-Type: application/json" \
  -d '{"app_name":"1M Checkboxes","redirect_uris":["http://localhost:8900/api/auth/callback"]}'
```

### 3. Start the 1M Checkboxes Server

```bash
# In root folder (1M checkboxes/)
npm install
# Copy .env.example to .env and fill OIDC_CLIENT_ID & OIDC_CLIENT_SECRET
npm run dev
```

Open `http://localhost:8900` in your browser.

## Environment Variables (`.env.example`)

| Variable | Description | Example |
|---|---|---|
| `PORT` | App server port | `8900` |
| `NODE_ENV` | Environment mode | `development` |
| `REDIS_HOST` | Redis/Valkey host | `127.0.0.1` |
| `REDIS_PORT` | Redis/Valkey port | `6379` |
| `REDIS_URL` | Optional cloud Redis URL (overrides host/port) | `rediss://...` |
| `TOTAL_CHECKBOXES` | Total grid size | `1000000` |
| `OIDC_ISSUER` | OIDC server base URL | `http://localhost:4001` |
| `OIDC_CLIENT_ID` | Registered OAuth client ID | `...` |
| `OIDC_CLIENT_SECRET` | Registered OAuth client secret | `...` |
| `OIDC_REDIRECT_URI` | OAuth callback URL | `http://localhost:8900/api/auth/callback` |
| `SESSION_SECRET` | HMAC secret for session cookie | `random_secret_string` |

