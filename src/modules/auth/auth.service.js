import crypto from 'node:crypto';
import { redis } from '../../common/config/redis.js';
import { env } from '../../common/config/env.js';
import ApiError from '../../common/utils/ApiError.js';

const STATE_PREFIX = 'oidc:state:';

function base64UrlEncode(buffer) {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function createLoginUrl() {
  if (!env.oidcClientId || !env.oidcClientSecret) {
    throw ApiError.badRequest('OIDC_CLIENT_ID and OIDC_CLIENT_SECRET are not configured');
  }

  const state = crypto.randomBytes(16).toString('hex');
  const nonce = crypto.randomBytes(16).toString('hex');
  const codeVerifier = base64UrlEncode(crypto.randomBytes(32));
  const codeChallenge = base64UrlEncode(
    crypto.createHash('sha256').update(codeVerifier).digest()
  );

  // Store PKCE verifier in Redis for 5 minutes
  await redis.set(
    `${STATE_PREFIX}${state}`,
    JSON.stringify({ codeVerifier, nonce }),
    'EX',
    900,
  );

  const params = new URLSearchParams({
    client_id: env.oidcClientId,
    redirect_uri: env.oidcRedirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });

  return `${env.oidcIssuer}/oidc/authorize?${params.toString()}`;
}

export async function handleCallback({ code, state }) {
  if (!code || !state) {
    throw ApiError.badRequest('Missing code or state');
  }

  const savedRaw = await redis.get(`${STATE_PREFIX}${state}`);
  if (!savedRaw) {
    throw ApiError.unauthorized('Invalid or expired OIDC state');
  }
  await redis.del(`${STATE_PREFIX}${state}`); // single-use state

  const { codeVerifier } = JSON.parse(savedRaw);

  // Exchange authorization code for tokens
  const tokenRes = await fetch(`${env.oidcIssuer}/oidc/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      code,
      redirect_uri: env.oidcRedirectUri,
      code_verifier: codeVerifier,
      client_id: env.oidcClientId,
      client_secret: env.oidcClientSecret,
    }),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok) {
    throw ApiError.unauthorized(tokenData.message || 'OIDC token exchange failed');
  }

  // Fetch user profile from /oidc/userinfo
  const userRes = await fetch(`${env.oidcIssuer}/oidc/userinfo`, {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  const userInfo = await userRes.json();
  if (!userRes.ok) {
    throw ApiError.unauthorized('Failed to fetch OIDC userinfo');
  }

  return {
    id: userInfo.sub,
    name: userInfo.name || userInfo.email || 'User',
    email: userInfo.email || null,
  };
}

// Sign a lightweight session token with HMAC-SHA256 (no external JWT package needed)
export function signSessionToken(user) {
  const payload = {
    ...user,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
  };
  const encoded = base64UrlEncode(Buffer.from(JSON.stringify(payload)));
  const sig = base64UrlEncode(
    crypto.createHmac('sha256', env.sessionSecret).update(encoded).digest()
  );
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null;

  const [encoded, sig] = token.split('.');
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', env.sessionSecret).update(encoded).digest()
  );

  if (sig !== expectedSig) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return { id: payload.id, name: payload.name, email: payload.email };
  } catch {
    return null;
  }
}