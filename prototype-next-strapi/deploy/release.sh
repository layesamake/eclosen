#!/usr/bin/env bash
set -euo pipefail
umask 077

release=${1:?SHA de la version requis}
[[ $release =~ ^[0-9a-f]{40}$ ]]
state="$HOME/eclosen"
candidate="$state/releases/$release"
export ECLOSEN_ENV_DIR="$state/env"
export ECLOSEN_RELEASE="$release"
current=$(readlink -f "$state/current" 2>/dev/null || true)

for file in postgres cms web tunnel; do
  [[ -s "$ECLOSEN_ENV_DIR/.env.$file" ]] || { printf 'Configuration manquante : .env.%s\n' "$file" >&2; exit 1; }
done

compose() {
  docker compose --file "$candidate/deploy/compose.yml" "$@"
}

verify_release() {
  curl --fail --silent --show-error --max-time 15 "http://127.0.0.1:${ECLOSEN_WEB_PORT:-3000}/healthz" \
    | jq -e --arg release "$release" '.status == "ok" and .release == $release' >/dev/null
}

restore_applications() {
  if [[ $current =~ ^.+/eclosen/releases/([0-9a-f]{40})$ && -f "$current/deploy/compose.yml" && $current != "$candidate" ]]; then
    local previous=${BASH_REMATCH[1]}
    echo 'Retour à la dernière version des applications validée.' >&2
    ECLOSEN_RELEASE=$previous docker compose -f "$current/deploy/compose.yml" up -d --no-deps --wait --wait-timeout 150 cms &&
      ECLOSEN_RELEASE=$previous docker compose -f "$current/deploy/compose.yml" up -d --no-deps --wait --wait-timeout 150 web
  else
    echo 'Aucune version précédente à réactiver. Consulter les conteneurs et la sauvegarde PostgreSQL.' >&2
    return 1
  fi
}

compose config --quiet
if [[ $current == "$candidate" ]] && verify_release; then
  compose --profile edge up -d --no-deps cloudflared
  printf 'Version %s déjà active et vérifiée sur le VPS.\n' "$release"
  exit 0
fi
compose build --pull cms web
compose up -d --no-recreate --wait --wait-timeout 90 postgres
mkdir -p "$state/backups"
backup="$state/backups/$(date -u +%Y%m%dT%H%M%SZ)-$release.dump"
compose exec -T postgres sh -ec 'pg_dump -Fc -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "$backup.partial"
test -s "$backup.partial"
compose exec -T postgres pg_restore --list < "$backup.partial" >/dev/null
mv -- "$backup.partial" "$backup"

if ! {
  compose up -d --no-deps --wait --wait-timeout 180 cms &&
  compose up -d --no-deps --wait --wait-timeout 180 web &&
  verify_release &&
  compose --profile edge up -d --no-deps cloudflared
}; then
  restore_applications || true
  echo "Activation interrompue. Sauvegarde PostgreSQL : $backup" >&2
  exit 1
fi

ln -sfn -- "$candidate" "$state/current.next"
mv -Tf -- "$state/current.next" "$state/current"
printf 'Version %s vérifiée sur le VPS.\n' "$release"
