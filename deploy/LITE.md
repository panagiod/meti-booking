# Lite production deploy

Native Node.js, Caddy, and SQLite. Recommended for the Hetzner CX23.

## One-time setup

```bash
cd ~/meti-booking
chmod +x deploy/*.sh
./deploy/install-lite.sh
FORCE=1 ./deploy/init-env-lite.sh
./deploy/deploy-lite.sh
./deploy/setup-cron.sh
./deploy/setup-cicd.sh
```

Seed only if you intentionally need demo data:

```bash
# .env: ALLOW_DEMO_SEED=1 and DEMO_PASSWORD=...
./deploy/seed-lite.sh
```

Remove `ALLOW_DEMO_SEED` afterwards.

## What runs

```
Internet → Caddy (HTTPS) → Node.js :3000 → SQLite
```

- Database: `/var/lib/meti-booking/data.db`
- Uploads: `public/uploads/studio/`
- Service: `systemd` unit `meti-booking`
- Logs: `journalctl -u meti-booking -f`
- Caddyfile: rewritten by `deploy/deploy-lite.sh` from `deploy/setup-caddy-lite.sh`

Every push to `main` deploys with `./deploy/deploy-lite.sh`. See [CICD.md](./CICD.md).

## Update without CI

```bash
cd ~/meti-booking
git pull
./deploy/deploy-lite.sh
```

Env-only change: `sudo systemctl restart meti-booking`.

Before it restarts the app, `deploy-lite.sh` runs `deploy/rescue-live-db.py`. If the running app is writing to a deleted SQLite `-wal` file, the script recovers those writes and keeps the old files in `<data dir>/rescue-<time>/`. If it cannot recover them safely, the deploy stops with the app still running. Do not restart the app or reboot at that point, because that loses the writes.

`rescue-*` folders hold customer data. Delete them once the bookings are checked.

## Backup and restore

Nightly encrypted backup runs at 02:00 UTC. Restore replaces the live database. Use GitHub Actions, not an ad-hoc copy. See [OPS.md](./OPS.md).

## Email and Google

- Resend: [RESEND.md](./RESEND.md)
- Google sign-in: [GOOGLE_OAUTH.md](./GOOGLE_OAUTH.md)

Restart after `.env` edits: `sudo systemctl restart meti-booking`.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Build out of memory | `./deploy/install-lite.sh` adds swap |
| HTTPS fails | DNS → server IP; ports 80/443 open; `systemctl status caddy` |
| Auth errors | `BETTER_AUTH_URL` must match the public `https://` URL |
| Image upload fails | `SELF_HOSTED=1` in `.env`, then rebuild |
| Disk full | `./deploy/prune-disk.sh --urgent` |
| No booking emails | [RESEND.md](./RESEND.md) |
