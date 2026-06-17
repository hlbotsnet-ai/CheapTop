/**
 * k6 Spike Test — CheapTop API
 * Simulate sudden traffic spike (e.g., flash sale event).
 *
 * Run: k6 run test/performance/spike.js -e BASE_URL=http://localhost:3001
 */
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 10 },   // baseline
    { duration: '1m',  target: 10 },
    { duration: '10s', target: 1400 }, // spike!
    { duration: '3m',  target: 1400 },
    { duration: '10s', target: 10 },   // recovery
    { duration: '3m',  target: 10 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.10'],   // 10% allowed during spike
    http_req_duration: ['p(95)<2000'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';

export default function () {
  const res = http.get(`${BASE_URL}/health`);
  check(res, { 'not server error': (r) => r.status < 500 });
  sleep(0.3);
}
