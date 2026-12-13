/**
 * Redis client — uses real ioredis when REDIS_URL is set,
 * otherwise falls back to an in-memory mock so the server
 * runs with zero external dependencies in development.
 */
import { logger } from './logger';

function createClient() {
  const url = process.env.REDIS_URL;

  if (!url) {
    logger.info('REDIS_URL not set — using in-memory Redis mock');
    // ioredis-mock is a drop-in replacement with the same API
    const RedisMock = require('ioredis-mock');
    return new RedisMock();
  }

  const Redis = require('ioredis');
  const client = new Redis(url, {
    retryStrategy: (times: number) => Math.min(times * 50, 2000),
    maxRetriesPerRequest: 3,
  });
  client.on('connect', () => logger.info('Redis connected'));
  client.on('error', (err: Error) => logger.error('Redis error:', err.message));
  return client;
}

const redis = createClient();
export default redis;
