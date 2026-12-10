# OAuth-OIDC-Core

A custom OAuth 2.0 & OpenID Connect (OIDC) provider built with Node.js, Express 5, MongoDB, and `jose`.

Implements the Authorization Code Flow with PKCE (`S256`), RS256-signed ID tokens, JWKS key publishing, pairwise subject identifiers, and refresh token rotation with reuse detection.

## What's Implemented

- **OIDC Discovery & JWKS** — `/.well-known/openid-configuration` and `/.well-known/jwks.json`
- **Authorization Code + PKCE (`S256`)** — single-use authorization codes (5 min TTL) verified against `code_challenge`
- **RS256 ID Tokens** — signed using a 2048-bit RSA keypair (`cert/private.pem` & `cert/public.pem`) with `nonce` and `at_hash`/claims support
- **Pairwise `sub` Identifiers** — `sha256(userId:clientId)` so a user's `sub` cannot be correlated across different client apps
- **Token Rotation & Reuse Detection** — refresh tokens are hashed in MongoDB, rotated on every use, and if a revoked token is replayed, all refresh tokens for that `(user, client)` pair are revoked
- **Client Registry** — register OAuth clients with `app_name` and allowed `redirect_uris`
- **User Auth & Login UI** — built-in user registration/login (`/api/auth/*`) and a login page (`public/login.html`) used during `/oidc/authorize`

## Project Structure

```text
.
├── cert/                   # RSA keypair (private.pem is gitignored)
├── public/                 # Login UI for /oidc/authorize
├── scripts/
│   └── generate-keys.js    # Generates 2048-bit RSA keys in ./cert
├── src/
│   ├── app.js
│   ├── common/             # DB connection, error/response helpers, JWT & Joi middleware
│   └── module/
│       ├── auth/           # User accounts, login, email verification, password reset
│       ├── client/         # OAuth client registration & lookup
│       └── oidc/           # Authorize, token exchange, userinfo, discovery, JWKS, PKCE
├── docker-compose.yml      # Local MongoDB 8.0 on port 27019
├── env.example
└── server.js
```

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Generate RSA keys

`cert/private.pem` is ignored by git, so generate a fresh keypair locally before starting the server:

```bash
node scripts/generate-keys.js
```

### 3. Configure environment

Copy `env.example` to `.env` and fill in your values:

```env
PORT=4001
NODE_ENV=development
MONGODB_URI=mongodb://admin:password@localhost:27019/oidc?authSource=admin
JWT_ACCESS_SECRET=your_access_secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_refresh_secret
JWT_REFRESH_EXPIRES_IN=7d
OIDC_ISSUER=http://localhost:4001
```

### 4. Start MongoDB & run the server

```bash
docker compose up -d
npm run dev
```

Health check: `GET http://localhost:4001/health`

## Endpoints

### OIDC & Discovery

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/.well-known/openid-configuration` | OIDC discovery document |
| `GET` | `/.well-known/jwks.json` | Public RSA keys in JWK format |
| `GET` | `/oidc/authorize` | Authorization endpoint (redirects to `/login.html` if unauthenticated) |
| `POST` | `/oidc/token` | Exchange `authorization_code` or `refresh_token` for tokens |
| `GET` | `/oidc/userinfo` | Returns claims (`sub`, `email`, `name`) based on granted scopes |

Supported scopes: `openid`, `email`, `profile`.

### Client Registration

| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/api/client/register` | Register a new OAuth client (`app_name`, `redirect_uris`) |
| `GET` | `/api/client/:clientId` | Fetch client metadata |

### User Auth

| Method | Path | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Create a user account |
| `POST` | `/api/auth/login` | Authenticate user and receive access/refresh tokens |
| `GET` | `/api/auth/verify-email/:token` | Verify email address |
| `POST` | `/api/auth/refresh-token` | Refresh auth session token |
| `POST` | `/api/auth/forgot-password` | Request password reset |
| `PUT` | `/api/auth/reset-password/:token` | Reset password |
| `GET` | `/api/auth/me` | Get current user (protected) |
| `POST` | `/api/auth/logout` | Logout (protected) |
