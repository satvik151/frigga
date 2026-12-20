#!/usr/bin/env bash
set -u

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

API_URL="${API_URL:-http://localhost:5000}"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
OUT_DIR="docs/verification"
OUT_FILE="$OUT_DIR/run-$STAMP.txt"
mkdir -p "$OUT_DIR"

{
  echo "=========================================="
  echo "SpendWise Candidate Verification Run"
  echo "Timestamp (UTC): $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "Commit: $(git rev-parse HEAD)"
  echo "API URL: $API_URL"
  echo "=========================================="
  echo ""

  echo "--- 1. Checkpoint 1: Auth Flow (curl) ---"
  TEST_EMAIL="verify-${STAMP}@example.com"

  echo "[1a] POST /api/auth/register (expect 201)"
  REG_RESP="$(curl -s -w "\nHTTP_STATUS:%{http_code}" -X POST "$API_URL/api/auth/register" \
    -H "Content-Type: application/json" \
    -d "{\"name\":\"Verify User\",\"email\":\"$TEST_EMAIL\",\"password\":\"Password123!\"}")"
  echo "$REG_RESP"
  echo ""

  echo "[1b] POST /api/auth/login valid (expect 200)"
  LOGIN_RESP="$(curl -s -w "\nHTTP_STATUS:%{http_code}" -X POST "$API_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"Password123!\"}")"
  echo "$LOGIN_RESP"
  TOKEN="$(printf '%s' "$LOGIN_RESP" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')"
  echo ""

  echo "[1c] POST /api/auth/login wrong password (expect 401)"
  curl -s -w "\nHTTP_STATUS:%{http_code}\n" -X POST "$API_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"wrong\"}"
  echo ""

  echo "[1d] GET /api/auth/me with token (expect 200)"
  curl -s -w "\nHTTP_STATUS:%{http_code}\n" "$API_URL/api/auth/me" \
    -H "Authorization: Bearer $TOKEN"
  echo ""

  echo "[1e] GET /api/auth/me without token (expect 401)"
  curl -s -w "\nHTTP_STATUS:%{http_code}\n" "$API_URL/api/auth/me"
  echo ""

  echo "--- 2. Checkpoint 2: Expense References (rg / grep) ---"
  if command -v rg >/dev/null 2>&1; then
    echo "[2a] Matches for 'Expense':"
    rg -n "Expense" server/src server/tests || true
    echo "[2b] Matches for 'paymentMethod':"
    rg -n "paymentMethod" server/src server/tests || true
  else
    echo "[2a] Matches for 'Expense':"
    grep -rn "Expense" server/src server/tests || true
    echo "[2b] Matches for 'paymentMethod':"
    grep -rn "paymentMethod" server/src server/tests || true
  fi
  echo ""

  echo "--- 3. Git History (git log --oneline) ---"
  git log --oneline
  echo ""

  echo "--- 4. Server Tests, Lint, and Format Check ---"
  (cd server && npm test && npm run lint && npm run format:check)
  echo ""

  echo "--- 5. Client Tests, Lint, and Format Check ---"
  (cd client && npm test && npm run lint && npm run format:check)
  echo ""

  echo "=========================================="
  echo "Completed at (UTC): $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "=========================================="
} 2>&1 | tee "$OUT_FILE"

echo "Saved verification output to $OUT_FILE"
