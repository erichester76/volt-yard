# Release Notes

## 1.0.11 - Personalized home teasers

- Signed-in visitors with a saved vehicle see compatible upgrades ahead of unrelated ones. Recently opened products, guides, and topics sink below items they have not opened. Visitors without a garage keep the featured-first order.

## 1.0.10 - New EV owner landing

- Adds a public `/new-ev-owner` page for people who already have the car. It links only to resources, community, services, and upgrades that exist, and it does not claim reviews, scheduling, matching, or inspection booking.
- The home "I'm a new EV owner" path and the claimed gift landing now continue there.

## 1.0.9 - Feature a guide

- Admins can feature a tutorial or guide from `/admin/resources`, so it leads the home teaser the same way a featured product or topic does.
- The catalog editor keeps a single featured checkbox.

## 1.0.8 - Gift landing definition

- The Black Friday buyer page now says what Amped Up Network is before describing the 90-day membership and service or upgrade credit.

## 1.0.7 - PostGIS no longer exposed

- Moves PostGIS from `public` to `extensions`, so the Data API no longer exposes `spatial_ref_sys`. Directory search results are unchanged.

## 1.0.6 - Installation options

- Products can now offer professional installation. Admins link a product to one or more active services in `/admin/catalog`, and adding that product to the cart asks whether to include the installation.
- Accepting adds the installation as its own cart line with its own price and payout snapshot; declining adds only the product. A service stops being linkable the moment it is deactivated or moved out of services.

## 1.0.5 - Cart experience

- Reworks the cart into line cards with unit and line pricing, inline quantity steppers, per-line vehicle choice, and optimistic quantity/removal updates that resync from the database if a write fails.
- Adds an order summary with subtotal, claimed gift credit, an estimated total after credit, and a note that member discounts are planned but not active.
- Adds an authenticated `GET /api/gift-cards/balance` endpoint so the cart can show the signed-in recipient's remaining gift credit.
- Replaces the bare empty line with a store-routing empty state that links back to services and upgrades.

## 1.0.4 - Vehicle per cart line

- Cart lines now carry an optional vehicle. The cart sets it per line, the checkout API validates every line's vehicle against that product's compatibility list, and `create_checkout_order` snapshots the line's own vehicle onto the paid service request, falling back to the order-level vehicle when a line has none.
- Adds `cart_items.vehicle_id` with a partial index. Existing carts are unaffected, and clients that still send one order-level vehicle keep working through the fallback.

## 1.0.3 - Catalog featured row

- Removes the per-view catalog header (the eyebrow, title, and intro that changed with the Everything/Services/Upgrades tabs). The tabs and cards already convey the section, so the membership action now sits directly under the tabs and the page keeps a screen-reader heading.
- Scopes the featured row to the active tab and orders featured products first in the grid, so Services and Upgrades no longer show each other's featured items. Adds the missing featured-row layout, including the mobile breakpoint.
- Applies the pending Shopify gift-card migration to the linked database (no code change in this release), restoring the Black Friday gift purchase and claim paths that depend on `gift_cards` and the `shopify_gift` membership source.

## 1.0.2 - Migration history parity

- Restores three migrations that the linked database had already applied but the repository was missing: `20261009000013_localize_public_interface`, `20261009000014_localize_catalog_section_intros`, and `20261124000000_set_imported_upgrade_vehicle_fits`. The first two were rebuilt from the statements recorded in `supabase_migrations`; the third restores the real body that an earlier placeholder had stood in for. Local and remote migration history now match, with no new migrations introduced.
- Documents and tests the imported upgrade Tesla year limits from #93. The data was already live; this release adds the migration body, the catalog docs wording, and coverage asserting the documented year ranges.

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
