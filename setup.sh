#!/usr/bin/env bash
#
# setup.sh — one-shot local development setup for Drive Trip Logger.
#
# Database credentials can be provided (instead of using the defaults) in any of
# three ways, in order of precedence:
#   1. CLI flags        ./setup.sh --db-user alice --db-password s3cret
#   2. Environment vars  DB_USER=alice DB_PASSWORD=s3cret ./setup.sh
#   3. Interactive prompt (when run in a terminal and no value was supplied)
#
# The chosen values are written to .env, which Docker Compose, Prisma, and the
# app all read. An existing .env is reused as-is unless you pass credentials or
# --force.
#
# What it does:
#   1. Checks prerequisites (Node.js, Docker, Docker Compose)
#   2. Resolves DB credentials and writes .env
#   3. Starts a MySQL 8 container (the `db` service) and waits for it to be ready
#   4. Installs npm dependencies
#   5. Generates the Prisma client
#   6. Applies database migrations
#   7. Seeds sample data (only if the database is empty)
#
# After it finishes, start the dev server with:  npm run dev
#
set -euo pipefail

# ---- defaults --------------------------------------------------------------
DEF_DB_NAME="drivetrip"
DEF_DB_USER="rove"
DEF_DB_PASSWORD="rovepass"
DEF_DB_ROOT_PASSWORD="rootpass"
DEF_DB_PORT="3306"

# Pre-seed from environment variables if present (CLI flags override below).
DB_NAME="${DB_NAME:-}"
DB_USER="${DB_USER:-}"
DB_PASSWORD="${DB_PASSWORD:-}"
DB_ROOT_PASSWORD="${DB_ROOT_PASSWORD:-}"
DB_PORT="${DB_PORT:-}"
FORCE_ENV=0
ASSUME_YES=0

# ---- pretty output helpers -------------------------------------------------
if [ -t 1 ]; then
  BOLD="$(printf '\033[1m')"; GREEN="$(printf '\033[32m')"
  YELLOW="$(printf '\033[33m')"; RED="$(printf '\033[31m')"; RESET="$(printf '\033[0m')"
else
  BOLD=""; GREEN=""; YELLOW=""; RED=""; RESET=""
fi
step() { printf "\n${BOLD}▶ %s${RESET}\n" "$1"; }
ok()   { printf "  ${GREEN}✓ %s${RESET}\n" "$1"; }
warn() { printf "  ${YELLOW}! %s${RESET}\n" "$1"; }
die()  { printf "\n${RED}✗ %s${RESET}\n" "$1" >&2; exit 1; }

usage() {
  cat <<EOF
${BOLD}Drive Trip Logger — local setup${RESET}

Usage: ./setup.sh [options]

Options:
  --db-name <name>            Database name           (default: $DEF_DB_NAME)
  --db-user <user>            Database user           (default: $DEF_DB_USER)
  --db-password <pass>        Database user password  (default: $DEF_DB_PASSWORD)
  --db-root-password <pass>   MySQL root password     (default: $DEF_DB_ROOT_PASSWORD)
  --db-port <port>            Host port for MySQL     (default: $DEF_DB_PORT)
  --force                     Overwrite an existing .env
  -y, --yes                   Non-interactive: use defaults for anything not given
  -h, --help                  Show this help

Credentials may also be passed as env vars: DB_NAME, DB_USER, DB_PASSWORD,
DB_ROOT_PASSWORD, DB_PORT. Example:

  ./setup.sh --db-user alice --db-password 's3cret!' --db-name mytrips
  DB_USER=alice DB_PASSWORD=s3cret ./setup.sh
EOF
}

# ---- parse args ------------------------------------------------------------
while [ $# -gt 0 ]; do
  case "$1" in
    --db-name) DB_NAME="${2:?missing value for --db-name}"; shift 2;;
    --db-name=*) DB_NAME="${1#*=}"; shift;;
    --db-user) DB_USER="${2:?missing value for --db-user}"; shift 2;;
    --db-user=*) DB_USER="${1#*=}"; shift;;
    --db-password) DB_PASSWORD="${2:?missing value for --db-password}"; shift 2;;
    --db-password=*) DB_PASSWORD="${1#*=}"; shift;;
    --db-root-password) DB_ROOT_PASSWORD="${2:?missing value for --db-root-password}"; shift 2;;
    --db-root-password=*) DB_ROOT_PASSWORD="${1#*=}"; shift;;
    --db-port) DB_PORT="${2:?missing value for --db-port}"; shift 2;;
    --db-port=*) DB_PORT="${1#*=}"; shift;;
    --force) FORCE_ENV=1; shift;;
    -y|--yes) ASSUME_YES=1; shift;;
    -h|--help) usage; exit 0;;
    *) die "Unknown option: $1 (run ./setup.sh --help)";;
  esac
done

