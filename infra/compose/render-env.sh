#!/bin/bash
# Builds /opt/slidesdone/.env from Parameter Store (secrets) plus the fixed settings of this environment. The file is readable by root only.
set -euo pipefail
cd /opt/slidesdone
source ./config.env
DOMAIN="$(cat domain.txt)"
umask 077
{
  echo "NODE_ENV=production"
  echo "PORT=4000"
  # REAL payments since 2026-11-28 (owner): Razorpay LIVE keys from Parameter Store, which only start with APP_ENV=production (env.ts refuses live keys
  # otherwise, and refuses test payments here). Before this the site ran "staging" with test keys.
  echo "APP_ENV=production"
  echo "DOMAIN=$DOMAIN"
  echo "API_URL=https://api.$DOMAIN"
  echo "WEB_URL=https://$DOMAIN"
  echo "EDITOR_URL=https://app.$DOMAIN"
  echo "COOKIE_DOMAIN=.$DOMAIN"
  echo "TRUSTED_PROXY_HOPS=1"
  echo "RUN_WORKER=true"
  echo "AI_PROVIDER=gemini" # Gemini through AI Studio, key GEMINI_API_KEY in Parameter Store
  # the PAID key (a Google project with billing; Parameter Store GEMINI_API_KEY): every model and AI pictures; Google bills real use. IS_QA=true would pick a free key.
  echo "IS_QA=false"
  echo "COOKIE_PREFIX=slidesdone"
  # the API tells the website when a blog / news / guide post is published, changed, unpublished or deleted (services/api content/revalidate.ts), so the page
  # changes at once; without it a deleted post stayed on the website from its cache (2026-12-16). The website checks the same REVALIDATE_SECRET (docker-compose.yml).
  echo "WEB_REVALIDATE_URL=http://web:3000/api/revalidate-content"
  # sign-up is open to everyone since 2026-11-28 (owner): an invite list would again be SIGNUP_ALLOWED_EMAILS (addresses and @domains, comma separated) in
  # Parameter Store, written below. People the owner grants a plan to may always sign up (services/api src/billing/grants.ts).
  echo "ASSET_STORAGE=s3"
  echo "ASSET_BUCKET=$ASSETS_BUCKET"
  echo "ASSET_REGION=$AWS_REGION"
  echo "REQUIRE_EMAIL_VERIFICATION=true"
  echo "NEXT_TELEMETRY_DISABLED=1"
  aws ssm get-parameters-by-path --region "$AWS_REGION" --path "/prompttoppt/$ENVNAME/" --with-decryption --recursive --query 'Parameters[].[Name,Value]' --output text |
    while IFS=$'\t' read -r name value; do echo "${name##*/}=$value"; done
} > .env.new
# production takes real money and refuses to start with test keys: stop the deploy HERE (the running site is untouched) instead of restarting into an API
# that cannot boot. Put the live keys in Parameter Store first (docs/DEPLOY_AWS_TEST.md, "Real payments").
if grep -q '^APP_ENV=production$' .env.new && ! grep -q '^RAZORPAY_KEY_ID=rzp_live_' .env.new; then
  echo "render-env: APP_ENV=production but RAZORPAY_KEY_ID in Parameter Store is not a live key (rzp_live_...). Nothing was changed." >&2
  rm -f .env.new; exit 1
fi
mv .env.new .env
PW="$(grep '^POSTGRES_PASSWORD=' .env | cut -d= -f2-)"
[ -n "$PW" ] || { echo "POSTGRES_PASSWORD is missing in Parameter Store: run infra/scripts/put-secrets.sh first" >&2; exit 1; }
echo "DATABASE_URL=postgres://slidesdone:$PW@postgres:5432/slidesdone" >> .env
# the page reader's token (API ↔ renderer, private network): made once on this server and kept (root only), so a redeploy never changes it mid-request
[ -s render.token ] || head -c 32 /dev/urandom | base64 | tr -d '/+=\n' > render.token
chmod 600 render.token
echo "RENDER_TOKEN=$(cat render.token)" >> .env
# the OpenRouter backup stays off until a real OpenRouter key is stored and checked (docs/AI_EDIT_V3_ARCHITECTURE.md, "AI provider")
sed -i '/^AI_BACKUP_PROVIDER=/d' .env
echo "AI_BACKUP_PROVIDER=none" >> .env
