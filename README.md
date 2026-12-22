# MeTi Pilates Booking

Reformer pilates studio booking for [meti-pilates.com](https://meti-pilates.com).

Clients pick a date and time, then pay at the studio. The site opens in Greek (`ΕΛ`); English is optional. Online checkout is off. Stripe is a future option.

## Quick facts

| | |
|---|---|
| **Brand** | MeTi Pilates |
| **Public site** | Homepage + `/book` |
| **Schedule** | Admin-editable. Demo seed: Tue/Thu 15:45–18:45, Sat 08:00–13:30 |
| **Booking window** | 8 weeks ahead by default (admin Hours) |
| **Capacity** | 3 clients per time slot by default (admin Hours) |
| **Currency** | EUR |
| **Timezone** | Asia/Nicosia |
| **Lead time** | 2 hours default, admin-editable on Hours (`0` = no lead time) |
| **Payments** | Pay at the studio |
| **Languages** | Greek default (`meti-lang`); English optional |
| **Local demo** | [docs/DEMO.md](docs/DEMO.md) |

## Quick start

```bash
cp .env.demo.example .env
pnpm install
pnpm demo:setup
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) → **Book**.

## Admin

| Page | URL | Purpose |
|------|-----|---------|
| Overview | `/admin` | This week’s board and today’s sessions |
| Bookings | `/admin/bookings` | Upcoming sessions and free a slot |
| Clients | `/admin/users` | Client names, phone, session dates |
| Hours | `/admin/schedule` | Open days, times, cancel window, lead time, capacity, booking window |
| Closures | `/admin/closures` | Cyprus holidays and extra days off |
| Website | `/admin/content` | Hero text, images, contact info |

Details: [docs/ADMIN.md](docs/ADMIN.md). Production backups live in a private ops repo. Public pointer: [deploy/OPS.md](deploy/OPS.md).

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production |
| `pnpm demo:setup` | Migrate + seed DB |
| `pnpm demo:setup -- --reset` | Re-seed schedule + services (keeps CMS) |
| `pnpm demo:setup -- --reset-content` | Reset website CMS to defaults |
| `pnpm test:unit` | Vitest |
| `pnpm test:e2e` | Playwright |
| `pnpm deploy:check:hetzner` | Validate `.env` for the VPS |
| `./scripts/close-resolved-issues.sh` | Close the Aug 2026 audit issues |

## Documentation

| Doc | Purpose |
|-----|---------|
| [docs/PROJECT.md](docs/PROJECT.md) | Architecture, APIs, DB, i18n |
| [docs/ADMIN.md](docs/ADMIN.md) | Admin calendar and website CMS |
| [docs/DEMO.md](docs/DEMO.md) | Local demo |
| [docs/HOSTING.md](docs/HOSTING.md) | Production hosting |
| [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md) | Google login, email, images |
| [deploy/README.md](deploy/README.md) | VPS deploy, CI, backups |
| [AGENTS.md](AGENTS.md) | Agent and CI notes |

## License

MIT — see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). Visitor summary: `/licenses`.
