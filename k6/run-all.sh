#!/bin/bash
set -e

BASE_URL=${BASE_URL:-http://localhost:4000}
EMAIL=${EMAIL:-admin@school.com}
PASSWORD=${PASSWORD:-test@123}
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "═══════════════════════════════════════"
echo "  K6 Test Suite - School SaaS API"
echo "  Target: $BASE_URL"
echo "═══════════════════════════════════════"
echo ""

cd "$SCRIPT_DIR"

echo "[1/5] Smoke Test (verify all endpoints)..."
k6 run -e BASE_URL=$BASE_URL -e EMAIL=$EMAIL -e PASSWORD=$PASSWORD smoke-test.js
echo ""

echo "[2/5] Load Test (50-200 VUs sustained)..."
k6 run -e BASE_URL=$BASE_URL -e EMAIL=$EMAIL -e PASSWORD=$PASSWORD load-test.js
echo ""

echo "[3/5] GraphQL Test (100 VUs)..."
k6 run -e BASE_URL=$BASE_URL -e EMAIL=$EMAIL -e PASSWORD=$PASSWORD graphql-test.js
echo ""

echo "[4/5] Stress Test (ramp to 1000 VUs)..."
k6 run -e BASE_URL=$BASE_URL -e EMAIL=$EMAIL -e PASSWORD=$PASSWORD stress-test.js
echo ""

echo "[5/5] Login Burst (find bcrypt limit)..."
k6 run -e BASE_URL=$BASE_URL -e PASSWORD=$PASSWORD login-burst.js
echo ""

echo "═══════════════════════════════════════"
echo "  All tests complete!"
echo "═══════════════════════════════════════"
