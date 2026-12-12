import ApiError from '../utils/ApiError.js';
import { checkRateLimit } from '../services/rateLimit/rateLimit.service.js';

export function createRateLimiter({ maxRequests = 60, windowSeconds = 60, prefix = 'http' } = {}) {
  return async (req, res, next) => {
    try {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const key = `rl:${prefix}:ip:${ip}`;

      const result = await checkRateLimit(key, maxRequests, windowSeconds);

      res.setHeader('X-RateLimit-Limit', result.limit);
      res.setHeader('X-RateLimit-Remaining', result.remaining);

      if (!result.allowed) {
        res.setHeader('Retry-After', result.retryAfterSeconds);
        throw ApiError.tooManyRequests(
          `Rate limit exceeded. Try again in ${result.retryAfterSeconds}s`
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}