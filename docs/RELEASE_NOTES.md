# Release Notes

## 1.0.1 - Storefront restoration

- Restores the shared design system (`app/globals.css`) and a passing production build after three work-in-progress commits left `main` unable to compile.
- Removes the unauthenticated `POST /api/record-view` endpoint, its `view_events` table migration, the empty placeholder migration, and the per-line cart vehicle migration. None of those migrations had been applied to the deployed schema, and the personalization work continues on the `wip/` branches.
- Restores the cart page to the deployed schema so checkout no longer reads a `cart_items.vehicle_id` column that does not exist.
- Catalog sections now render a localized, in-place-editable header (eyebrow, title, intro) and surface "Explore membership and pricing" before the product grid.

## 1.0.0 - First MVP release

Amped Up Network 1.0.0 is the first MVP release of the EV service-partner directory and ownership-support application.

- Includes the searchable partner directory, account and vehicle profiles, issue cases, partner workflows, catalog checkout, memberships, community, and expert-work foundations.
- Uses Supabase Auth, Postgres, Storage, and RLS with Vercel as the deployment target.
- Upgrades the application framework to Next.js 16.3.8, including the supported `proxy.ts` request-interceptor convention and ESLint CLI integration.
- Adds release safeguards: production configuration preflight, local migration-history integrity checking, deterministic CI fixtures, and documented release and rollback procedures.

This release does not assert that any production provider, migration target, webhook, scheduler, DNS configuration, or credential has been validated. Complete the external checks in [Deployment](DEPLOYMENT.md) before promotion.
