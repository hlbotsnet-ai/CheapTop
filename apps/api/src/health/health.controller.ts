import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  HealthCheckResult,
  HealthIndicator,
  HealthIndicatorResult,
} from '@nestjs/terminus';
import { PgHealthIndicator } from './pg-health.indicator';
import { RedisHealthIndicator } from './redis-health.indicator';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly pgIndicator: PgHealthIndicator,
    private readonly redisIndicator: RedisHealthIndicator,
  ) {}

  /** GET /health — full check */
  @Get()
  @HealthCheck()
  check(): Promise<HealthCheckResult> {
    return this.health.check([
      () => this.pgIndicator.isHealthy('database'),
      () => this.redisIndicator.isHealthy('redis'),
    ]);
  }

  /** GET /health/db */
  @Get('db')
  @HealthCheck()
  checkDb(): Promise<HealthCheckResult> {
    return this.health.check([() => this.pgIndicator.isHealthy('database')]);
  }

  /** GET /health/redis */
  @Get('redis')
  @HealthCheck()
  checkRedis(): Promise<HealthCheckResult> {
    return this.health.check([() => this.redisIndicator.isHealthy('redis')]);
  }
}
