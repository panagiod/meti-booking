# MeTi Pilates — project reference

Repo name: `meti-booking` (legacy advisory marketplace). Public product: **MeTi Pilates**, reformer-only studio booking.

## Current product

| Area | State |
|------|--------|
| Customer site | Homepage, `/book`, login, checkout |
| Session | Reformer, 45 min, €10 |
| Languages | Greek by default; English optional. Cookie `meti-lang` |
| Currency | EUR |
| Timezone | Asia/Nicosia (`STUDIO_TIMEZONE`) |
| Capacity | 3 per slot default; admin Hours |
| Booking window | 8 weeks default; admin Hours |
| Lead time | 2 hours default; admin Hours; `0` disables |
| Cancel window | 12 hours default; admin Hours |
| Schedule | Admin Hours + Closures. Demo seed: Tue/Thu 15:45–18:45, Sat 08:00–13:30 |
| CMS | `/admin/content` — text, images, contact |
| Fonts | DM Sans / Noto Sans body; Cormorant Garamond / EB Garamond headlines |
| Greek dates | Day + month is genitive (`3 Σεπτεμβρίου`); month-only is nominative |
| Payments | Pay at the studio. Online checkout is off |
| Legacy | `/services`, `/advisor/*`, LiveKit |

## Booking flow

```
/  →  /book  →  date  →  time  →  confirm  →  /checkout
```

- Reformer is auto-selected.
- Guest checkout uses email and an optional phone. Login is not required.
- Slots show remaining spots or Full / Γεμάτο.
- `POST /api/appointments` enforces capacity in a serializable transaction (409 if full).
- Server validates schedule, closures, lead time, and capacity.
- Price comes from `GET /api/checkout/quote`.

## Source of truth

| Concern | Live source | Defaults |
|---------|-------------|----------|
| Homepage copy | DB `studio_content` | `src/i18n/locales/{en,el}.ts` |
| Images and contact | DB `studio_content` | `src/lib/site-config.ts` |
| Weekly hours | DB `advisor_schedule` | `src/lib/studio-schedule.ts` |
| Capacity / window / lead time | DB `instructor_profiles` | `src/lib/booking-config.ts` |
| Timezone | `STUDIO_TIMEZONE` | `Asia/Nicosia` |
| Reformer service | DB `advisor_services` | `scripts/demo-setup.ts` |

## Key files

| File | Purpose |
|------|---------|
| `src/lib/site-config.ts` | Brand defaults, EUR, capacity, window |
| `src/lib/studio-content.ts` | CMS types, defaults, merge |
| `src/lib/studio-content-server.ts` | DB CRUD for `StudioContent` |
| `src/lib/date-locale.ts` | Greek month names |
| `src/lib/booking-config.ts` | Lead hours, cancel hours, capacity, window |
| `src/lib/slots.ts` | Slot generation and capacity |
| `src/lib/slot-booking.ts` | Server-side slot validation |
| `src/lib/timezone.ts` | Asia/Nicosia slot times |
| `src/proxy.ts` | Auth middleware and public allowlist |
| `src/lib/admin-auth.ts` | `requireAdminSession()` |
| `src/app/api/checkout/quote/route.ts` | Server-side pricing |
| `src/app/(marketing)/book/page.tsx` | Booking UI |

`/api/advisors` and `/api/services` must stay on the proxy public allowlist or guest `/book` breaks.

## Database

| Model | Purpose |
|-------|---------|
| `StudioContent` | Singleton CMS row `id="default"` |
| `AdvisorSchedule` | Weekly hours, lunch, gap |
| `BlockedTime` | Closures |
| `AdvisorService` | Reformer session |
| `Appointment` | Bookings; cancelled rows keep `cancelReason` / `cancelledAt` |
| `AdvisorProfile` | Studio instructor |

## APIs

### Public

| Method | Route | Purpose |
|--------|-------|---------|
| `GET` | `/api/studio` | Instructor ID + studio name |
| `GET` | `/api/studio/content` | CMS content |
| `GET` | `/api/advisors/[id]` | Schedule + reformer service |
| `GET` | `/api/slots` | Slots with capacity |
| `GET` | `/api/checkout/quote` | Price breakdown |
| `POST` | `/api/auth/*` | better-auth |
| `POST` | `/api/appointments` | Create booking |

### Admin

| Method | Route | Purpose |
|--------|-------|---------|
| `GET/PUT` | `/api/admin/studio/schedule` | Weekly hours |
| `GET/POST/DELETE` | `/api/admin/studio/blocked-times` | Closures |
| `GET/PUT` | `/api/admin/studio/content` | Website CMS |
| `POST` | `/api/admin/studio/upload` | Image upload |
| `GET` | `/api/admin/studio/appointments` | Upcoming bookings; `?view=cancelled` returns the last 100 cancellations |

## Internationalization

- Locales: `en`, `el`. Default `el`.
- Cookie: `meti-lang`.
- Customer site, client dashboard, and studio admin are translated.
- Transactional emails are still English.
- Leftover marketplace pages (`/admin/blog`, invoices, config) stay English.

## Environment

Local: `.env.demo.example`. Production: `deploy/env.production.example`.

| Variable | Notes |
|----------|-------|
| `DATABASE_URL` | SQLite `file:…/data.db` |
| `BETTER_AUTH_SECRET` / `BETTER_AUTH_URL` | Auth |
| `STUDIO_TIMEZONE` | Default `Asia/Nicosia` |
| `ENCRYPTION_KEY` | Required in production |
| `CRON_SECRET` | Cron endpoints fail closed without it |
| `SELF_HOSTED=1` | VPS local disk uploads |
| `GOOGLE_CLIENT_ID/SECRET` | Optional — [deploy/GOOGLE_OAUTH.md](../deploy/GOOGLE_OAUTH.md) |
| `RESEND_API_KEY` | Optional — [deploy/RESEND.md](../deploy/RESEND.md) |
| `PAYMENTS_ENABLED` | Leave unset/`0` |

## Commands

```bash
cp .env.demo.example .env
pnpm install
pnpm demo:setup
pnpm dev
pnpm test:unit
pnpm test:e2e
```

Demo accounts and flags: [DEMO.md](./DEMO.md). Production hosting: [HOSTING.md](./HOSTING.md).

## Related docs

| Doc | Contents |
|-----|----------|
| [README.md](../README.md) | Quick start |
| [ADMIN.md](./ADMIN.md) | Admin calendar and CMS |
| [DEMO.md](./DEMO.md) | Local demo |
| [HOSTING.md](./HOSTING.md) | Production hosting |
| [INTEGRATIONS.md](./INTEGRATIONS.md) | Google login, email, images |
| [AGENTS.md](../AGENTS.md) | Agent notes |
