#!/usr/bin/env bash
# Builds against the local mock Supabase and runs the admin/CMS integration test.
set -e
cd "$(dirname "$0")/.."
node tests/mock_supabase.mjs & MOCK=$!
VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=test-anon-key npx vite build --outDir dist-mock --emptyOutDir >/dev/null
(cd dist-mock && python3 -m http.server 4174 >/dev/null 2>&1) & WEB=$!
sleep 1.5
python3 tests/admin_e2e.py; RC=$?
kill $MOCK $WEB 2>/dev/null || true
exit $RC
