import 'dotenv/config';
import { Injectable } from '@nestjs/common';
import { HealthIndicator, HealthIndicatorResult } from '@nestjs/terminus';
import { Pool } from 'pg';

@Injectable()
export class PgHealthIndicator extends HealthIndicator {
  private readonly pool: Pool;

  constructor() {
    super();
    this.pool = new Pool({ connectionString: process.env.DATABASE_URL });
  }

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    try {
      const client = await this.pool.connect();
      await client.query('SELECT 1');
      client.release();
      return this.getStatus(key, true);
    } catch (err) {
      return this.getStatus(key, false, { message: (err as Error).message });
    }
  }
}
