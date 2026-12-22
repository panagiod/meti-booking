# Production hosting

MeTi Pilates runs on a Hetzner VPS with SQLite. That is the production host.

| Piece | Choice |
|-------|--------|
| Server | Hetzner CX23, Ubuntu 24.04 |
| App | Node.js + systemd `meti-booking` |
| HTTPS | Caddy |
| Database | SQLite at `/var/lib/meti-booking/data.db` |
| Domain | `https://meti-pilates.com` |

First-time server and DNS: [deploy/HETZNER.md](../deploy/HETZNER.md). Install and deploy: [deploy/LITE.md](../deploy/LITE.md). Auto-deploy: [deploy/CICD.md](../deploy/CICD.md). Backups: [deploy/OPS.md](../deploy/OPS.md).

## Architecture

```
Internet → Caddy (:443) → Next.js (:3000) → SQLite
                              │
                         host cron → /api/cron/*
```

Caddy terminates HTTPS and sets HSTS, `nosniff`, frame denial, and a referrer policy.

## Environment

Generate `.env` with `./deploy/init-env-lite.sh`. Required production values:

| Variable | Notes |
|----------|-------|
| `DOMAIN` | `meti-pilates.com` |
| `METI_DATA_DIR` | `/var/lib/meti-booking` |
| `DATABASE_URL` | `file:/var/lib/meti-booking/data.db` |
| `BETTER_AUTH_SECRET` | `openssl rand -base64 32` |
| `BETTER_AUTH_URL` / `NEXT_PUBLIC_BETTER_AUTH_URL` | Public URL, no trailing slash |
| `STUDIO_TIMEZONE` | `Asia/Nicosia` |
| `CRON_SECRET` | `openssl rand -hex 24` |
| `ENCRYPTION_KEY` | `openssl rand -base64 32` |
| `BACKUP_ENCRYPTION_KEY` | Needed to decrypt off-server backups |
| `SELF_HOSTED` | `1` — local disk image uploads |
| `PAYMENTS_ENABLED` | Leave unset or `0` |

Optional: Google OAuth, Resend. See [INTEGRATIONS.md](./INTEGRATIONS.md).

Validate with `pnpm deploy:check:hetzner`.

## Cron

Installed by `./deploy/setup-cron.sh` into `/etc/cron.d/meti-booking`.

| Job | UTC | What |
|-----|-----|------|
| Expire unpaid bookings | 00:00 | `/api/cron/expire-pending` |
| Reminders | 12:00 | `/api/cron/reminders` |
| Cleanup cancelled | 03:00 | `/api/cron/cleanup-cancelled` (keeps 100 newest) |
| Complete past classes | every 15 min | `/api/cron/complete-past` |
| Disk prune | 01:45 | `deploy/prune-disk.sh` |
| Encrypted backup | 02:00 | `deploy/backup-studio-data.sh` |
| Downtime / usage alerts | every 15 min | `deploy/monitor-studio.sh` |

12:00 UTC is 15:00 Nicosia in summer and 14:00 in winter.

## Go-live checklist

```
[ ] Hetzner CX23, Ubuntu 24.04
[ ] DNS A records for @ and www point at the server
[ ] ./deploy/install-lite.sh && ./deploy/init-env-lite.sh
[ ] ./deploy/deploy-lite.sh
[ ] ./deploy/setup-cron.sh
[ ] ./deploy/setup-cicd.sh and GitHub deploy secrets
[ ] /book and /admin checked over HTTPS
[ ] Demo seed removed or passwords changed
[ ] Google OAuth and Resend configured if needed
[ ] Backup Production + Verify Restore succeeded
```

## Vercel

Vercel does not persist the SQLite file. Do not use it as the production host. `BLOB_READ_WRITE_TOKEN` is only needed if a Vercel deploy must accept admin image uploads.
