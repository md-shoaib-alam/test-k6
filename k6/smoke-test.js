import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:4000';
const EMAIL = __ENV.EMAIL || 'admin@school.com';
const PASSWORD = __ENV.PASSWORD || 'test@123';

export const options = {
  vus: 1,
  iterations: 1,
};

export default function () {
  // 1. Health
  const health = http.get(`${BASE}/health`);
  check(health, {
    'health status 200': (r) => r.status === 200,
    'health ok': (r) => r.json('status') === 'ok',
  });

  // 2. Login
  const loginRes = http.post(
    `${BASE}/api/auth/login`,
    JSON.stringify({ email: EMAIL, password: PASSWORD }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(loginRes, {
    'login status 200': (r) => r.status === 200,
    'login returns token': (r) => r.json('token') !== undefined,
  });

  const token = loginRes.json('token');
  if (!token) {
    console.error('Login failed - stopping smoke test');
    return;
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  // 3. Auth'd endpoints
  const endpoints = [
    '/api/auth/me',
    '/api/students?page=1&limit=10',
    '/api/teachers?page=1&limit=10',
    '/api/classes',
    '/api/dashboard',
    '/api/attendance?date=2024-04-01',
    '/api/fees',
    '/api/notices',
    '/api/events',
    '/api/grades',
    '/api/subjects',
    '/api/timetable',
    '/api/assignments',
    '/api/performance',
  ];

  for (const ep of endpoints) {
    const res = http.get(`${BASE}${ep}`, { headers });
    check(res, {
      [`${ep} status 200`]: (r) => r.status === 200,
      [`${ep} response < 3s`]: (r) => r.timings.duration < 3000,
    });
    sleep(0.05);
  }

  // 4. Tenant resolve (no auth)
  const tenant = http.get(`${BASE}/api/tenants/resolve/demo-academy`);
  check(tenant, {
    'tenant resolve 200': (r) => r.status === 200,
  });

  // 5. GraphQL
  const gql = http.post(
    `${BASE}/api/graphql`,
    JSON.stringify({
      query: 'query{classes(tenantId:"demo-academy"){classes{id name section}}}',
    }),
    { headers }
  );
  check(gql, {
    'graphql status 200': (r) => r.status === 200,
    'graphql no errors': (r) => r.json('errors') === undefined,
  });

  console.log('✅ Smoke test passed');
}
