# Drive Trip Logger — ROVE

A small web app for logging and reviewing drives, built for ROVE dashcam owners.
Log trips, star the memorable ones, filter your history, and see your totals at a
glance.

![Stack](https://img.shields.io/badge/Next.js-14-0f172a) ![DB](https://img.shields.io/badge/MySQL-Prisma-0f172a) ![Lang](https://img.shields.io/badge/TypeScript-strict-0f172a)

---

## How to run

### Option A — Docker (recommended, one command)

```bash
cp .env.example .env        # optional for Docker; compose sets DATABASE_URL itself
docker compose up
```

Then open **http://localhost:3000**.

Compose starts two services: a **MySQL 8** database and the app. The app waits for
MySQL to be healthy, then applies the migration and seeds **8 sample trips** so you
land on a populated UI. MySQL data lives in a named volume (`db-data`), so it
survives restarts, and the seed step is idempotent — it only inserts when the
database is empty.

### Option B — Local dev (one script)

Local dev needs a reachable MySQL instance. The `setup.sh` script does the whole
setup for you — it checks prerequisites, creates `.env`, starts a MySQL 8 container,
installs dependencies, generates the Prisma client, runs migrations, and seeds the
sample data:

```bash
./setup.sh        # one-time setup (safe to re-run; it's idempotent)
npm run dev       # start the dev server → http://localhost:3000
```

`setup.sh` requires Docker to be running (it provisions MySQL for you) and is safe to
run repeatedly — existing `.env`, applied migrations, and seeded data are all left
untouched. Stop the database afterwards with `docker compose stop db`.

**Custom database credentials.** Rather than hard-coding them, you can supply
credentials when running the script (it writes them to `.env`, which Compose, Prisma,
and the app all read). Three ways, highest precedence first:

```bash
# 1. CLI flags
./setup.sh --db-user alice --db-password 's3cret!' --db-name mytrips

# 2. Environment variables
DB_USER=alice DB_PASSWORD=s3cret DB_NAME=mytrips ./setup.sh

# 3. Interactive prompt — just run it in a terminal with no values supplied
./setup.sh
```

Available flags: `--db-user`, `--db-password`, `--db-name`, `--db-root-password`,
`--db-port`, plus `--force` (overwrite an existing `.env`) and `-y/--yes`
(non-interactive, use defaults for anything not given). Run `./setup.sh --help` for
the full list. Passwords with special characters are URL-encoded automatically in the
generated `DATABASE_URL`. If you don't pass anything, it falls back to the defaults in
`.env.example`.

<details>
<summary><strong>Prefer to run the steps manually?</strong></summary>

```bash
cp .env.example .env                       # mysql://rove:rovepass@localhost:3306/drivetrip
docker compose up -d db                    # start only MySQL (mapped to localhost:3306)
npm install
npx prisma generate                        # generate the typed client
npx prisma migrate deploy                  # create the schema
npm run seed                               # insert 8 sample trips (skips if not empty)
npm run dev                                # http://localhost:3000
```

> If you use your own MySQL server, just set `DATABASE_URL` in `.env` to point at it.
> Note: a raw `npm run seed` needs `DATABASE_URL` in your environment — either export
> it or let `setup.sh` handle it (it sources `.env` for you).

</details>

> **Port note:** if you've already started the full stack with `docker compose up`,
> the app container holds port 3000 — run `docker compose down` (or `stop app`) before
> `npm run dev`.

---

## Tech stack and why

**Next.js 14 (App Router) + TypeScript** keeps the UI and the API routes in one
deployable unit with end-to-end type safety. **Prisma + MySQL** gives a typed data
layer over a production-grade relational database, provisioned alongside the app via
Docker Compose. **Tailwind CSS** makes the polished, responsive UI fast to iterate on
without a separate stylesheet to maintain.

---

## Architecture notes

- **API:** REST routes under `app/api/trips`. `GET`/`POST` on the collection,
  `PATCH`/`DELETE` on `app/api/trips/[id]`. Inputs are validated server-side with
  **zod** (`lib/types.ts`); the same schemas describe the create/update contracts.
- **Client:** `app/page.tsx` is the orchestrator — it fetches once, holds trip state,
  and drives optimistic updates. The star toggle and delete update the UI immediately
  and roll back on a failed request. A lightweight toast surfaces errors instead of
  failing silently.
- **Data flow:** fetch-based API calls throughout (no Server Actions), kept consistent
  across create/edit/delete/toggle.

---

## What I'd do next (given 2 more days)

- **Search + sort + pagination** on the trip list (by date, distance, location), which
  matters once the list grows beyond a screen.
- **A test suite** — Vitest for the zod schemas and an integration test per API route,
  plus a Playwright happy-path covering add → star → filter → delete.
- **Inline edit validation parity** — currently the client and server both validate;
  I'd extract one shared zod schema used by the form so the rules can never drift.
- **Distance auto-calc / map preview** from start + end locations, which is the natural
  next feature for a dashcam product.

## What's rough / wouldn't ship to production yet

- **DB credentials are committed** in `docker-compose.yml` for one-command startup.
  A production setup would pull them from secrets, not a checked-in compose file.
- **No auth / multi-user.** Every visitor sees the same trips. Real use needs accounts
  and per-user scoping.
- **Client/server validation is duplicated** rather than shared from one source of truth.
- **No automated tests** — verification here was manual (UI + API smoke tests).
- **Datetime handling** uses the browser's local timezone for `datetime-local` inputs
  and stores UTC; a production version should be explicit about timezones per trip.
- **Dependency advisories:** pinned to the latest patched Next.js 14.x. A couple of
  remaining `npm audit` items only resolve by upgrading to Next 16 (a major bump) and
  concern `next/image`'s optimizer, which this app doesn't use.

---

## Project structure

```
app/
  page.tsx                 # trip list + summary card (client orchestrator)
  layout.tsx               # root layout, fonts, metadata
  globals.css              # Tailwind + skeleton/shimmer styles
  api/trips/route.ts       # GET (list + summary), POST (create)
  api/trips/[id]/route.ts  # PATCH (update), DELETE
components/
  SummaryCard.tsx          # three stat blocks + skeleton
  TripList.tsx             # grid, skeletons, empty states
  TripCard.tsx             # one trip: route, stats, star, edit, delete
  TripForm.tsx             # slide-over panel for add + edit
  DeleteConfirm.tsx        # inline delete confirmation
  FilterTabs.tsx           # All / Memorable toggle with counts
  icons.tsx                # inline SVG icon set
lib/
  prisma.ts                # Prisma client singleton
  types.ts                 # shared types + zod schemas
  format.ts                # date/distance/duration formatting
prisma/
  schema.prisma            # Trip model
  migrations/              # SQL migration applied via `migrate deploy`
  seed.ts                  # 8 sample trips, idempotent
setup.sh                   # one-shot local dev setup (db + deps + migrate + seed)
Dockerfile                 # node:20-alpine, multi-stage
docker-compose.yml         # app + MySQL 8 services, db-data volume, port 3000
docker-entrypoint.sh       # wait for db → migrate deploy → seed → next start
```

## Available scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Generate the Prisma client and build for production |
| `npm run start` | Start the production server |
| `npm run seed` | Insert sample trips (skips if the DB already has any) |
| `npx prisma migrate deploy` | Apply migrations to the database |
