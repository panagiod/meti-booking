# MeTi studio ops (private)

Encrypted production backups and restore notes for the live studio site.

This repository is **private**. Files here still stay encrypted so a leaked GitHub token is not enough to read customer bookings.

## Runbooks

| Doc | Contents |
|-----|----------|
| [docs/OPS.md](docs/OPS.md) | Setup, daily operations, alerts |
| [docs/BACKUP.md](docs/BACKUP.md) | Nightly backup and verify |
| [docs/RECOVERY.md](docs/RECOVERY.md) | Restore and rebuild |
| [docs/GITHUB-SECRETS.md](docs/GITHUB-SECRETS.md) | GitHub secrets and host facts |
| [inventory.md](inventory.md) | Current host, paths, and service names |

## What is stored

| Path | Contents |
|------|----------|
| `backups/YYYY-MM-DD.db.enc` | Encrypted SQLite |
| `backups/latest.db.enc` | Newest database copy |
| `secrets/env.enc` | Encrypted production `.env` |
| `inventory.md` | Host facts, no passwords |
| `env.example` | Required variable names only |

The decrypt key is `BACKUP_ENCRYPTION_KEY`. Keep it in a password manager **and** as a GitHub Actions secret.

Never commit a decrypted `.env` or `.db` file.
