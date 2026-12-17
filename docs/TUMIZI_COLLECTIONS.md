# Kenvision × Tumizi production collections

Configured 17 December 2026. This integration belongs to the rebuilt Nuxt/Payload Kenvision platform.

**Since the evening of 17 December it is connected to the site going live** (`/var/www/kenvision-staging`, CMS on port 3013). That stack reads its own root-only copy, `/var/www/kenvision-staging/shared/tumizi.env`. The callback address registered with Tumizi is unchanged: an exact-match Nginx location on `cms.kenvisiontechniks.com` passes `/api/tumizi/webhook` to port 3013. The older stack on port 3003 no longer receives notifications; it never had a booking or payment. Checked after the move: correct wallet, signed notification 200, forged and unsigned 401, unknown booking 404. No money has been moved.

 The public apex/www domain was temporarily restored to the old WordPress host on 15 December; this work does not change that DNS or integrate the legacy WordPress checkout.

## Production account

| Item | Value |
| --- | --- |
| Tumizi organisation | Kenvision, ID 82 |
| Production application | Kenvision Platform, ID 17 |
| Default wallet | Kenvision Collections, ID 113 |
| Wallet account / STK brand reference | KENVISION |
| Tumizi Paybill | 4044125 |
| Enabled module | Payments & Expenses only (catalogue expense-management → payments) |
| Collection fee | 1%, paid by Kenvision; no extra customer collection fee |
| Payout fees | Tumizi default tariffs; no organisation-specific override |
| Automatic settlement | Not enabled |
| API permissions | partner_payments:create, partner_payments:read, partner_wallet:read |
| Callback | https://cms.kenvisiontechniks.com/api/tumizi/webhook |

Andrew's existing Tumizi identity kariukia225@gmail.com has organisation Admin access; the organisation uses its existing tenant root. No new login or password was created. Select Kenvision from the Tumizi organisation switcher. The app credential has no withdrawal/payout, merchant creation or refund scopes. Payments & Expenses still supports staff operations according to their permissions and configured payout tariffs.

The production wallet API was called from the Kenvision server and returned the expected wallet ID and zero balance. A real signed no-op notification from Tumizi to Kenvision returned 200; an unsigned notification returned 401. The production CMS reports online collections configured, and a nonexistent booking returns 404 without attempting collection. No STK prompt, deposit, payout or balance adjustment was made for verification. For example, a KES 1,000 collection charges the customer KES 1,000; the 1% business fee is KES 10, accounted for by Tumizi separately from the gross payment. Payout fees follow the default amount/method bands at payout time.

## Customer experience

1. Choose an intake and submit a booking using the existing application flow.
2. Look up the application using the booking reference and matching email.
3. Select an M-Pesa prompt or Paybill/account payment and enter a Kenyan M-Pesa number.
4. For STK, complete the phone prompt and check payment status. A prompt being accepted is not a successful payment.
5. For Paybill, use the Paybill and **payment-specific account number returned for this booking**, then check status. The account has an expiry and can report a remaining amount for partial payments.
6. An exact, completed, verified payment with one receipt and a ledger transaction automatically confirms the booking and runs the existing student/account/enrolment/invitation flow.
7. Partial, late, overpaid, split, reversed/refunded and mismatched payments require staff reconciliation. Group trainee details and intake capacity must be complete before automatic access can be granted.

Do not publish KENVISION as the booking's payment-specific account. A generic transfer to that wallet account credits the wallet but does not identify an individual application. Such transfers need manual matching in Tumizi and Kenvision. Use the generated account shown by the booking payment screen for automatic attribution.

Whole KES amounts from 1 to 250,000 are supported; the server calculates the total from the intake fee and trainee count. Browser-supplied amounts are ignored. USD and other currencies require staff arrangements. There is no automatic FX conversion or installment agreement. The API's partial-payment state does not grant access.

An application already awaiting manual review of an earlier payment cannot silently start another online payment. Failed/cancelled/expired attempts can be retried; ambiguous active attempts reuse their stored reference and idempotency key. Check status before retrying a payment.

Returning students use the same payment component after Portal → Book a class and from pending bookings under Portal → Payments. Their bookings still use their own linked student details and the same server-side payment verification.

## Data flow and protections

After a request passes Turnstile, the server returns a signed ticket valid for 45 minutes for that reference and email. The payment page uses it to call `/api/collections/poll` every 4 seconds (10 after two minutes) and shows the result without any clicking; the CMS asks Tumizi at most every ten seconds per booking and otherwise answers from the stored notification.

The browser calls Nuxt `/api/collections/collect` or `/api/collections/status`. Nuxt applies origin checks, rate limits and Turnstile, then forwards the booking details with the existing trusted server header. Payload independently checks the reference/email pair and server-side amount. Only Payload holds the Tumizi API key.

