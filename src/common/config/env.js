import dotenv from 'dotenv';
dotenv.config();

export const env = {

    port: Number(process.env.PORT) || 8900,
    nodeEnv: process.env.NODE_ENV || 'development',
    redisHost: process.env.REDIS_HOST || '127.0.0.1',
      redisUrl: process.env.REDIS_URL || '',
    redisPort: Number(process.env.REDIS_PORT) || 6379,
    totalCheckboxes: Number(process.env.TOTAL_CHECKBOXES) || 1_000_000,
    oidcIssuer: process.env.OIDC_ISSUER || 'http://localhost:4001',
    oidcClientId: process.env.OIDC_CLIENT_ID || '',
    oidcClientSecret: process.env.OIDC_CLIENT_SECRET || '',
    oidcRedirectUri: process.env.OIDC_REDIRECT_URI || 'http://localhost:8900/api/auth/callback',
    sessionSecret: process.env.SESSION_SECRET || 'dev_session_secret',
};
