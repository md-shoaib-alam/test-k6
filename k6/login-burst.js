import http from 'k6/http';
import { check } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:4000';
const PASSWORD = __ENV.PASSWORD || 'test@123';

const accounts = [
  'admin@school.com',
  'teacher001@school.com', 'teacher005@school.com', 'teacher010@school.com',
  'teacher015@school.com', 'teacher020@school.com',
  'parent001@school.com', 'parent010@school.com', 'parent020@school.com',
  'parent030@school.com',
  'student001@school.com', 'student050@school.com', 'student100@school.com',
  'student150@school.com', 'student200@school.com',
  'staff001@school.com', 'staff003@school.com', 'staff005@school.com',
];

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '30s', target: 50 },
    { duration: '30s', target: 100 },
    { duration: '30s', target: 200 },
    { duration: '1m', target: 0 },
  ],
};

export default function () {
  const email = accounts[Math.floor(Math.random() * accounts.length)];
  const res = http.post(
    `${BASE}/api/auth/login`,
    JSON.stringify({ email, password: PASSWORD }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  check(res, {
    'login 200': (r) => r.status === 200,
    'login fast': (r) => r.timings.duration < 3000,
  });
}
