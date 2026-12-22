<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Cursor / agent guide — MeTi Pilates

## Read first

| Doc | Contents |
|-----|----------|
| **[docs/PROJECT.md](docs/PROJECT.md)** | Architecture, APIs, DB, i18n |
| **[docs/ADMIN.md](docs/ADMIN.md)** | Admin calendar + website CMS |
| **[docs/HOSTING.md](docs/HOSTING.md)** | Production hosting on the Hetzner VPS |
| **[deploy/OPS.md](deploy/OPS.md)** | Public backup / restore pointer |

## What this repo is

- **Public product:** MeTi Pilates — reformer-only studio booking
- **Repo name:** `meti-booking` (legacy Meti advisory marketplace)
- **Customer routes:** `/`, `/book`, `/login`, `/checkout`, `/dashboard`
- **Admin:** `/admin`, `/admin/bookings`, `/admin/users`, `/admin/schedule`, `/admin/closures`, `/admin/content`
- **Language:** Greek by default (`ΕΛ`). Cookie `meti-lang`. EN is optional.
- **Currency:** EUR · **Timezone:** Asia/Nicosia · **Booking window:** 8 weeks default (admin Hours)
- **Legacy:** `/services`, `/advisor/*`, LiveKit video

## Development workflow

- PRs preferred; CI runs `pnpm test:unit` + `pnpm test:e2e` on pull requests and on `main`. Production deploy waits for those checks.
- Online payments are off. Clients pay at the studio. Stripe is a future option.
- Schema changes: `pnpm db:migrate` + update `demo-setup.ts`
- After seed changes: `pnpm demo:setup`
- Production: set `ENCRYPTION_KEY`, `STUDIO_TIMEZONE`, `CRON_SECRET`
- Private ops repo holds encrypted DB + `.env` backups. Public pointer: [deploy/OPS.md](deploy/OPS.md)
- If production data is lost, follow Disaster recovery below
- If you change backup or restore, update the private ops runbooks (`docs/OPS.md`, `docs/BACKUP.md`, `docs/RECOVERY.md`) and [`.agents/skills/meti-backup-restore/SKILL.md`](.agents/skills/meti-backup-restore/SKILL.md). Do not write the host IP or the ops repo name into this public tree.
- Hetzner VPS: `SELF_HOSTED=1`, use `./deploy/deploy-lite.sh` — see [docs/HOSTING.md](docs/HOSTING.md)

## Common tasks

| Task | Where |
|------|-------|
| Live homepage copy/images | Admin `/admin/content` → DB `studio_content` |
| Code copy defaults | `src/i18n/locales/en.ts`, `el.ts` |
| Live booking schedule | Admin `/admin/schedule` + `/admin/closures` |
| Schedule code defaults | `src/lib/studio-schedule.ts`, `demo-setup.ts` |
| Slot capacity / booking window / lead time | Admin Hours → `instructor_profiles`; defaults in `booking-config.ts` |
| Timezone / slot times | `src/lib/timezone.ts` |
| Greek date formatting | `src/lib/date-locale.ts` (genitive with a day: 3 Σεπτεμβρίου) |
| Booking UI | `src/app/(marketing)/book/page.tsx` |
| Slot logic + validation | `src/lib/slots.ts`, `src/lib/slot-booking.ts` |
| Lead time / pricing | `src/lib/booking-config.ts`, `src/app/api/checkout/quote/route.ts` |
| Auth middleware | `src/proxy.ts` (keep public APIs allowlisted) |
| Production deploy | `./deploy/deploy-lite.sh` · [deploy/LITE.md](deploy/LITE.md) |
| Cancelled sessions | `/admin/bookings`; cron keeps the 100 newest |
| Backup / restore | [deploy/OPS.md](deploy/OPS.md) · private repo `docs/` · skill [meti-backup-restore](.agents/skills/meti-backup-restore/SKILL.md) |
| Disk prune | `deploy/prune-disk.sh` |
| Downtime / usage alerts | GitHub **Uptime** + VPS `deploy/monitor-studio.sh` |

## Disaster recovery

Host-specific steps live in the private ops repo: `docs/RECOVERY.md` and `docs/OPS.md`. Public pointer: [deploy/OPS.md](deploy/OPS.md). Agent skill: [`.agents/skills/meti-backup-restore/SKILL.md`](.agents/skills/meti-backup-restore/SKILL.md).

**Test without replacing live data:** Actions → **Backup Production**, then **Verify Restore**. The nightly **Backup Production** schedule also runs **Verify Restore** on `latest`.

**Live dress rehearsal:** Actions → **Backup and Restore** → type `RESTORE`. Brief downtime. Rolls back if `/api/health` fails.

**Same VPS:** Actions → **Restore Production** → backup `latest` → type `RESTORE`.

**VPS destroyed:** Actions → **Rebuild Production** → type `REBUILD`. Then point DNS at the new host and re-run `./deploy/setup-cicd.sh`.

Do not `--force-reset` or cancel upcoming bookings. Do not commit plaintext `.env` or `data.db`. Do not publish the production host or the private ops repo name here.

## Alerts

- **VPS every 15 min:** `deploy/monitor-studio.sh` emails `STUDIO_NOTIFICATION_EMAIL` for downtime and high usage (disk 80%, RAM 88%, load 1.5× CPUs, next 2 weeks 95% of places full). Debounced 6 hours. At 80% disk it also runs `deploy/prune-disk.sh --urgent`.
- **GitHub Uptime:** each job checks every 15 minutes for about 5.5 hours, then starts the next job. Email only if `RESEND_API_KEY` is a GitHub secret.

## Demo

```bash
pnpm demo:setup && pnpm dev
```

Password: `Demo1234!` locally — admin: `admin@demo.meti-booking.local`

Flags: `--reset` (schedule), `--reset-content` (CMS)

## Do not assume

- Multiple session types on the public site — reformer only
- Copy only in locale files — admin CMS overrides DB
- Demo seed is Tue/Thu 15:45–18:45, Sat 08:00–13:30
- Currency is EUR
- Timezone is Asia/Nicosia via `timezone.ts`
- Greek dates with a day use genitive (`3 Σεπτεμβρίου`)
- Site language defaults to Greek
- Production host / private ops repo name belong in the private ops docs
- `bookingLeadHours` default is 2h — use `resolveBookingLeadHours()`
- Fees come from `GET /api/checkout/quote`
- `/api/advisors` must stay public for `/book`
- Online payments are off
- Images come from `/public/images/` or admin upload
