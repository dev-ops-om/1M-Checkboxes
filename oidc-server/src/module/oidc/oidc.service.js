import crypto from 'node:crypto';
import ApiError from '../../common/utils/ApiError.js';
import { generateIdToken, hashToken } from '../../common/utils/jwt.utils.js';
import User from '../auth/auth.model.js';
import { getClient, getClientWithSecret } from '../client/client.service.js';
import AuthCode from './models/authCode.model.js';
import AccessToken from './models/accessToken.model.js';
import { RefreshToken } from './models/refreshToken.model.js';
import { buildRedirect } from './utils/buildRedirect.js';
import { verifyPKCE } from './utils/pkce.js';
import { buildJWKS } from './utils/jwks.js';

const VALID_SCOPES = ['openid', 'email', 'profile'];

export const discovery = () => {
  const issuer = process.env.OIDC_ISSUER;
  return {
    issuer,
    authorization_endpoint: `${issuer}/oidc/authorize`,
    token_endpoint: `${issuer}/oidc/token`,
    userinfo_endpoint: `${issuer}/oidc/userinfo`,
    jwks_uri: `${issuer}/.well-known/jwks.json`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    id_token_signing_alg_values_supported: ['RS256'],
    scopes_supported: VALID_SCOPES,
    subject_types_supported: ['pairwise'],
    token_endpoint_auth_methods_supported: ['client_secret_post'],
  };
};

export const getJWKS = async () => {
  return await buildJWKS();
};



export const authorize = async ({
  user,
  client_id,
  redirect_uri,
  scope,
  state,
  nonce,
  code_challenge,
  code_challenge_method,
}) => {

  const client = await getClient(client_id);
  
  if (!client.redirect_uris.includes(redirect_uri)) {
    throw ApiError.badRequest('Invalid redirect_uri for this client');
  }
  
  const requestedScopes = scope.split(' ').filter(Boolean);
  if (!requestedScopes.includes('openid')) {
    return buildRedirect(redirect_uri, {
      error: 'invalid_scope',
      error_description: 'openid scope is required',
      state,
    });
  }
  const invalidScope = requestedScopes.find((s) => !VALID_SCOPES.includes(s));
  if (invalidScope) {
    return buildRedirect(redirect_uri, {
      error: 'invalid_scope',
      error_description: `Unsupported scope: ${invalidScope}`,
      state,
    });
  }

  if (code_challenge_method !== 'S256') {
    return buildRedirect(redirect_uri, {
      error: 'invalid_request',
      error_description: 'Only S256 code_challenge_method is supported',
      state,
    });
  }
  
  const code = crypto.randomBytes(32).toString('hex');
  await AuthCode.create({
    code,
    user_id: user._id,
    client_id,
    redirect_uri,
    scope: requestedScopes.join(' '),
    nonce,
    code_challenge,
    code_challenge_method: 'S256',
    expires_at: new Date(Date.now() + 5 * 60 * 1000),
    is_used: false,
  });
 
  return buildRedirect(redirect_uri, { code, state });
};


