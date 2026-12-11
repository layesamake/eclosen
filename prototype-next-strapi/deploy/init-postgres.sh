#!/usr/bin/env bash
set -euo pipefail

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\getenv app_password ECLOSEN_DB_APP_PASSWORD
\getenv app_database POSTGRES_DB
SELECT format('CREATE ROLE eclosen_app LOGIN PASSWORD %L', :'app_password') \gexec
SELECT format('ALTER DATABASE %I OWNER TO eclosen_app', :'app_database') \gexec
SQL
