# Integrations

## Images

Defaults: `/public/images/hero.jpg` and `/public/images/reformer.jpg`. The live site uses URLs from admin CMS (`studio_content`).

Admins upload replacements at `/admin/content`.

| Environment | Storage |
|-------------|---------|
| Local | `public/uploads/studio/` |
| Hetzner VPS | `SELF_HOSTED=1` → local disk |
| Vercel | `BLOB_READ_WRITE_TOKEN` |

API: `POST /api/admin/studio/upload`. Use `/public/images/` or admin uploads. Do not use external image URLs.

OG image: `src/app/opengraph-image.tsx`. Fallback: `public/og-image.png`.

## Google login

The Google button appears only when real `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. Setup: [deploy/GOOGLE_OAUTH.md](../deploy/GOOGLE_OAUTH.md).

Production callback: `https://meti-pilates.com/api/auth/callback/google`.

A Google sign-in creates a client account. Promote an existing user with Actions → **Promote Admin**. See [ADMIN.md](./ADMIN.md).

## Email

Booking confirmations, studio alerts, reminders, and password reset use Resend. Setup: [deploy/RESEND.md](../deploy/RESEND.md).

```bash
RESEND_API_KEY=re_...
EMAIL_FROM="MeTi Pilates <bookings@meti-pilates.com>"
STUDIO_NOTIFICATION_EMAIL=studio@example.com
```

Without `RESEND_API_KEY`, bookings still work and no emails are sent.

GitHub **Uptime** can also email if `RESEND_API_KEY` is stored as an Actions secret. The server `.env` copy is not visible to Actions.

## Payments

Online checkout is off. Clients book and pay at the studio. `PAYMENTS_ENABLED` stays unset or `0`.

Pricing still comes from `GET /api/checkout/quote`. Currency is EUR. Stripe is a future option.

## Language

Greek by default (`meti-lang`). English is optional. Greek dates use genitive with a day (`3 Σεπτεμβρίου`). Transactional emails are still English.
