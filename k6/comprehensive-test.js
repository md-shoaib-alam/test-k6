import http from 'k6/http';
import { check, sleep, group } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:4000';
const PASSWORD = 'test@123';

export const options = {
  stages: [
    { duration: '2m', target: 100 }, // Initial ramp
    { duration: '3m', target: 300 }, // Mid-level load
    { duration: '5m', target: 500 }, // Peak Stress Test (500 VUs)
    { duration: '5m', target: 500 }, // Sustain peak
    { duration: '2m', target: 0 },   // Cool down
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000'], // 95% of requests must be under 2s at peak load
    http_req_failed: ['rate<0.05'],    // Allow up to 5% failure under extreme stress
  },
};

// Helper to get random number in range
function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export default function () {
  // 1. Pick a random role and user
  const roles = ['student', 'parent', 'teacher', 'staff', 'admin'];
  const role = roles[Math.floor(Math.random() * roles.length)];
  let email = '';
  
  if (role === 'student') email = `student${String(getRandomInt(1, 400)).padStart(3, '0')}@school.com`;
  else if (role === 'parent') email = `parent${String(getRandomInt(1, 400)).padStart(3, '0')}@school.com`;
  else if (role === 'teacher') email = `teacher${String(getRandomInt(1, 40)).padStart(3, '0')}@school.com`;
  else if (role === 'staff') email = `staff${String(getRandomInt(1, 10)).padStart(3, '0')}@school.com`;
  else email = 'admin@school.com';

  // 2. Login
  const loginRes = http.post(
    `${BASE}/api/auth/login`,
    JSON.stringify({ email: email, password: PASSWORD }),
    { headers: { 'Content-Type': 'application/json' } }
  );

  const loginCheck = check(loginRes, {
    [`${role} login successful`]: (r) => r.status === 200,
  });

  if (!loginCheck) return;

  const token = loginRes.json().token;
  const h = { Authorization: `Bearer ${token}` };

  // 3. Perform Role-Based Actions
  group(`${role} actions`, () => {
    // All users check their profile
    const me = http.get(`${BASE}/api/auth/me`, { headers: h });
    check(me, { 'profile ok': (r) => r.status === 200 });

    if (role === 'student') {
      http.get(`${BASE}/api/dashboard`, { headers: h });
      http.get(`${BASE}/api/grades`, { headers: h });
      http.get(`${BASE}/api/attendance`, { headers: h });
    } 
    else if (role === 'parent') {
      http.get(`${BASE}/api/students`, { headers: h }); // View their children
      http.get(`${BASE}/api/fees`, { headers: h });
    }
    else if (role === 'teacher') {
      http.get(`${BASE}/api/attendance`, { headers: h });
      http.get(`${BASE}/api/classes`, { headers: h });
      // GraphQL query for their assigned subjects
      http.post(`${BASE}/api/graphql`, JSON.stringify({
        query: 'query{subjects(tenantId:"demo-academy"){subjects{id name}}}'
      }), { headers: { ...h, 'Content-Type': 'application/json' } });
    }
    else {
      // Admin/Staff actions
      http.get(`${BASE}/api/dashboard`, { headers: h });
      http.get(`${BASE}/api/students?page=1&limit=50`, { headers: h });
      http.get(`${BASE}/api/teachers`, { headers: h });
    }
  });

  sleep(getRandomInt(1, 3)); // Random sleep between 1-3 seconds
}
