# Reusable commerce module — PanAvisos first, standalone store later

This module is opt-in and does not replace the classified catalog. It does not move or copy the Rango Media agency site. A later standalone demo can use its own domain/subdomain, branding, catalog and isolated database, then link from Rango Media as a product.

## Boundaries

- `cart.mjs`: framework-independent cart grouping, validation, currency-safe totals and eligibility.
- `supabase/upgrade-commerce.sql`: independent stock, order, message tables and transactional RPCs. Existing listing records are only read; the module uses its own inventory. All writes are service-role-only, with explicit transport-level auth checks in the API.
- `app/api/commerce/route.js`: authenticated adapter. Server flag `PANAVISOS_COMMERCE_ENABLED=1` required before exposing checkout. In a standalone store, adapt only the catalog/profile reads and authentication adapter. Never reuse PanAvisos user records or production database for a different client.
- `app/commerce/`, `app/carrito/`: UI components and styling. A shop's public cards can supply the same product IDs, title, slug, seller ID and quote shape.

## Rules

- One reservation/order per seller; carts separate sellers into different orders. The shortest product-specific reservation timeout determines the order's expiry (default 48h; range 1–168h). Physical-stock categories only; traditional ads continue as before.
- The public price is revalidated at checkout, with a server-side snapshot. No automatic money movement. Buyer and seller can coordinate payment and delivery in a private order conversation. Only the seller can mark paid, after explicit confirmation. Buyer or seller can cancel pending reservations. Expired rows logically release stock at expiry, without requiring a cron job. Paid stock is decremented just once; cancelling a paid order is deliberately disallowed.
- Idempotency keys and database row locks avoid duplicate orders and over-reservation. There is a 5-pending-order cap per buyer and 20 unique products per seller's cart; max 100 per line.
- No production migration is applied by the code deployment. Keep flag off while staging. For a new client, create an independent DB and configure their own payment instructions, tax/shipping terms, policies, branding, accessibility and login. Do not propagate personal data from PanAvisos.

## Validation and rollout

`node --test tests/*.test.mjs`, `npm run build`, then `node tests/commerce-api-smoke.mjs` and `node tests/api-smoke.mjs`. The commerce tests use synthetic records and isolated PGlite (PostgreSQL), not production. For a fully isolated UI test only, build with `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:3320` and `NEXT_PUBLIC_SUPABASE_ANON_KEY=synthetic-anon-not-real`, then run `PANAVISOS_SMOKE_SERVE=1 node tests/commerce-api-smoke.mjs` with telemetry disabled; the fixture web server must not be exposed outside loopback. Never deploy the resulting local build.

Remaining before production: real staging Supabase auth and PostgREST, legal/merchant terms and order notifications, separate simultaneous transactions under network conditions, full mobile/desktop UI and publishing tests, shared permission hardening in both sites, backup/rollback review. Turning off the flag disables commerce UI and APIs without deleting records; after live orders exist use a controlled maintenance mode instead of disabling access to pending orders until they are resolved. No existing data needs to be dropped or overwritten for rollback.
