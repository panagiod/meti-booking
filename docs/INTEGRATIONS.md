# Integrations — MeTi Pilates

## Images

### Default (bundled)

- `/public/images/hero.jpg`
- `/public/images/reformer.jpg`

Code defaults in `src/lib/site-config.ts`. **Live site** uses URLs from admin CMS (`studio_content` table).

### Admin uploads

Admins replace images at **`/admin/content`** → Images & contact tab.

| Environment | Storage |
|-------------|---------|
| Local dev | `public/uploads/studio/` |
| **Hetzner VPS** | `SELF_HOSTED=1` → persistent volume at `/app/public/uploads/studio/` |
| Vercel production | **Vercel Blob** — `BLOB_READ_WRITE_TOKEN` required (503 without it) |

API: `POST /api/admin/studio/upload` (fields: `file`, `imageKey` = `hero` \| `reformer`).

See [docs/HOSTING.md](./HOSTING.md) for VPS setup.

### OG image & favicons

- Dynamic: `src/app/opengraph-image.tsx` (hero photo + MeTi copy)
- Static fallback: `public/og-image.png`
- Regenerate icons: `pnpm exec tsx scripts/generate-brand-assets.ts`

`next.config.ts` sets `images.unoptimized: true` for standalone/Cloudflare tunnel deploys.

Do not use external Unsplash URLs — many return 404.

---

## Google login

Code is **fully implemented** (better-auth). The Google button appears only when real credentials are set (not demo placeholders).

### Enable Google OAuth

See **[deploy/GOOGLE_OAUTH.md](../deploy/GOOGLE_OAUTH.md)** for the full checklist.

Quick steps:

1. [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials)
2. OAuth 2.0 Client ID (Web)
3. **Authorized JavaScript origins:** your public URL + `http://localhost:3000`
4. **Authorized redirect URIs:** `{URL}/api/auth/callback/google`
5. Set env vars:

   ```
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   BETTER_AUTH_URL=https://your-domain.com
   NEXT_PUBLIC_BETTER_AUTH_URL=https://your-domain.com
   APP_URL=https://your-domain.com
   ```

6. Redeploy

Validate production env before deploy:

```bash
BETTER_AUTH_URL=https://your-app.vercel.app \
NEXT_PUBLIC_BETTER_AUTH_URL=https://your-app.vercel.app \
DATABASE_URL=... BETTER_AUTH_SECRET=... CRON_SECRET=... \
pnpm deploy:check
```

> Tunnel URLs (`*.trycloudflare.com`) change when the VM restarts — update OAuth + env each time.

### Demo without Google

| Email | Password |
|-------|----------|
| `client@demo.meti-booking.local` | `Demo1234!` |

---

## Email (Resend)

Transactional email (booking confirmations, studio alerts, 24h reminders) uses **Resend**.

See **[deploy/RESEND.md](../deploy/RESEND.md)** for domain verification, API key, env vars, and testing.

Quick env vars:

```bash
RESEND_API_KEY=re_...
EMAIL_FROM="MeTi Pilates <bookings@meti-pilates.com>"
STUDIO_NOTIFICATION_EMAIL=studio@example.com
```

Without `RESEND_API_KEY`, bookings work but no emails are sent.

---

## Payments

### Current: pay at the studio

Online checkout is **off**. Clients book a reformer session and pay at the studio. `PAYMENTS_ENABLED` stays unset/`0` in production.

Pricing is still computed server-side via `GET /api/checkout/quote`. Currency: **EUR**.

Mercado Pago code remains in the repo but is not used for the studio.

### Future option: Stripe

Stripe is a later option, not part of the current release. Do not enable online payments until that work is scheduled.

---

## Internationalization

- Locales: `en`, `el` in `src/i18n/` — site opens in **Greek**
- Cookie: `meti-lang`
- Provider: root layout (`LocaleProvider`)
- Customer site, client dashboard, and studio admin are translated
- **Greek dates:** day + month is genitive (`3 Σεπτεμβρίου`); month-only is nominative — `src/lib/date-locale.ts`
- FAQ, privacy, terms, cookies, cancellations, and licenses follow the site language
- Transactional emails are still English

---

## Security integrations

| Concern | Env / file |
|---------|------------|
| MP token encryption | `ENCRYPTION_KEY` → `src/lib/encryption.ts` |
| Cron auth | `CRON_SECRET` → fail-closed in production |
| Admin guard | `src/lib/admin-auth.ts`, `admin/layout.tsx` |
| Public route allowlist | `src/proxy.ts` |

---

## Quick checklist (demo tunnel)

| Feature | Status | Notes |
|---------|--------|-------|
| Images | ✅ | Local `/public/images/` |
| Email login | ✅ | Demo accounts |
| Greek UI | ✅ | EN \| ΕΛ switcher |
| Greek dates | ✅ | Genitive with a day on `/book` |
| Reformer booking | ✅ | `/book` only |
| Slot capacity | ✅ | Admin Hours; default `siteConfig.slotCapacity` (3) |
| Booking window | ✅ | Admin Hours; default `siteConfig.bookingWeeksAhead` (8 weeks) |
| EUR pricing | ✅ | `siteConfig.currency` |
| Asia/Nicosia TZ | ✅ | `STUDIO_TIMEZONE` |
| Google login | ❌ | Real OAuth needed |
| Payments | Pay at studio | Online checkout off; Stripe later |
| Blob uploads (prod) | ❌ | Needs `BLOB_READ_WRITE_TOKEN` |
