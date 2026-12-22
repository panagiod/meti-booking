# MeTi Pilates Booking

**Reformer pilates studio booking** — [meti-booking](https://github.com/panagiod/meti-booking) stack (Next.js 16, Prisma, better-auth).

Book **reformer sessions** online: pick a date and time, then pay at the studio.  
**Greek by default** (`ΕΛ`), with optional English (`EN`). Stripe is a future option; online checkout is off.

> 📖 **Full reference:** [docs/PROJECT.md](docs/PROJECT.md) · **Admin:** [docs/ADMIN.md](docs/ADMIN.md) · **Hosting:** [docs/HOSTING.md](docs/HOSTING.md) · **Email:** [deploy/RESEND.md](deploy/RESEND.md)

---

## Quick facts

| | |
|---|---|
| **Brand** | MeTi Pilates |
| **Production site** | https://meti-pilates.com |
| **Public site** | Homepage + `/book` |
| **Schedule** | Tue, Thu, Sat (see `studio-schedule.ts`; admin-editable) |
| **Booking window** | 8 weeks ahead by default (admin Hours) |
| **Capacity** | 3 clients per time slot by default (admin Hours) |
| **Currency** | EUR (€) |
| **Timezone** | Asia/Nicosia (Cyprus) |
| **Booking lead time** | 2 hours default, admin-editable on Hours (`0` = no lead time) |
| **Payments** | Pay at the studio. Stripe is a future option; online checkout is off |
| **Languages** | Greek default (`meti-lang`); EN optional. Noto Sans / GFS Didot |
| **Local demo** | See [docs/DEMO.md](docs/DEMO.md) |

---

## Quick start

```bash
cp .env.demo.example .env
pnpm install
pnpm demo:setup
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) → **Book**.

---

## Admin (studio owner)

| Page | URL | Purpose |
|------|-----|---------|
| **Overview** | [/admin](http://localhost:3000/admin) | This week’s board and today’s sessions |
| **Bookings** | [/admin/bookings](http://localhost:3000/admin/bookings) | Upcoming sessions and free a slot |
| **Clients** | [/admin/users](http://localhost:3000/admin/users) | Client names, phone, session dates |
| **Hours** | [/admin/schedule](http://localhost:3000/admin/schedule) | Weekly open days, times, cancel window, minimum notice, places per class, booking window |
| **Closures** | [/admin/closures](http://localhost:3000/admin/closures) | Cyprus holidays and extra days off |
| **Website** | [/admin/content](http://localhost:3000/admin/content) | Hero text, images, contact info |

See [docs/ADMIN.md](docs/ADMIN.md) for details.

Production backups live in a **private** ops repo. Public pointer: [deploy/OPS.md](deploy/OPS.md).

---

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production |
| `pnpm demo:setup` | Migrate + seed DB (users, schedule, CMS content) |
| `pnpm demo:setup -- --reset` | Re-seed schedule + services (keeps CMS) |
| `pnpm demo:setup -- --reset-content` | Reset website CMS to defaults |
| `pnpm test:unit` | Vitest |
| `pnpm test:e2e` | Playwright |
| `pnpm exec tsx scripts/generate-brand-assets.ts` | Regenerate favicons + OG image |
| `pnpm exec tsx scripts/reset-studio-schedule.ts` | Reset schedule to Tue/Thu/Sat seed times |
| `pnpm deploy:check` | Validate production env vars (Vercel) |
| `pnpm deploy:check:hetzner` | Validate `.env` for Hetzner VPS |
| `./scripts/close-resolved-issues.sh` | Close fixed GitHub issues (#1, #8, #9, #11–#31) |

---

## Tech stack

- Next.js 16 · React 19 · TypeScript
- SQLite · Prisma 7
- better-auth
- Tailwind 4 · `studio.css`
- DB-backed CMS (`StudioContent` model)
- Pay at the studio (online checkout off; Stripe later)

---

## Project structure

```
src/
  app/(marketing)/       # Homepage, /book
  app/(platform)/admin/  # schedule, content, …
  lib/
    site-config.ts       # Code defaults (EUR, default capacity and window)
    studio-content*.ts   # CMS logic
    studio-schedule.ts   # Calendar defaults
    timezone.ts          # Asia/Nicosia slot times
    booking-config.ts    # Lead hours, cancel hours, capacity, booking window
    date-locale.ts       # Greek months (genitive with a day)
    client-phone.ts      # Optional phone at checkout / profile
    proxy.ts             # Auth middleware (public routes)
  i18n/locales/          # EN + EL copy (fallbacks; site opens in EL)
  components/landing/    # Hero, navbar, footer
public/images/           # Default photos
public/uploads/studio/   # Admin-uploaded images (local dev)
```

---

## Documentation

| Doc | Purpose |
|-----|---------|
| [**docs/HOSTING.md**](docs/HOSTING.md) | **Production hosting hub** — Hetzner VPS (~€6/mo) |
| [**deploy/HETZNER.md**](deploy/HETZNER.md) | Hetzner step-by-step deploy guide |
| [docs/CHEAPEST_HOSTING.md](docs/CHEAPEST_HOSTING.md) | Cost comparison ($0 vs real business) |
| [**docs/PROJECT.md**](docs/PROJECT.md) | Complete architecture & API reference |
| [**docs/ADMIN.md**](docs/ADMIN.md) | Calendar + website CMS |
| [docs/DEMO.md](docs/DEMO.md) | Demo walkthrough |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | All deploy phases (free → domain → VPS) |
| [deploy/VERCEL.md](deploy/VERCEL.md) | Vercel checklist |
| [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md) | OAuth, payments, images |
| [docs/RESOLVED_ISSUES.md](docs/RESOLVED_ISSUES.md) | Audit fixes + GitHub issue close script |
| [AGENTS.md](AGENTS.md) | Cursor / CI notes |

---

## License

MIT — see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). Visitor summary: `/licenses`.