export const exchangeCode = async ({
  code,
  client_id,
  client_secret,
  redirect_uri,
  code_verifier,
}) => {
  
  const client = await getClientWithSecret(client_id);
  if (client.client_secret !== client_secret) {
    throw ApiError.unauthorized('Invalid client credentials');
  }
  
  const codeDoc = await AuthCode.findOneAndUpdate(
    { code, is_used: false },
    { is_used: true },
    { new: true }
  );
  if (!codeDoc) {
    throw ApiError.badRequest('Invalid or already used authorization code');
  }


  
  if (codeDoc.expires_at < new Date()) {
    throw ApiError.badRequest('Authorization code has expired');
  }
  if (codeDoc.client_id !== client_id) {
    throw ApiError.badRequest('Authorization code does not belong to this client');
  }
  if (codeDoc.redirect_uri !== redirect_uri) {
    throw ApiError.badRequest('redirect_uri mismatch');
  }


  
  if (!verifyPKCE(code_verifier, codeDoc.code_challenge)) {
    throw ApiError.badRequest('PKCE verification failed');
  }


  const user = await User.findById(codeDoc.user_id);
  if (!user) throw ApiError.notFound('User not found');
 

  const access_token = crypto.randomBytes(32).toString('hex');
  const refresh_token = crypto.randomBytes(48).toString('hex');

  await AccessToken.create({
    token_hash: hashToken(access_token),
    user_id: user._id,
    client_id,
    scope: codeDoc.scope,
    expires_at: new Date(Date.now() + 3600 * 1000), // 1 hour
  });
  await RefreshToken.create({
    token_hash: hashToken(refresh_token),
    user_id: user._id,
    client_id,
    scope: codeDoc.scope,
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    is_revoked: false,
  });
 

  const scopes = codeDoc.scope.split(' ');
  const id_token = await generateIdToken({
    user,
    clientId: client_id,
    scopes,
    nonce: codeDoc.nonce,
  });
  return {
    access_token,
    refresh_token,
    id_token,
    token_type: 'Bearer',
    expires_in: 3600,
    scope: codeDoc.scope,
  };
};




export const refreshAccessToken = async ({
  refresh_token,
  client_id,
  client_secret,
}) => {
  const client = await getClientWithSecret(client_id);
  if (client.client_secret !== client_secret) {
    throw ApiError.unauthorized('Invalid client credentials');
  }
  const tokenDoc = await RefreshToken.findOne({
    token_hash: hashToken(refresh_token),
  });
  if (!tokenDoc) {
    throw ApiError.unauthorized('Invalid refresh token');
  }
  


  if (tokenDoc.is_revoked) {
    await RefreshToken.updateMany(
      { user_id: tokenDoc.user_id, client_id },
      { is_revoked: true }
    );
    throw ApiError.unauthorized('Refresh token reuse detected. Please log in again.');
  }
  if (tokenDoc.expires_at < new Date()) {
    throw ApiError.unauthorized('Refresh token expired');
  }
  if (tokenDoc.client_id !== client_id) {
    throw ApiError.unauthorized('Refresh token does not belong to this client');
  }
  // Rotate: revoke old refresh token & issue a new pair
  tokenDoc.is_revoked = true;
  await tokenDoc.save();
  const new_access_token = crypto.randomBytes(32).toString('hex');
  const new_refresh_token = crypto.randomBytes(48).toString('hex');
  await AccessToken.create({
    token_hash: hashToken(new_access_token),
    user_id: tokenDoc.user_id,
    client_id,
    scope: tokenDoc.scope,
    expires_at: new Date(Date.now() + 3600 * 1000),
  });
  await RefreshToken.create({
    token_hash: hashToken(new_refresh_token),
    user_id: tokenDoc.user_id,
    client_id,
    scope: tokenDoc.scope,
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    is_revoked: false,
  });
  return {
    access_token: new_access_token,
    refresh_token: new_refresh_token,
    token_type: 'Bearer',
    expires_in: 3600,
    scope: tokenDoc.scope,
  };
};




export const getUserInfo = async (rawAccessToken) => {
  const tokenDoc = await AccessToken.findOne({
    token_hash: hashToken(rawAccessToken),
  });
  if (!tokenDoc || tokenDoc.expires_at < new Date()) {
    throw ApiError.unauthorized('Invalid or expired access token');
  }
  const user = await User.findById(tokenDoc.user_id);
  if (!user) throw ApiError.notFound('User not found');
  const scopes = tokenDoc.scope.split(' ');
  if (!scopes.includes('openid')) {
    throw ApiError.forbidden('openid scope is required');
  }
  
  const sub = crypto
    .createHash('sha256')
    .update(`${user._id.toString()}:${tokenDoc.client_id}`)
    .digest('hex');
  const claims = { sub };
  if (scopes.includes('email')) {
    claims.email = user.email;
    claims.email_verified = user.isVerified;
  }
  if (scopes.includes('profile')) {
    claims.name = user.name;
  }
  return claims;
};