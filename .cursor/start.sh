#!/usr/bin/env bash
# Start the Brickwise API on every Cloud Agent boot.
# DATABASE_URL is the Supabase dev project linkage: a Cursor Runtime Secret
# injected as an environment variable. Never print it and never commit it.
set -euo pipefail
[ ! -d '/agent/repos/brickwise' ] || cd '/agent/repos/brickwise' || exit $?
cd backend

# A gitignored backend/.env fills DATABASE_URL only when the runtime secret is absent.
if [[ -z "${DATABASE_URL:-}" && -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "DATABASE_URL is required. Set the Supabase Postgres URI as a Cursor Runtime Secret named DATABASE_URL. The API will not start without it." >&2
  exit 1
fi

without_scheme="${DATABASE_URL#*://}"
after_user="${without_scheme#*@}"
hostport="${after_user%%/*}"
host="${hostport%%:*}"
host="${host,,}"

case "$host" in
  *.supabase.co|*.supabase.com|localhost|127.0.0.1) ;;
  *)
    echo "DATABASE_URL host is not a Supabase or local Postgres host. Refusing to start." >&2
    exit 1
    ;;
esac

echo "DATABASE_URL is present. Starting the Brickwise API against Postgres."
exec mvn -B spring-boot:run
