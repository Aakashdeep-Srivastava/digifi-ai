#!/usr/bin/env bash
# Digifi AI smoke test (PRD Section 6). Run after every deploy.
# Usage: BASE=https://digifi-ai.vercel.app bash scripts/smoke.sh
set -u
BASE="${BASE:-https://digifi-ai.vercel.app}"
fail=0

check_200() {
  local path="$1"
  local code
  code=$(curl -s -o /dev/null -m 15 -w "%{http_code}" "$BASE$path")
  if [ "$code" = "200" ]; then echo "  OK   200  $path"; else echo "  FAIL $code  $path"; fail=1; fi
}

echo "== Frozen routes (SPA → 200) =="
for p in / /platform /freight /freight/scenario /twin /twin/scenario /demo; do check_200 "$p"; done

echo "== Platform health =="
h=$(curl -s -m 15 "$BASE/api/v2/platform/health")
echo "  $h"
echo "$h" | grep -q '"status"' || { echo "  FAIL health missing status"; fail=1; }

echo "== Simulate endpoints (200 + summary + dashboard) =="
for app in freight twin; do
  r=$(curl -s -m 40 -X POST "$BASE/api/v2/$app/simulate" -H 'Content-Type: application/json' -d '{}')
  echo "$r" | grep -q '"summary"' && echo "$r" | grep -q '"dashboard"' \
    && echo "  OK   $app simulate → summary + dashboard" \
    || { echo "  FAIL $app simulate payload"; fail=1; }
done

echo "== Result =="
if [ "$fail" = "0" ]; then echo "  ALL PASSED"; else echo "  FAILURES PRESENT"; fi
exit $fail
