#!/usr/bin/env bash
# The gate before ANY push: the same checks CI runs, in the same order, stopping at the first problem.
#   pnpm prepush
# It exists because a push once went out with a test that was never run (only the folders touched were), and CI failed. A push is allowed only after this prints "SAFE TO PUSH".
# (About 10-15 minutes: the whole API test suite is the long part. That is on purpose: there is no "I only changed one folder".)
set -uo pipefail
cd "$(dirname "$0")/.."
step() { printf '\n▶ %s\n' "$1"; }
fail() { printf '\n✗ DO NOT PUSH: %s failed\n' "$1"; exit 1; }

step "secrets: nothing key-shaped in what would be pushed, no .env tracked"
base="$(git rev-parse --verify -q origin/master || git rev-parse HEAD~1)"
hits="$( { git diff "$base"..HEAD; git diff --cached; git diff; } | grep -cE 'figd_[A-Za-z0-9]|AQ[.]Ab8[A-Za-z0-9]|GOCSP[X]-|sk-or-v[1]-[a-z0-9]{20}|AIza[A-Za-z0-9_-]{30}' || true)"
[ "${hits:-0}" = "0" ] || fail "secret scan ($hits matches)"
[ -z "$(git ls-files | grep -E '(^|/)\.env($|\.local)')" ] || fail "an .env file is tracked"
# the same scanner CI runs (gitleaks, .gitleaks.toml), over the commits about to be pushed: CI found a false alarm on 2026-12-11 that the pattern check above missed
if command -v gitleaks >/dev/null 2>&1; then
  gitleaks git --config .gitleaks.toml --log-opts="$base..HEAD" --redact --no-banner >/dev/null 2>&1 || fail "gitleaks (run: gitleaks git --config .gitleaks.toml --log-opts=\"$base..HEAD\" --redact)"
else
  printf '  (gitleaks is not installed here: CI will run it; brew install gitleaks to check before pushing)\n'
fi

step "legal pages"
pnpm test:legal >/dev/null 2>&1 || fail "legal tests"

step "database migrations apply"
pnpm db:migrate >/dev/null 2>&1 || fail "db:migrate"

step "typecheck, lint"
pnpm typecheck >/dev/null 2>&1 || fail "typecheck"
pnpm lint >/dev/null 2>&1 || fail "lint"

# (test results are never cached, turbo.json "test": "cache": false: the editor's scenario test and the API's CSP / footer test read files from OTHER packages, which turbo does not hash,
#  so a cached pass once hid a failing editor scenario and the push went out red, 2026-12-22)
step "ALL tests (every package, the whole API suite)"
pnpm test || fail "tests"

if [ -n "$(git status --porcelain)" ]; then printf '\n⚠ uncommitted changes exist: commit them first, so what was checked is what gets pushed\n'; fi
printf '\n✓ SAFE TO PUSH\n'
