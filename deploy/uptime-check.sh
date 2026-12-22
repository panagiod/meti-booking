#!/usr/bin/env bash
# One outside check of the public studio site. Used by GitHub Actions Uptime.
# Exit 0 when the site answers. Exit 1 when a required page fails.
set -euo pipefail

SITE="${SITE:-https://meti-pilates.com}"
STATE="${UPTIME_STATE:-.uptime-state.json}"

failed=0
check() {
  local path="$1"
  local label="$2"
  local code
  code=$(curl -sS -o /tmp/uptime-body -w "%{http_code}" --max-time 20 -A "MeTi-Uptime/1.0" "${SITE}${path}" || echo "000")
  if [[ "$code" =~ ^(200|307|308)$ ]]; then
    echo "ok ${label} (${code})"
  else
    echo "FAIL ${label} returned HTTP ${code}"
    failed=1
  fi
}

check "/" "Homepage"
check "/book" "Booking page"
check "/api/studio" "Studio API"
check "/api/health" "Health API"

export UPTIME_FAILED="$failed"
export UPTIME_STATE="$STATE"
python3 << 'PY'
import json, os, urllib.request
from datetime import datetime, timezone

failed = os.environ.get("UPTIME_FAILED") == "1"
current = ["down"] if failed else []
state_path = os.environ["UPTIME_STATE"]
try:
    previous = json.load(open(state_path))
except Exception:
    previous = {"ids": [], "lastSentAt": None}

recovered = bool(previous.get("ids")) and not current
send = False
if recovered:
    send = True
elif current:
    last = previous.get("lastSentAt")
    if not last or any(item not in previous.get("ids", []) for item in current):
        send = True
    else:
        elapsed = datetime.now(timezone.utc) - datetime.fromisoformat(last)
        send = elapsed.total_seconds() >= 6 * 60 * 60

sent_at = previous.get("lastSentAt")
key = os.environ.get("RESEND_API_KEY", "").strip()
to_raw = os.environ.get("STUDIO_NOTIFICATION_EMAIL", "").strip() or "tyrri_meropi@hotmail.com"
to = [part.strip() for part in to_raw.replace(";", ",").split(",") if part.strip()]

if send and key:
    if recovered:
        subject = "MeTi Pilates is healthy again"
        html = "<p>The public site looks healthy again. No action needed.</p>"
    else:
        subject = "MeTi Pilates needs attention (downtime)"
        html = (
            "<p>https://meti-pilates.com did not answer from the uptime check.</p>"
            "<p>This usually means the VPS, Caddy, or Cloudflare is down. "
            "Check the host from your password manager or the private ops runbook.</p>"
        )
    payload = json.dumps({
        "from": os.environ.get("EMAIL_FROM", "MeTi Pilates <bookings@meti-pilates.com>"),
        "to": to,
        "subject": subject,
        "html": html,
    }).encode()
    req = urllib.request.Request(
        "https://api.resend.com/emails",
        data=payload,
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        urllib.request.urlopen(req, timeout=20)
        sent_at = datetime.now(timezone.utc).isoformat()
        print("Sent ops alert email")
    except Exception as error:
        print(f"Could not send ops alert email: {error}")
elif send and not key:
    print("Site needs attention, but RESEND_API_KEY is not a GitHub secret, so no email was sent.")
else:
    print("No email needed")

json.dump({"ids": current, "lastSentAt": sent_at}, open(state_path, "w"))
PY

if [[ "$failed" -eq 1 ]]; then
  exit 1
fi
