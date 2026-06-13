# syntax=docker/dockerfile:1

FROM node:20-alpine AS base
WORKDIR /app
# openssl + libc6-compat are needed by Prisma's query engine on Alpine.
RUN apk add --no-cache libc6-compat openssl

# --- Install dependencies (cached layer) ---
FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm install

# --- Build the app ---
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Dummy URL just so Prisma is happy during generate/build; the real one is
# provided at runtime via the container environment. Prisma generate does not
# connect to the database, so the host need not be reachable at build time.
ENV DATABASE_URL="mysql://user:pass@localhost:3306/db"
RUN npm run build

# --- Runtime image ---
FROM base AS runner
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/next.config.mjs ./next.config.mjs
COPY --from=build /app/prisma ./prisma
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

EXPOSE 3000
ENTRYPOINT ["./docker-entrypoint.sh"]