Payload persists a payment attempt in the application's private, read-only **Tumizi** JSON field before contacting Tumizi. Application row locks serialize competing requests. Each attempt has an immutable random external reference, amount, method and timestamp. Tumizi receives that same reference as the idempotency key. A timeout is not treated as a failed payment or permission to submit a new unrelated attempt.

Tumizi notifications are checked using HMAC-SHA256 of `timestamp.rawBody`, constant-time comparison and a five-minute freshness window. The verifier accepts raw JSON and the canonical unescaped representation used by the deployed Tumizi signer, because its HTTP client escapes JSON after signing. A mocked production-sender check established that difference; tampering is still rejected. Even a correctly signed notification causes a fresh authenticated API read. The reconciliation compares external reference, Kenvision wallet ID, KES currency and gross amount; successful automatic admission also requires the exact received amount, receipt number, ledger transaction and no review reason/split receipts.

Staff (Site Settings → Email Settings) are emailed once for each new booking, and once for each payment, saying whether it was confirmed automatically or needs attention.

Booking confirmation uses the existing transaction and application lock. Payment uniqueness and already-confirmed checks prevent duplicate admission records on repeated notifications. Internal verified-payment confirmation is not available through the public request body. Staff retain their normal manual confirmation action. The payment record notes that it was confirmed against Tumizi.

Reversals/refunds are surfaced for staff review; this integration does not initiate refunds, automatically reverse student access, or rewrite a previous accounting history. Staff must reconcile the actual Tumizi ledger and any entitlement decision before acting. Receipts and provider snapshots are private staff data; the browser receives only a safe payment summary.

## CMS operations

Open Admissions → Applications → the booking. Inspect **Tumizi** for attempts, authoritative status, receipts and any review message. Received payments that need manual follow-up enter payment-submitted so they appear in the existing payment-review queue. Use Confirm payment & grant access after resolving the issue, checking the gross amount, currency and receipt against Tumizi. Do not create a duplicate Payment record or adjust wallet balances to conceal a mismatch.

Automatic confirmation creates/reuses the student and account, links enrolment, grants course entitlements and attempts the setup invitation. Paid group bookings with incomplete named trainees and bookings exceeding capacity remain for staff review. Payment collection and mail delivery are separate: a received payment may be recorded even when the invitation email cannot be delivered.

## Deployment and secrets

Deployed images: `kenvision-client-cms:20261217-tumizi-verified` and `kenvision-client-site:20261217-tumizi-complete`. The additive migration is applied and recorded.

Production credentials were issued on the Tumizi server and transferred directly into the Kenvision server's root-only `/var/www/kenvision/shared/tumizi.env`. No credentials are in the repository, browser, public Nuxt configuration or this guide. The client Compose CMS service reads that file alongside its existing cms.env. The source .env.example contains names only. Backups now include shared/*.env, with the same restricted backup permissions.

Variables: TUMIZI_API_URL, TUMIZI_API_KEY, TUMIZI_WEBHOOK_SECRET, TUMIZI_WALLET_ID, TUMIZI_APP_ID. The API origin is pinned to https://api.tumizi.africa/api/partner/v1. Root-only issuance/recovery data also remains on Tumizi production; rotate via the production app if compromised and update the destination secret file, never send values through chat.

Migration `20261217_kenvision_tumizi` adds only applications.tumizi (jsonb). The live database predates migration baselining and contains a dev marker; **do not run the original initial CREATE TABLE migration over it**. Apply only the reviewed additive migration and record it. Keep backups and previous images. A code rollback keeps the column/data and new customer payments; never restore a stale database as a routine rollback.

## Acceptance and activation

Five Tumizi checks and fourteen existing server-security checks passed, along with the app typechecks and production builds. Automated mocked checks cover invalid/stale/future signatures, reference/amount/currency/wallet mismatch, server-derived totals, persistence before initiation, repeated initiation, untrusted requests, callback body spoofing and duplicate notifications. Existing server security checks cover origin enforcement, sessions, student isolation, protected files, reset/logout and form/rate protections. No real-money provider test was performed.

Turnstile was configured on 17 December with a genuine Managed widget allowing the production apex/www hostnames. The public key is rendered, the secret is absent from HTML, and invalid/missing tokens return 400 before collection. A solved visitor challenge has not been exercised on the replacement site while DNS remains on WordPress.

Before opening to customers: configure and verify email delivery, approve dates/fees/payment policies, and resolve the legacy social-link migration before changing public DNS. Then run a separately agreed small live payment through STK and a payment-specific Paybill account, reconciling each receipt, gross wallet credit, 1% fee debit, booking, enrolment and invitation. Do not claim live end-to-end acceptance from a green build or the read-only wallet check.

The WordPress site currently continues to serve the public domain. This integration is installed in the preserved replacement platform and its CMS; it does not replace the old site's existing collection mechanism. No Git commit or push was requested in this task.
