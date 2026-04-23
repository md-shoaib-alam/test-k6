import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:4000';
const EMAIL = __ENV.EMAIL || 'admin@school.com';
const PASSWORD = __ENV.PASSWORD || 'test@123';

export const options = {
  stages: [
    { duration: '2m', target: 50 },
    { duration: '5m', target: 100 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<3000'],
    http_req_failed: ['rate<0.05'],
  },
};

export function setup() {
  const r = http.post(
    `${BASE}/api/auth/login`,
    JSON.stringify({ email: EMAIL, password: PASSWORD }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  return { token: r.json('token'), tenantId: r.json('user')?.tenantId };
}

const QUERIES = [
  'query{classes(tenantId:"TENANT"){classes{id name section}}}',
  'query{students(tenantId:"TENANT"){students{id name}}}',
  'query{dashboard(tenantId:"TENANT"){summary{totalStudents totalTeachers}}}',
];

export default function (data) {
  const h = { Authorization: `Bearer ${data.token}`, 'Content-Type': 'application/json' };
  const q = QUERIES[Math.floor(Math.random() * QUERIES.length)].replace(
    /TENANT/g,
    data.tenantId || 'demo-academy'
  );
  const res = http.post(
    `${BASE}/api/graphql`,
    JSON.stringify({ query: q }),
    { headers: h }
  );
  check(res, {
    'gql 200': (r) => r.status === 200,
    'gql no error': (r) => !r.json('errors'),
  });
  sleep(0.5);
}