# Percent-encode a string for safe use in the DATABASE_URL (userinfo section).
urlencode() {
  local s="$1" out="" i c
  for ((i = 0; i < ${#s}; i++)); do
    c="${s:i:1}"
    case "$c" in
      [a-zA-Z0-9.~_-]) out+="$c" ;;
      *) printf -v c '%%%02X' "'$c"; out+="$c" ;;
    esac
  done
  printf '%s' "$out"
}

# Run from the project root (the directory this script lives in).
cd "$(dirname "$0")"

DB_CONTAINER="drive-trip-logger-db"

# ---- 1. prerequisites ------------------------------------------------------
step "Checking prerequisites"

command -v node >/dev/null 2>&1 || die "Node.js is not installed. Install Node 18+ and retry."
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJOR" -ge 18 ] || die "Node 18+ required (found $(node -v))."
ok "Node $(node -v)"

command -v docker >/dev/null 2>&1 || die "Docker is not installed. Install Docker Desktop and retry."
docker info >/dev/null 2>&1 || die "Docker daemon is not running. Start Docker Desktop and retry."
ok "Docker daemon is running"

if docker compose version >/dev/null 2>&1; then
  COMPOSE="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE="docker-compose"
else
  die "Docker Compose is not available."
fi
ok "Using: $COMPOSE"

# ---- 2. resolve credentials & write .env -----------------------------------
step "Configuring database credentials (.env)"

ENV_EXISTS=0
[ -f .env ] && ENV_EXISTS=1

# Was any credential supplied via flag or env var?
SUPPLIED=0
[ -n "${DB_NAME}${DB_USER}${DB_PASSWORD}${DB_ROOT_PASSWORD}${DB_PORT}" ] && SUPPLIED=1

if [ "$ENV_EXISTS" -eq 1 ] && [ "$SUPPLIED" -eq 0 ] && [ "$FORCE_ENV" -eq 0 ]; then
  ok ".env already exists — reusing it (pass credentials or --force to regenerate)"
else
  # Decide whether we can prompt interactively.
  INTERACTIVE=0
  if [ -t 0 ] && [ "$ASSUME_YES" -eq 0 ]; then INTERACTIVE=1; fi

  if [ "$ENV_EXISTS" -eq 1 ]; then
    warn "Regenerating .env (existing file will be overwritten)"
  fi

  if [ -z "$DB_NAME" ]; then
    [ "$INTERACTIVE" -eq 1 ] && read -r -p "  Database name [$DEF_DB_NAME]: " DB_NAME
    DB_NAME="${DB_NAME:-$DEF_DB_NAME}"
  fi
  if [ -z "$DB_USER" ]; then
    [ "$INTERACTIVE" -eq 1 ] && read -r -p "  Database user [$DEF_DB_USER]: " DB_USER
    DB_USER="${DB_USER:-$DEF_DB_USER}"
  fi
  if [ -z "$DB_PASSWORD" ]; then
    if [ "$INTERACTIVE" -eq 1 ]; then
      read -r -s -p "  Database password [leave blank for default]: " DB_PASSWORD
      printf "\n"
    fi
    DB_PASSWORD="${DB_PASSWORD:-$DEF_DB_PASSWORD}"
  fi
  DB_ROOT_PASSWORD="${DB_ROOT_PASSWORD:-$DEF_DB_ROOT_PASSWORD}"
  DB_PORT="${DB_PORT:-$DEF_DB_PORT}"

  ENC_USER="$(urlencode "$DB_USER")"
  ENC_PASS="$(urlencode "$DB_PASSWORD")"

  cat > .env <<EOF
# Generated by setup.sh — read by Docker Compose, Prisma, and the app.
MYSQL_DATABASE="$DB_NAME"
MYSQL_USER="$DB_USER"
MYSQL_PASSWORD="$DB_PASSWORD"
MYSQL_ROOT_PASSWORD="$DB_ROOT_PASSWORD"
DB_PORT="$DB_PORT"
DATABASE_URL="mysql://$ENC_USER:$ENC_PASS@localhost:$DB_PORT/$DB_NAME"
EOF
  ok "Wrote .env (user: $DB_USER, db: $DB_NAME, port: $DB_PORT, password: ********)"
fi

# Load .env into this shell so Compose substitution, Prisma, and the raw seed
# script (tsx does not auto-load .env) all see the values.
set -a
# shellcheck disable=SC1091
. ./.env
set +a
[ -n "${DATABASE_URL:-}" ] || die "DATABASE_URL is not set in .env"

# ---- 3. start MySQL --------------------------------------------------------
step "Starting MySQL (db service)"
$COMPOSE up -d db
printf "  waiting for MySQL to become healthy"
STATUS=""
for _ in $(seq 1 60); do
  STATUS="$(docker inspect -f '{{.State.Health.Status}}' "$DB_CONTAINER" 2>/dev/null || echo "starting")"
  if [ "$STATUS" = "healthy" ]; then
    printf "\n"; ok "MySQL is healthy"
    break
  fi
  printf "."
  sleep 2
done
[ "$STATUS" = "healthy" ] || die "MySQL did not become healthy in time. Check: $COMPOSE logs db"

# ---- 4. dependencies -------------------------------------------------------
step "Installing npm dependencies"
npm install
ok "Dependencies installed"

# ---- 5. Prisma client ------------------------------------------------------
step "Generating Prisma client"
npx prisma generate
ok "Prisma client generated"

# ---- 6. migrations ---------------------------------------------------------
step "Applying database migrations"
npx prisma migrate deploy
ok "Migrations applied"

# ---- 7. seed ---------------------------------------------------------------
step "Seeding sample data (skips if not empty)"
npm run seed

# ---- done ------------------------------------------------------------------
printf "\n${GREEN}${BOLD}✓ Setup complete!${RESET}\n\n"
printf "Start the dev server with:\n\n"
printf "  ${BOLD}npm run dev${RESET}\n\n"
printf "Then open ${BOLD}http://localhost:3000${RESET}\n"
printf "MySQL is reachable at ${BOLD}localhost:%s${RESET} (db: %s, user: %s).\n" "$DB_PORT" "$DB_NAME" "$DB_USER"
printf "Stop the database later with: ${BOLD}%s stop db${RESET}\n" "$COMPOSE"
