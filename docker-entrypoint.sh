#!/bin/sh
set -e

# Apply migrations, retrying until MySQL is reachable. Compose already waits for
# the db healthcheck, but this makes startup robust if the DB is briefly not
# accepting connections yet.
echo "→ Applying database migrations..."
ATTEMPTS=0
until npx prisma migrate deploy; do
  ATTEMPTS=$((ATTEMPTS + 1))
  if [ "$ATTEMPTS" -ge 20 ]; then
    echo "Database not reachable after $ATTEMPTS attempts; giving up."
    exit 1
  fi
  echo "  database not ready yet (attempt $ATTEMPTS), retrying in 3s..."
  sleep 3
done

# Seed only runs if the database is empty (the seed script checks the count).
echo "→ Seeding sample data (skips if not empty)..."
npm run seed

echo "→ Starting Drive Trip Logger on http://0.0.0.0:3000"
exec npx next start -H 0.0.0.0 -p 3000
