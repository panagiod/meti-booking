# Production backups

Customer bookings and the live `.env` are not stored in this public repository.

Encrypted backups and host-specific runbooks live in a private GitHub repository. Its name is the `OPS_REPO` Actions secret. Do not publish that name, the production host, or SSH commands with a live address here.

## Actions

| Action | Purpose |
|--------|---------|
| **Backup Production** | Write an encrypted copy now |
| **Verify Restore** | Decrypt and check a backup. The live site stays up. The nightly backup also runs this on `latest` |
| **Backup and Restore** | Live dress rehearsal. Type `RESTORE`. Brief downtime. Rolls back if `/api/health` fails |
| **Restore Production** | Replace live `data.db`. Type `RESTORE` |
| **Rebuild Production** | New VPS from the latest backup. Type `REBUILD` |
| **Uptime** | External check. Each job repeats every 15 minutes for about 5.5 hours, then starts the next job |
| **Publish Ops Docs** | Copy runbooks into the private repo when `deploy/ops-repo/docs/` is present |

## Full runbook

Clone the private ops repo (`OPS_REPO`) and read:

- `docs/OPS.md`
- `docs/BACKUP.md`
- `docs/RECOVERY.md`
- `docs/GITHUB-SECRETS.md`

Edit those files in the private repo. Do not copy host facts back here.

## Public-repo hygiene

Never add to this public tree:

- Production host IP or `ssh user@host` with a live address
- The private ops repository name
- Secret values
- Notes about incomplete deploy keys or other live security debt
