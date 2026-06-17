/**
 * k6 Load Test — CheapTop API
 * Target: 100 concurrent users, 5 minutes
 * Success criteria: p95 < 500ms, error rate < 1%
 *
 * Run: k6 run test/performance/load.js -e BASE_URL=http://localhost:3001
 */
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const errorRate = new Rate('errors');
const apiLatency = new Trend('api_latency', true);

export const options = {
  stages: [
    { duration: '1m', target: 20 },   // ramp up
    { duration: '3m', target: 100 },  // sustained load
    { duration: '1m', target: 0 },    // ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    errors: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';

export default function () {
  // Health check
  const health = http.get(`${BASE_URL}/health`);
  check(health, { 'health status 200': (r) => r.status === 200 });
  errorRate.add(health.status !== 200);
  apiLatency.add(health.timings.duration);

  // Games list
  const games = http.get(`${BASE_URL}/api/v1/games`);
  check(games, { 'games status 200': (r) => r.status === 200 });
  errorRate.add(games.status !== 200);

  sleep(1);
}
