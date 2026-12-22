#!/usr/bin/env bash
# E2E test server startup (invoked by playwright.config.ts)
set -e

export DATABASE_URL="${DATABASE_URL:-file:./data/e2e.db}"

node scripts/prisma-prepare.mjs
pnpm exec prisma db push --schema .prisma/schema.build.prisma

tsx scripts/seed-categories.ts

# next/font/google downloads at build time; retry once if the runner cannot reach Google.
if ! pnpm exec next build; then
  echo "next build failed; retrying once"
  pnpm exec next build
fi
pnpm exec next start -p 3100
