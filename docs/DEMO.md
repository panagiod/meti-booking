# Local demo

Run the reformer booking app locally.

## Setup

```bash
cp .env.demo.example .env
pnpm install
pnpm demo:setup
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

`demo:setup` seeds users, the reformer service, the Tue/Thu/Sat schedule, and website content on first run. Re-running it keeps admin calendar, closures, and CMS changes.

| Flag | Effect |
|------|--------|
| `--reset` | Re-seed schedule + services (keeps CMS and closures) |
| `--reset-content` | Reset website CMS to code defaults |

Production seed is blocked unless `ALLOW_DEMO_SEED=1` and `DEMO_PASSWORD` are set.

## Demo accounts

Password locally: `Demo1234!` (override with `DEMO_PASSWORD`).

| Role | Email | Use |
|------|-------|-----|
| Client | `client@demo.meti-booking.local` | Book at `/book` |
| Instructor | `tyrri_meropi@hotmail.com` | Studio instructor |
| Admin | `admin@demo.meti-booking.local` | `/admin` |

## What works locally

Homepage, `/book`, guest checkout, email/password login, admin Hours/Closures/CMS, Greek default, EUR, Asia/Nicosia, 2 hour lead time. Online payments stay off. Google login needs real OAuth credentials.

## Walkthrough

1. Homepage opens in Greek. Optional English.
2. Book a slot. Capacity shows remaining places.
3. Checkout as guest. Pay at the studio.
4. Sign in as admin. Change hours, add a closure, edit homepage copy, upload an image.
5. Hard-refresh the homepage to see CMS changes.

## Reset

```bash
rm -f data.db data.db-journal
pnpm demo:setup
```

Schedule only: `pnpm demo:setup -- --reset`  
CMS only: `pnpm demo:setup -- --reset-content`

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Auth errors | Check `BETTER_AUTH_SECRET` and URLs in `.env` |
| `/book` fails | Public APIs must stay allowlisted in `src/proxy.ts` |
| CMS text unchanged | Click **Save changes**; hard-refresh |
| Old schedule | `pnpm demo:setup -- --reset` or edit `/admin/schedule` |
