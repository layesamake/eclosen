#!/usr/bin/env bash
set -euo pipefail
umask 077

: "${HOSTINGER_SSH_KEY:?Clé de déploiement requise}"
: "${HOSTINGER_KNOWN_HOSTS:?Empreinte SSH vérifiée du VPS requise}"
port=${HOSTINGER_SSH_PORT:-22}
release=${ECLOSEN_RELEASE:?SHA de la version requis}
[[ $release =~ ^[0-9a-f]{40}$ ]]
[[ ${HOSTINGER_HOST:-} =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*$ ]]
[[ ${HOSTINGER_USER:-} =~ ^[a-z_][a-z0-9_-]*$ ]]
[[ $port =~ ^[0-9]{1,5}$ ]] && (( 10#$port > 0 && 10#$port <= 65535 ))

work=$(mktemp -d)
trap 'rm -f -- "$work/key" "$work/known_hosts" "$work/release.tar.gz"; rmdir -- "$work"' EXIT
printf '%s\n' "$HOSTINGER_SSH_KEY" > "$work/key"
printf '%s\n' "$HOSTINGER_KNOWN_HOSTS" > "$work/known_hosts"
unset HOSTINGER_SSH_KEY HOSTINGER_KNOWN_HOSTS
options=(-o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o "UserKnownHostsFile=$work/known_hosts" -i "$work/key")
target="$HOSTINGER_USER@$HOSTINGER_HOST"

if git ls-tree -r --name-only "$release" -- prototype-next-strapi | grep -E '(^|/)(\.env(\.[^/]+)?|\.runtime|node_modules)(/|$)' | grep -v '\.env\.example$' >/dev/null; then
  echo 'Des secrets ou des dépendances générées sont suivis dans Git.' >&2
  exit 1
fi
git archive --format=tar.gz -o "$work/release.tar.gz" "${release}:prototype-next-strapi"
remote_archive=$(ssh "${options[@]}" -p "$port" "$target" 'umask 077; mkdir -p "$HOME/eclosen/incoming"; mktemp "${HOME}/eclosen/incoming/release.XXXXXXXX"')
[[ $remote_archive =~ ^/[a-zA-Z0-9_./-]+/eclosen/incoming/release\.[a-zA-Z0-9]+$ ]]
scp "${options[@]}" -P "$port" "$work/release.tar.gz" "$target:$remote_archive"

ssh "${options[@]}" -p "$port" "$target" "bash -s -- '$release' '$remote_archive'" <<'REMOTE'
set -euo pipefail
umask 077
release=$1
archive=$2
state="$HOME/eclosen"
mkdir -p "$state/releases"
exec 9> "$state/deploy.lock"
flock -w 900 9
candidate="$state/releases/$release"
if [[ ! -d "$candidate" ]]; then
  staging=$(mktemp -d "$state/releases/.incoming.XXXXXXXX")
  tar --extract --gzip --file "$archive" --directory "$staging" --no-same-owner --no-same-permissions
  test -f "$staging/deploy/release.sh"
  mv -T -- "$staging" "$candidate"
fi
rm -f -- "$archive"
bash "$candidate/deploy/release.sh" "$release"
REMOTE
