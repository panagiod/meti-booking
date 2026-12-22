# First Hetzner VPS

Use this for a new production server. After Node, Caddy, and DNS are in place, follow [LITE.md](./LITE.md).

## Server

Create a Hetzner Cloud server:

| Setting | Value |
|---------|--------|
| Location | Germany or Finland |
| Image | Ubuntu 24.04 |
| Type | **CX23** (Cost-Optimized). CAX11 is the fallback |
| Avoid | CPX / CCX — dedicated vCPU, much more expensive |
| Network | Public IPv4 |

Firewall: TCP 22, 80, 443.

CX23 is about €5.49/month plus a small IPv4 charge. Domain is yearly. Caddy and SQLite add no extra hosting cost.

## DNS

Point the domain at the server IPv4:

| Type | Name | Value |
|------|------|-------|
| A | `@` | server IPv4 |
| A | `www` | server IPv4 |

If DNS is on Cloudflare, start with **DNS only** (grey cloud) until Caddy has a certificate.

Check:

```bash
dig +short meti-pilates.com A
dig +short www.meti-pilates.com A
```

HTTPS needs DNS, ports 80/443, and `DOMAIN=meti-pilates.com` in `.env`.

## Server setup

```bash
ssh root@YOUR_SERVER_IP
```

Clone the repo, then:

```bash
cd ~/meti-booking
chmod +x deploy/*.sh
./deploy/install-lite.sh
FORCE=1 ./deploy/init-env-lite.sh meti-pilates.com
pnpm deploy:check:hetzner
./deploy/deploy-lite.sh
./deploy/setup-cron.sh
./deploy/setup-cicd.sh
./deploy/smoke-test.sh https://meti-pilates.com
```

`install-lite.sh` installs Node 22, Caddy, SQLite tooling, swap, and opens 80/443.

## After first deploy

1. Confirm `/`, `/book`, `/login`, and `/admin` over HTTPS.
2. Add GitHub deploy secrets from `setup-cicd.sh`. See [CICD.md](./CICD.md) and [GITHUB-SECRETS.md](./GITHUB-SECRETS.md).
3. Configure Resend and Google OAuth if needed.
4. Run **Backup Production**, then **Verify Restore**.

If the VPS is later destroyed, use **Rebuild Production**. See [OPS.md](./OPS.md).
