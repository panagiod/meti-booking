# Production deploy

Hetzner VPS, Node.js, Caddy, SQLite.

| Doc | Contents |
|-----|----------|
| [HETZNER.md](./HETZNER.md) | First VPS, DNS, firewall |
| [LITE.md](./LITE.md) | Install, deploy, update |
| [CICD.md](./CICD.md) | GitHub Actions auto-deploy |
| [OPS.md](./OPS.md) | Backup, restore, rebuild, uptime |
| [GITHUB-SECRETS.md](./GITHUB-SECRETS.md) | Actions secret names |
| [RESEND.md](./RESEND.md) | Booking emails |
| [GOOGLE_OAUTH.md](./GOOGLE_OAUTH.md) | Google sign-in |
| [../docs/HOSTING.md](../docs/HOSTING.md) | Hosting overview |

## First deploy

```bash
git clone https://github.com/panagiod/meti-booking.git
cd meti-booking
chmod +x deploy/*.sh
./deploy/install-lite.sh
FORCE=1 ./deploy/init-env-lite.sh yourdomain.com
./deploy/deploy-lite.sh
./deploy/setup-cron.sh
./deploy/setup-cicd.sh
```

```
Internet → Caddy (HTTPS) → Node.js :3000 → SQLite
```
