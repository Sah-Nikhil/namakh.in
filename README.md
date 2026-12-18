# Namakh

This repository powers [namakh.in](https://namakh.in), the storefront for Namakh's Hydration Blend and Sports Blend. It includes the marketing site, shop, cart, checkout, order tracking, and an order panel at `/admin`. Convex stores orders and handles payment and shipping updates. Buyers check out as guests. The catalogue lives in code, and the site has no inventory system.

## Repository map

| Area | Where to work |
| --- | --- |
| Storefront and document pages | [`app/`](app), [`components/sections/`](components/sections), and [`components/doc/`](components/doc). The published About, FAQ, Contact, and policy copy lives in the route files. [`docs/pages/`](docs/pages) holds the client source copy. |
| Catalogue and artwork | [`lib/products.ts`](lib/products.ts) defines the blends, prices in INR, pack details, and weights. [`public/assets/`](public/assets) holds imagery, including the nutritional labels. |
| Cart, checkout, and tracking | [`components/cart/`](components/cart), [`components/checkout/`](components/checkout), [`app/checkout/`](app/checkout), and [`app/track/`](app/track). The browser stores the cart in local storage and the checkout draft in session storage. |
| Commerce rules | [`lib/commerce/config.ts`](lib/commerce/config.ts) sets shipping, payment, and tax rules. [`lib/commerce/pricing.ts`](lib/commerce/pricing.ts) calculates totals for the storefront and backend. |
| Storefront API | [`app/api/`](app/api) contains the Next.js route handlers for checkout, payment, shipping quotes, PIN code lookup, tracking, and newsletter sign-ups. |
| Backend | [`convex/`](convex) contains the schema, order logic, vendor calls, scheduled jobs, and webhooks. [`convex/schema.ts`](convex/schema.ts) defines orders, order events, payment attempts, shipping quotes, subscribers, and authentication tables. |
| Order panel | [`app/admin/`](app/admin) and [`components/admin/`](components/admin) render the panel. [`convex/admin.ts`](convex/admin.ts) authorizes and runs its operations. |

The site uses Next.js 16 with the App Router, React 19, and TypeScript. Tailwind CSS 4 and [`app/globals.css`](app/globals.css) define the dark theme. The UI uses shadcn/ui and Aceternity components, and Motion handles animations. Vercel hosts Next.js and collects site analytics through `@vercel/analytics`.

## How an order moves through the system

1. **Shipping quote.** Checkout sends the cart and delivery PIN code to `/api/shipping-quote`. Convex asks Shiprocket for courier rates and stores the resulting shipping quote for 15 minutes. A configured fallback fee applies when Shiprocket is unavailable. The separate PIN code lookup uses Postal PIN Code API to fill in city and state. Buyers can enter those fields manually if the lookup fails. [Shipping code](convex/shiprocket.ts)
2. **Order placement.** `POST /api/checkout` validates the checkout draft and calls Convex. Convex rebuilds the totals from the catalogue and checks that the stored quote matches the order before writing it. [Order code](convex/orders.ts)
3. **Payment.** Checkout calls `POST /api/payment` to open a PhonePe Standard Checkout v2 payment attempt, then redirects the buyer to PhonePe's hosted page. The return page, payment webhook, and 10-minute reconciliation job all trigger a check against PhonePe's status API. Convex records the result and tracks attempts in `paymentAttempts`. Cash on delivery is implemented and disabled in the current configuration. Refunds are issued manually in PhonePe. [Payment code](convex/phonepe.ts) · [Payment decision record](docs/adr/0007-phonepe-payments.md)
4. **Confirmation and fulfilment.** When PhonePe verifies payment for an order awaiting payment, Convex confirms the order, schedules a confirmation email through Resend, and queues the push to Shiprocket. Cancelled orders stay cancelled. The current configuration leaves courier booking, label printing, and pickup scheduling to the operator in Shiprocket. The Next.js checkout handler also has an order-received email path for orders placed without online payment. [Confirmation email](convex/emails.ts) · [Shiprocket decision record](docs/adr/0004-shiprocket-integration.md)
5. **Tracking.** Shiprocket sends parcel status updates to Convex. The buyer opens the tracking link from the confirmation email or retrieves it at `/track` with the order number and the email used at checkout. The link contains a private track token. [Webhook code](convex/http.ts) · [Tracking routes](app/track)

## Order panel and subscribers

Admins sign in at `/admin` with a six-digit code sent by Resend. Convex Auth issues the session. Convex checks the comma-separated `ADMIN_EMAILS` allowlist before sending a code and again when an admin reads data or performs an action.

Use the order panel to filter orders, inspect payment and parcel status, and record manual status changes or payments received outside PhonePe. Admins can also retry a failed Shiprocket push or copy a row for Shiprocket's bulk upload. Use Shiprocket to book couriers and manage pickup. The Subscribers tab lists and exports email addresses collected by the footer form and the checkout opt-in. Convex stores these sign-ups. Resend sends order and sign-in emails. [Admin sign-in decision record](docs/adr/0006-admin-sign-in-by-email-code.md) · [Email decision record](docs/adr/0005-order-emails-resend.md)

## Local development

Use Node.js 20.9 or later and the project's pinned pnpm version, `10.14.0`. Match the Vercel project's Node.js version when checking a release. The project uses `pnpm-lock.yaml`.

1. Run `pnpm install --frozen-lockfile`.
2. Sign in with a Convex account that has access to Namakh's project. Run `pnpm exec convex dev` in one terminal and select the development deployment. Keep it running to sync backend edits.
3. Set the Next.js variables below in the gitignored `.env.local` and configure the matching values on the Convex development deployment. Use PhonePe sandbox credentials and a separate Shiprocket test setup before completing a test checkout. A successful sandbox payment can still push an order to whichever Shiprocket account the development deployment uses.
4. Run `pnpm dev` in a second terminal and open [localhost:3000](http://localhost:3000).

Run `pnpm lint` and `pnpm typecheck` before submitting changes. Run `pnpm build` to check the Next.js production build.

### Environment variables

| Where | Variables | Purpose |
| --- | --- | --- |
| Local Convex CLI | `CONVEX_DEPLOYMENT` | Selects the deployment for local Convex work. The CLI configures it during setup. |
| Next.js on Vercel or in `.env.local` | `NEXT_PUBLIC_CONVEX_URL` | The Convex API URL ending in `.convex.cloud`. Use the development deployment for local work and previews, and the production deployment for the live site. |
| Next.js server and Convex | `ORDER_WRITE_SECRET` | The values must match for each environment. Keep the secret out of browser-visible variables. |
| Next.js on Vercel or in `.env.local` | `NEXT_PUBLIC_SITE_URL` | Optional site origin for payment returns and email links. The request origin is the fallback. Redeploy Next.js after changing it on Vercel. |
| Convex | `ADMIN_EMAILS`, `SITE_URL`, `JWT_PRIVATE_KEY`, `JWKS` | Admin allowlist, site origin, and Convex Auth signing configuration. `SITE_URL` is the storefront origin and also sets the origin in confirmation email links. |
| Convex and Next.js server | `RESEND_API_KEY`, `EMAIL_FROM` | Convex sends sign-in codes and paid-order confirmations. Next.js sends order-received emails when applicable. Use a sender on a verified Resend domain. |
| Convex | `PHONEPE_ENV`, `PHONEPE_CLIENT_ID`, `PHONEPE_CLIENT_SECRET`, `PHONEPE_CLIENT_VERSION` | PhonePe Standard Checkout credentials. `PHONEPE_ENV=production` selects the live API. Other values select the sandbox. |
| Convex | `PHONEPE_WEBHOOK_USERNAME`, `PHONEPE_WEBHOOK_PASSWORD` | Match the credentials configured for the webhook in PhonePe. |
| Convex | `SHIPROCKET_API_EMAIL`, `SHIPROCKET_API_PASSWORD`, `SHIPROCKET_WEBHOOK_TOKEN` | Use the dedicated Shiprocket API user. Set the Shiprocket webhook's `x-api-key` to the token value. |

Use the client team's secret manager or the service dashboards for secret values. Keep credentials and order data out of Git.

## Deploying changes

Vercel deploys the Next.js app from GitHub. Use a Vercel preview to check storefront changes before release. The Vercel build deploys Next.js only. Sync backend changes to development with `pnpm exec convex dev --once`. For a production backend release, verify the selected Convex project and run `pnpm exec convex deploy`. If a frontend change depends on new Convex functions, deploy compatible backend changes before releasing that frontend.

When changing an integration, check its configuration in the existing project. PhonePe posts to `/hooks/payment-status` and Shiprocket posts to `/hooks/parcel-status` on the Convex HTTP URL ending in `.convex.site`. Keep the pickup nickname and PIN code in [`lib/commerce/config.ts`](lib/commerce/config.ts) in sync with the pickup location in Shiprocket. For checkout changes, run a sandbox order through payment, confirmation email, and tracking.

## Further reading

[Repository instructions](AGENTS.md) · [Domain vocabulary](CONTEXT.md) · [Architecture decision records](docs/adr) · [Convex code guidelines](convex/_generated/ai/guidelines.md)

The decision records include earlier rollout notes. Use the current source and service dashboards to confirm active configuration.
