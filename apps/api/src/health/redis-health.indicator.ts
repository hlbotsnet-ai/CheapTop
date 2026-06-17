import { Injectable } from '@nestjs/common';
import { HealthIndicator, HealthIndicatorResult } from '@nestjs/terminus';
import Redis from 'ioredis';

@Injectable()
export class RedisHealthIndicator extends HealthIndicator {
  private readonly redis: Redis;

  constructor() {
    super();
    this.redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');
    // Prevent unhandled error crash on startup if Redis unavailable
    this.redis.on('error', () => {});
  }

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    try {
      const pong = await this.redis.ping();
      return this.getStatus(key, pong === 'PONG');
    } catch (err) {
      return this.getStatus(key, false, { message: (err as Error).message });
    }
  }
}
