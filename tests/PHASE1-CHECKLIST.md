# Phase 1 preliminary validation

Draft scope: seller navigation, opt-in commercial profiles, explicit public field lists, contact reveal endpoint. No production migration or deployment.

Observed:
- Next.js 15.5.22 production build passed (42 static pages; listing detail and API dynamic routes compiled).
- 5 node unit tests passed: related ads, closed/expired exclusion, missing seller, deduped commercial rail, name and URL safety.
- Synthetic local Next + mock REST smoke passed: homepage catalog, same-seller and related ads, unauthorized company/contact access, no direct contact columns in catalog response.
- Desktop 1440px: opened listing modal, existing message CTA, public link, profile and recommendation links rendered; internal scrolling, no page horizontal overflow.
- Mobile 390px: opened modal; verified scroll width 390px, contact form opened, recommendations rendered; closed using back button with body scrolling restored. Test server was interrupted before completing full seller-page navigation and login. Missing synthetic photo is intentional; one logo failed to load when server interrupted, not yet verified after restart.

Remaining before release:
1. Apply additive company_profiles migration in staging, test save/edit/disable on an authenticated account, active catalog counts, ownership checks, link navigation, share.
2. Test account/signup, publishing/editing, admin flows, authorized contact reveal, direct API access grants and cache behavior across PanAvisos and Anunvia. Review existing contact consent and avoid silently changing legacy behavior. Do not apply shared database grants until both sites pass.
3. Confirm authenticated contact access and no private account data leakage, including user-authored content. Validate mobile at 320/390/430px, tablet and desktop, with actual images and multiple sellers, dark mode.
4. Implement and independently test commerce inventory/reservations, manual payment workflow and social distribution as remaining Phase 1 deliverables.

The public sites and production data are unchanged. Do not merge or deploy this draft until staged acceptance.

## Second delivery: commerce and company profile management

- Local isolated PostgreSQL (PGlite) migration and re-run passed for company profiles, inventory, orders and messages. Verified service-role-only grants, disallowed property/third-party inventory edits, two-product reservation, insufficient stock, duplicate request prevention, price changes, per-seller cart, owner-only payment, repeated confirmation not decrementing twice, expiry, cancel and private order message authorization.
- 9 automated Node tests pass; Next production build reports 43 generated pages. Integrated Next HTTP smoke using a synthetic Supabase REST/Auth adapter backed by PGlite passed real authorization request paths, profile save with forced owner, buyer checkout, seller messaging, paid state and access denial. Local smoke generated only synthetic orders.
- Added opt-in initial inventory form, post-publication recovery link, cart, buyer/seller order panel, manually confirmed payment, seller inventory controls, company logo/cover file upload and company editor unavailable fallback. The new module has an explicit disabled-by-default server flag.
- Real Vercel preview from delivery one previously verified against read-only public ads: listing, seller profile with two active ads, other sellers. New local browser check interrupted by an external telemetry connection blocked by the environment; do not circumvent. Latest commerce mobile/desktop visual and sign-in UI checks NOT completed. Cloudinary upload with real account, PostgREST permissions, actual Supabase session lifecycle, and simultaneous separate DB connections still need staging verification. No migrations applied to production; no commerce activation.
- Rango Media and Anunvia were not edited by this second delivery; social automation remains separate.

## Scope revised on 2027-01-02
- Home company rail paused until placement/slots policies are defined.
- Shopping cart, orders, payments and reservations removed from release. Prior prototype preserved in commit 9c27ada019065225da86e661f26849695f3e585d for a separate project.
- Informational quantity only: optional, manual owner edit, zero = out of stock. Additive nullable quantity migration; no automatic purchase/decrement.
- Free publications and premium courtesy benefits, no platform charges or commission; prices of advertised products remain. Preserve existing featured flags; new listings are not automatically featured.
- Production schema is shared with Anunvia: require separate release authorization. No production schema changes for commerce.
