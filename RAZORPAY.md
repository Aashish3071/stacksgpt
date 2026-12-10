# Razorpay subscriptions

StacksGPT uses Standard Checkout with Razorpay Subscriptions for recurring
Starter and Pro access, alongside Paddle. Orders checkout is for individual
payments. Subscription checkout returns a subscription ID and uses the
payment_id + "|" + stored_subscription_id HMAC signature.

## Setup

1. Apply the Drizzle migration with npm run db:migrate against a staging
   database first. Production Vercel builds already run the migration script.
2. Configure the four monthly/yearly Starter/Pro plans in the Razorpay test
   dashboard. Set the corresponding RAZORPAY_PLAN_* IDs in .env and Vercel.
   The UI fetches their exact prices and currencies. No USD-to-INR conversion
   or exchange rate is assumed. Amounts must be at least 100 minor units.
   This integration supports INR, USD, EUR and GBP, subject to account support.
3. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server.
   RAZORPAY_CHECKOUT_TESTERS can restrict rollout to named account emails.
4. Create a separate webhook secret and set RAZORPAY_WEBHOOK_SECRET.
   The endpoint is https://app.stacksgpt.com/api/razorpay/webhook.
   Subscribe to subscription.authenticated, subscription.activated,
   subscription.charged, subscription.pending, subscription.halted,
   subscription.cancelled, subscription.completed, subscription.paused and
   subscription.resumed.
5. Start npm run dev, sign in and open a website's Plan page. The Razorpay
   section appears only when all four plan IDs, both API keys and the webhook
   secret are configured. Finish a sandbox payment through the modal.

## Lifecycle

POST /api/razorpay accepts quote, create, verify, refresh and cancel actions.
All actions require an owner session, same-origin request and an owned site.
Amounts and provider plan IDs are selected by the server.

The database binds each subscription to a site before checkout opens. A
site row lock serializes creation and reconciliation across server instances.
Callbacks and signed webhooks fetch provider state and paid invoices before
updating plan_until. Repeated notifications use the same paid period.
Unpaid invoices do not extend access. A refresh control recovers missed
callbacks or delayed notifications.

Subscriptions have 120 monthly cycles or 10 annual cycles. Cancellation
stops future charges immediately and preserves the confirmed paid period.
To change Razorpay plans, stop renewals and choose a new plan after the paid
period ends. Prorated in-place changes, Razorpay invoice downloads and
automated refund/dispute entitlement adjustments need separate work.
Refunds must be handled with reconciliation by support.

Existing Paddle customers continue through Paddle. Pending or paid Razorpay
subscriptions hide Paddle upgrade controls. Existing Paddle subscriptions and
current paid access prevent creation of a new Razorpay subscription. Both site
and account deletion check renewing Razorpay subscriptions first.

## Acceptance checks before opening payments

- Payment success activates the correct site and amount/currency match.
- Closing or failing checkout does not grant access. Reopening a created
  subscription resumes it without creating a second one.
- Invalid signatures, another owner's site and another subscription fail.
- Repeated and delayed webhooks do not duplicate access or shorten a period.
- A renewal extends access after a paid invoice, and failed renewal expires
  naturally at the last confirmed paid period.
- Stop renewals, refresh, delete guards and a subsequent plan purchase work.
- Paddle checkout, changes and cancellation still work for existing customers.
- Inspect tax/receipt and recurring payment disclosures for the selected
  Razorpay merchant account. Paddle's merchant-of-record wording applies to
  Paddle payments only.
- Verify account eligibility, capture, payment methods, currency and webhook
  delivery in Razorpay. Test keys cannot collect live payments.

## Deployment status

Provider requests and checkout require a reachable Razorpay API. Sandbox
payment and renewal verification must run against an actual database and
configured provider plans. Unit tests and a successful build alone do not
verify provider credentials or live payments.
