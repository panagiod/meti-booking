# Automatic production deploy

Every push to `main` deploys to the Hetzner VPS, except markdown-only changes.

```
push to main
  → Tests
  → Deploy Production (SSH)
  → deploy-lite.sh
  → smoke test
  → Backup Production
```

`.env` stays on the server. Deploy logs: `/var/log/meti-booking/deploy.log`.

Manual deploy: Actions → **Deploy Production**.

## One-time setup

On the server, after the first successful manual deploy:

```bash
cd ~/meti-booking
git pull
./deploy/setup-cicd.sh
```

Add the printed values as repository secrets:

| Secret | Value |
|--------|--------|
| `PRODUCTION_HOST` | Server address |
| `PRODUCTION_USER` | SSH user |
| `PRODUCTION_SSH_KEY` | Full private key |

Also add backup secrets from [GITHUB-SECRETS.md](./GITHUB-SECRETS.md).

The deploy key can only run `ci-deploy-wrapper.sh`.

## What each deploy does

1. `git fetch origin main && git reset --hard origin/main`
2. `./deploy/deploy-lite.sh`
3. `./deploy/smoke-test.sh`
4. `./deploy/setup-cron.sh`
5. Queue **Backup Production**

Uptime, nightly backup, and restore are separate workflows. See [OPS.md](./OPS.md).

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Workflow fails immediately | Check `PRODUCTION_HOST`, `PRODUCTION_USER`, `PRODUCTION_SSH_KEY` |
| SSH permission denied | Re-run `./deploy/setup-cicd.sh` and replace the full private key |
| Site unchanged after success | Read `/var/log/meti-booking/deploy.log` |
| Need a docs-only push | Markdown paths do not trigger production deploy |

Fallback:

```bash
cd ~/meti-booking
git pull
./deploy/remote-deploy.sh
```
