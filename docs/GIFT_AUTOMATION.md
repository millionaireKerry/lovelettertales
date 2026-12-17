# Gift fulfilment

The static site runs on Netlify. Netlify Functions verify Stripe payments, store
orders and redemption details in private Netlify Blobs, and send transactional
email through Resend. The printable card remains editable in the browser; a
buyer can add a message and print or save a PDF. No Lovable service is required.

## Configuration and activation

Use the variable names in `.env.example`. Real keys belong only in Netlify secret
environment variables, scoped to Functions and the intended deploy context.
Production requires a Netlify production build of main, `LLT_MODE=live` and
a live Stripe key. The build embeds the public site ID in a server-only module.
At runtime that ID must match Netlify's SITE_ID. CONTEXT is build-only.
Previews cannot send live mail. Test mode uses a separate store and redirects
every message to `LLT_TEST_RECIPIENT`.

The Stripe restricted key needs read access to Checkout Sessions and their line
items, Payment Links, Payment Intents and Charges (plus read dependencies Stripe
requires for expanded resources). It does not need permission to refund, create
charges, edit customers, transfer money or change account settings. The Resend
key needs sending permission restricted to lovelettertales.com.

Verify the domain in Resend using its displayed DNS records. Preserve existing
Namecheap Private Email MX and SPF records. Use `gifts@lovelettertales.com` as
sender. Set the agreed primary inbox for LLT_OWNER_EMAIL and LLT_REPLY_TO.
LLT_OWNER_BACKUP_EMAIL optionally receives a blind copy of live owner alerts
only. Keep both private. Configure and confirm Netlify form notifications
separately for contact, personalisation and legacy redemption requests.
Disable click/open tracking for transactional gift messages: the links are
private redemption capabilities.

Configure Stripe's event destination at `https://lovelettertales.com/api/stripe-webhook`
for `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
Use the correct mode's endpoint signing secret.

Optional automatic delivery tracking uses Resend's endpoint at
`https://lovelettertales.com/api/resend-webhook` for email delivered, delivery
delayed, bounced, failed and complained events. Resend's webhook setup offers
event selection, but no domain filter. This account also serves other brands:
do not enable account-wide callbacks under permission limited to Love Letter
Tales customer data. Until that wider transfer is explicitly authorised or a
separate account is used, leave `RESEND_WEBHOOK_SECRET` unset and inspect gift
delivery in the Resend dashboard during the daily check. Sending and durable
send retries work without this optional callback; an accepted send is not proof
of delivery.

After a complete test purchase/redemption/delivery check, set the production
activation time to the actual go-live time in UTC, then enable automation and
redeploy. This boundary deliberately excludes old orders, including refunded or
disputed purchases. Do not backdate it or bulk resend historical transactions.

Update the six live gift Payment Links' completion redirects to
`https://lovelettertales.com/success.html?session_id={CHECKOUT_SESSION_ID}`.
The Stripe webhook is the primary delivery mechanism; closing the browser must
not prevent delivery. Existing monthly/annual payment links produce owner alerts
on initial checkout; recurring invoice payments are not gift purchases and are
not automated by this handler.

## What happens after purchase

1. Stripe confirms a paid Checkout Session. The server independently retrieves
   it, verifies the known Payment Link, price, quantity, currency and payment.
2. A durable order and one random 128-bit gift code per purchased quantity are
   created atomically. Duplicate or concurrent notifications reuse that order.
3. Resend receives a branded email for the buyer, containing printable card and
   redemption links, and a separate new-order alert for Kerry.
4. The recipient redeems the code, chooses Rose or Clara and enters their postal
   address. The server checks the payment again and records redemption once.
5. Kerry receives a fulfilment email; the recipient receives an acknowledgement.
   **The physical letters still need preparing and posting manually.**

Older short codes remain a manual Netlify form workflow. A code's appearance is
never proof of payment. Refunds or disputes prevent new automatic redemption.

## Monitoring and recovery

Netlify's `llt-orders-v1-live` Blobs store is the authoritative record. Use the
dashboard only while signed in; it contains private customer details and codes.
Order email state `accepted` means Resend accepted the send, not that a person
read it. The optional `delivery` field comes from signed Resend events; when the
callback is not configured, check the provider's dashboard. `redeemed` details
include a fulfilment status of `awaiting-preparation` until handled by the team.

Every ten minutes the scheduled function checks completed Checkout Sessions
created since activation in the past seven days as well as retrying known orders.
Only paid, validated Payment Links qualify. A missed webhook and a late webhook
use the same order record. Check the scheduled function logs for failures.
The activation time must be the true go-live time even if the webhook is down.

For a single earlier paid gift, first check the payment, older forms, the order
store, any manual gift and Resend delivery records. To prepare a private review
copy set LLT_RECOVER_PAYMENT_INTENT in the matching Netlify
context to that one payment ID and deploy. The next scheduled run verifies a
unique checkout, checks for refunds and disputes, then prepares a card for
the primary owner only. No customer email is queued for that payment.
Verify the owner alert in Resend. Remove the setting
and redeploy. The saved order remains redeemable with ongoing payment checks.
Never use this for a manual card that is already in circulation.

Transient failures stay
pending with a stable idempotency key and immutable email payload. A failed or
ambiguous send older than 23 hours becomes `attention`, because Resend retains
idempotency keys for only 24 hours. Check Resend before any manual reissue.
Permanent provider rejections also require review. When delivery callbacks are
enabled, bounced customer messages queue one owner alert. Otherwise, review
bounces in Resend during the daily check. If the mail provider itself is unavailable, inspect the
Netlify records and Stripe webhook failures; do not assume silence means success.

The separate Codex daily check runs at 9am Europe/London and requires the local
Codex app/computer and access to the signed-in sources. It checks payments,
redemptions, missing email, enquiries and disputes; it does not send emails or
issue refunds. This check does not replace the server-side payment webhook.

## Validation

`npm test` covers paid versus unpaid/old/refunded/disputed orders, concurrent
events, quantities, durable retries, the idempotency expiry boundary, duplicate
redemption, country validation, private data minimisation, escaping, webhook
signatures and browser endpoint validation. `npm run build` publishes only public
assets; server code, configuration, tests and local administration are excluded.

Before enabling live delivery, also test a real Stripe test-mode checkout through
the deployed functions and observe the gift and redemption emails in Resend and
the designated test inbox. Automated local tests do not prove external keys,
DNS, webhook configuration or inbox delivery.
