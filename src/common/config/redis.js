import Redis from 'ioredis';
import { env } from './env.js';

function createRedisClient(name) {
  const options = { maxRetriesPerRequest: null };
  const client = env.redisUrl
    ? new Redis(env.redisUrl, options)
    : new Redis({ host: env.redisHost, port: env.redisPort, ...options });

  client.on('connect', () => {
    console.log(`[Redis:${name}] Connected`);
  });

  client.on('error', (err) => {
    console.error(`[Redis:${name}] Error:`, err.message);
  });

  return client;
}

export const redis = createRedisClient('main');
export const publisher = createRedisClient('pub');
export const subscriber = createRedisClient('sub');