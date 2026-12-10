import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { SignJWT, importPKCS8, importSPKI } from 'jose';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
// Read PEM files as raw strings from cert/ folder
const PRIVATE_KEY_PEM = readFileSync(resolve(__dirname, '../../../cert/private.pem'), 'utf-8');
const PUBLIC_KEY_PEM  = readFileSync(resolve(__dirname, '../../../cert/public.pem'),  'utf-8');


// Convert PEM strings into CryptoKey objects that 'jose' can use
export const rsaPrivateKey = await importPKCS8(PRIVATE_KEY_PEM, 'RS256');
export const rsaPublicKey  = await importSPKI(PUBLIC_KEY_PEM,   'RS256');

export { PUBLIC_KEY_PEM };

export const generateAccessToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  });
};
export const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
};

export const generateRefreshToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  });
};
export const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

export const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};
export const generateResetToken = () => {
  const rawToken    = crypto.randomBytes(32).toString('hex');
  const hashedToken = hashToken(rawToken);
  return { rawToken, hashedToken };
};

export const generateIdToken = async ({ user, clientId, scopes, nonce }) => {
  const issuer = process.env.OIDC_ISSUER;
    const claims = {};

    claims.sub = crypto
    .createHash('sha256')
    .update(`${user._id.toString()}:${clientId}`)
    .digest('hex');
  if (scopes.includes('email')) {
    claims.email          = user.email;
    claims.email_verified = user.isVerified;
  }
  if (scopes.includes('profile')) {
    claims.name = user.name;
  }

    if (nonce) claims.nonce = nonce;
  return await new SignJWT(claims)
    .setProtectedHeader({ alg: 'RS256', kid: 'oidc-key-v1' })
    .setIssuer(issuer)           // iss — who issued this token (your server URL)
    .setAudience(clientId)       // aud — who this token is for (the requesting app)
    .setIssuedAt()               // iat — timestamp of now (auto-set by jose)
    .setExpirationTime('1h')     // exp — expires in 1 hour
    .setJti(crypto.randomUUID()) // jti — unique ID per token (enables revocation lists)
    .sign(rsaPrivateKey);        // Sign with RSA-2048 private key → RS256 algorithm
};
