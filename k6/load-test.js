import http from 'k6/http';
import { check, sleep, group } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:4000';
const EMAIL = __ENV.EMAIL || 'admin@school.com';
const PASSWORD = __ENV.PASSWORD || 'test@123';

export const options = {
  stages: [
    { duration: '2m', target: 50 },
    { duration: '5m', target: 50 },
    { duration: '2m', target: 100 },
    { duration: '5m', target: 100 },
    { duration: '2m', target: 200 },
    { duration: '5m', target: 200 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000'],
    http_req_failed: ['rate<0.05'],
  },
};

export function setup() {
  const r = http.post(
    `${BASE}/api/auth/login`,
    JSON.stringify({ email: EMAIL, password: PASSWORD }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  if (r.status !== 200) throw new Error('Login failed in setup: ' + r.body);
  const body = r.json();
  return { token: body.token, tenantId: body.user?.tenantId };
}

export default function (data) {
  if (!data.token) return;
  const h = { Authorization: `Bearer ${data.token}` };
  const rand = Math.random();

  group('api', () => {
    if (rand < 0.30) {
      const res = http.get(`${BASE}/api/students?page=1&limit=20`, { headers: h });
      check(res, { 'students ok': (r) => r.status === 200 });
    } else if (rand < 0.50) {
      const res = http.get(`${BASE}/api/dashboard`, { headers: h });
      check(res, { 'dashboard ok': (r) => r.status === 200 });
    } else if (rand < 0.65) {
      const res = http.get(`${BASE}/api/classes`, { headers: h });
      check(res, { 'classes ok': (r) => r.status === 200 });
    } else if (rand < 0.75) {
      const res = http.get(`${BASE}/api/attendance?date=2024-04-01`, { headers: h });
      check(res, { 'attendance ok': (r) => r.status === 200 });
    } else if (rand < 0.85) {
      const res = http.get(`${BASE}/api/auth/me`, { headers: h });
      check(res, { 'me ok': (r) => r.status === 200 });
    } else if (rand < 0.90) {
      const res = http.get(`${BASE}/api/performance`, { headers: h });
      check(res, { 'perf ok': (r) => r.status === 200 });
    } else if (rand < 0.95) {
      const res = http.post(
        `${BASE}/api/graphql`,
        JSON.stringify({
          query: 'query{classes(tenantId:"demo-academy"){classes{id name}}}',
        }),
        { headers: { ...h, 'Content-Type': 'application/json' } }
      );
      check(res, { 'gql ok': (r) => r.status === 200 });
    } else {
      const res = http.get(`${BASE}/health`);
      check(res, { 'health ok': (r) => r.status === 200 });
    }
  });

  sleep(1);
}
