import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:4000';
const EMAIL = __ENV.EMAIL || 'admin@school.com';
const PASSWORD = __ENV.PASSWORD || 'test@123';

export const options = {
  stages: [
    { duration: '2m', target: 100 },
    { duration: '2m', target: 200 },
    { duration: '2m', target: 400 },
    { duration: '2m', target: 600 },
    { duration: '2m', target: 800 },
    { duration: '2m', target: 1000 },
    { duration: '5m', target: 1000 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<5000'],
  },
};

export function setup() {
  const r = http.post(
    `${BASE}/api/auth/login`,
    JSON.stringify({ email: EMAIL, password: PASSWORD }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  if (r.status !== 200) throw new Error('Setup login failed: ' + r.body);
  return { token: r.json('token'), tenantId: r.json('user')?.tenantId };
}

export default function (data) {
  const h = { Authorization: `Bearer ${data.token}` };
  const urls = [
    '/api/students?page=1&limit=20',
    '/api/performance',
    '/api/dashboard',
  ];
  const url = urls[Math.floor(Math.random() * urls.length)];
  const res = http.get(`${BASE}${url}`, { headers: h });
  check(res, {
    'status 200': (r) => r.status === 200,
    'not 500': (r) => r.status !== 500,
    'under 10s': (r) => r.timings.duration < 10000,
  });
  sleep(Math.random() * 2);
}

export function handleSummary(data) {
  const p95 = data.metrics.http_req_duration
    ? data.metrics.http_req_duration.values['p(95)']
    : 'N/A';
  const maxVus = data.metrics.vus_max ? data.metrics.vus_max.value : 'N/A';
  const failed = data.metrics.http_req_failed ? data.metrics.http_req_failed.value : 'N/A';
  return {
    'stress-results.json': JSON.stringify(data),
    stdout: `Max VUs: ${maxVus} | Failed: ${failed} | p95: ${p95}ms`,
  };
}
