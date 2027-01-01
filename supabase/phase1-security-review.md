# Shared database security rollout (do not apply the grants until both applications are tested)

The active project reported by Supabase is Anunvia. Both deployments must be checked against this project before changing grants. PanAvisos code uses server APIs for listing reads/writes. Anunvia needs the same review. The live listings table has table-level SELECT for anon and authenticated and public row-level visibility for active/closed listings; this means masking only in a Next API is insufficient.

1. Deploy both public allowlists and the direct contact authorization endpoint in a controlled test environment, never store contacts in cached public catalog responses. Confirm listing publishing, editing, admin, and existing links.
2. On a staging copy, revoke SELECT access on listings from anon, authenticated and PUBLIC, then grant only required non-private columns (or a public view). The service role continues to use authenticated/authorized server endpoints. Never give direct access to account email, phone, age, documents or contact columns. Verify there are no legacy direct SELECT * callers before revoke. Check inherited grants and RPCs.
3. Review profiles grants for insert/update: users should only edit their profile data, not status, role, points or referral identifiers. Preserve owner and signup flows by explicit column grants, and test email and Google login. Avoid changing broad permissions in production before verifying the account creation hooks.
4. With a staging anonymous user, verify no direct REST query of protected columns and no access to other users' private data. With a registered user, verify contact endpoint and business profile ownership. Purge old CDN caches and review user-authored descriptions/images that may already carry contact info. No identity documents in public tables.
5. Use additive company-profile migration separately. It has no client grants and is available only via owner-authorized server endpoint. Verify migration and policies in staging before connecting to production.

No production database changes were made by this draft.
