/**
 * k6 Stress Test — CheapTop API
 * Push beyond normal capacity to find breaking point.
 *
 * Run: k6 run test/performance/stress.js -e BASE_URL=http://localhost:3001
 */
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '2m', target: 100 },
    { duration: '5m', target: 500 },
    { duration: '2m', target: 1000 },
    { duration: '5m', target: 1000 }, // breaking point
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],   // < 5% errors even under stress
    http_req_duration: ['p(99)<1500'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';

export default function () {
  const res = http.get(`${BASE_URL}/health`);
  check(res, { 'status not 5xx': (r) => r.status < 500 });
  sleep(0.5);
}
