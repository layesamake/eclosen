#!/usr/bin/env bash
set -euo pipefail
umask 077

cd "$(dirname -- "$0")/.."
for script in deploy/*.sh; do bash -n "$script"; done
export ECLOSEN_RELEASE="ci-${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-1}-${BASHPID}"
export ECLOSEN_ENV_DIR
ECLOSEN_ENV_DIR=$(mktemp -d)
compose=(docker compose --project-name "eclosen-$ECLOSEN_RELEASE" --file deploy/compose.yml)
cleanup() {
  status=$?
  if (( status != 0 )); then "${compose[@]}" logs --tail=35 postgres cms web >&2 || true; fi
  "${compose[@]}" down --volumes >/dev/null 2>&1 || true
  rm -f -- "$ECLOSEN_ENV_DIR/.env.postgres" "$ECLOSEN_ENV_DIR/.env.cms" "$ECLOSEN_ENV_DIR/.env.web" "$ECLOSEN_ENV_DIR/.env.tunnel"
  rmdir -- "$ECLOSEN_ENV_DIR"
}
trap cleanup EXIT
secret() { openssl rand -hex 32; }
db_password=$(secret)

printf 'POSTGRES_DB=eclosen_ci\nPOSTGRES_USER=postgres\nPOSTGRES_PASSWORD=%s\nECLOSEN_DB_APP_PASSWORD=%s\n' \
  "$(secret)" "$db_password" > "$ECLOSEN_ENV_DIR/.env.postgres"
printf 'PUBLIC_URL=http://127.0.0.1:1337\nDATABASE_NAME=eclosen_ci\nDATABASE_USER=eclosen_app\nDATABASE_PASSWORD=%s\nMEDIA_PROVIDER=local\nAPP_KEYS=%s,%s\nADMIN_JWT_SECRET=%s\nAPI_TOKEN_SALT=%s\nTRANSFER_TOKEN_SALT=%s\nENCRYPTION_KEY=%s\n' \
  "$db_password" "$(secret)" "$(secret)" "$(secret)" "$(secret)" "$(secret)" "$(secret)" > "$ECLOSEN_ENV_DIR/.env.cms"
printf 'STRAPI_TOKEN=\n' > "$ECLOSEN_ENV_DIR/.env.web"
printf 'TUNNEL_TOKEN=\n' > "$ECLOSEN_ENV_DIR/.env.tunnel"

"${compose[@]}" config --quiet
"${compose[@]}" build --pull cms web
"${compose[@]}" up -d --wait --wait-timeout 180 postgres cms
"${compose[@]}" exec -T -e ECLOSEN_SEED_MODE=ci cms npm run seed --workspace @eclosen/strapi
token=$("${compose[@]}" exec -T cms cat /tmp/eclosen-ci-token)
printf 'STRAPI_TOKEN=%s\nSTRAPI_PUBLIC_URL=http://127.0.0.1:1337\n' "$token" > "$ECLOSEN_ENV_DIR/.env.web"
"${compose[@]}" up -d --no-deps --wait --wait-timeout 180 web
ECLOSEN_SMOKE_TOKEN="$token" ECLOSEN_SMOKE_ADMIN=1 node deploy/smoke.mjs
