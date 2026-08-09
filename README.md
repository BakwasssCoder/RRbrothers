# RR BROTHERS — The House of Time & Fragrance

**TIME. SCENT. STYLE.**

A production-grade, single-vendor D2C commerce platform. Not a marketplace — RR BROTHERS
is the only seller. Watches, perfume, attar, eyewear, accessories, grooming and gift sets,
with a full admin CMS behind it.

Built with **Next.js 14 (App Router) + TypeScript + Tailwind + Supabase (Postgres, Auth, Storage, RLS)**.

---

## Quick start

```bash
npm install
cp .env.example .env.local     # fill in your Supabase keys
npm run dev                    # http://localhost:3000
```

### Environment

| Variable | Where it's used |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | client + server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client + server (RLS enforced) |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** — order creation, admin writes |
| `NEXT_PUBLIC_SITE_URL` | canonical URLs, sitemap, OG tags |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | optional, enables online payments |

> The service-role key is never imported into a client component. `src/lib/supabase/admin.ts`
> is marked `server-only` and will fail the build if that ever changes.

### Database

Run the migrations in order in the Supabase SQL editor (or via the CLI):

```
supabase/migrations/0001_init.sql      -- tables, RLS, triggers, RPCs
supabase/migrations/0002_seed.sql      -- categories, attribute schemas, CMS defaults, demo catalogue
supabase/migrations/0003_storage.sql   -- storage buckets + policies
supabase/migrations/0004_helpers.sql   -- helper RPCs incl. make_admin()
```

### Becoming an admin

1. Sign up on the storefront at `/login`.
2. In the Supabase SQL editor run:

```sql
select public.make_admin('you@example.com');
```

3. Sign in at `/admin/login`.

---

## Architecture

### Flexible product model — the important bit

There is **one** `products` table. Category-specific fields live in a `jsonb` `attributes`
column, and the *shape* of that column is described by rows in `category_attributes`:

```
categories                     category_attributes
├── Watches (kind: watch)  ──▶  movement · case_size · dial_color · strap · water_resistance
├── Fragrance (perfume)    ──▶  fragrance_family · top/heart/base notes · longevity · sillage
├── Attar (attar)          ──▶  notes · attar_type · longevity · season · origin
├── Eyewear (eyewear)      ──▶  frame_shape · lens_color · polarized · uv_protection
└── Accessories (accessory)──▶  material · colour · type
```

Those rows drive three things automatically, with **no code change**:

1. the fields on the admin product form,
2. the filters on the shop and category pages,
3. the specification panel on the product page.

Adding shoes, bags, jewellery or grooming later is a matter of creating a category in
`/admin/categories` and listing its attributes. Nothing in `src/` needs to be touched.

### Money and stock are server-authoritative

- Cart prices in the browser are for display only. `POST /api/orders` re-reads every price,
  variant, MRP and stock level from the database before writing an order.
- Coupons are validated by the `validate_coupon()` Postgres function — never in the client.
- Stock moves through `adjust_stock()`, which writes an `inventory_movements` audit row for
  every change, so you can always answer "why is this number what it is".
- Best sellers come from real `order_items`. Nothing about popularity or discounts is fabricated.

### Route map

**Storefront** — `/` (CMS-driven homepage) · `/shop` · `/c/[slug]` · `/product/[slug]` ·
`/collections/[slug]` · `/new` · `/sale` · `/gifting` · `/gifting/[slug]` · `/search` ·
`/cart` · `/checkout` · `/order/[number]` · `/track` · `/wishlist` · `/account/*` ·
`/policies/[slug]` · `/about` · `/contact`

**Admin** — `/admin` (dashboard) · `/admin/analytics` · `/admin/products` (+ new / edit) ·
`/admin/categories` (+ attribute schema editor) · `/admin/collections` · `/admin/brands` ·
`/admin/gift-sets` · `/admin/inventory` · `/admin/orders` (+ detail) · `/admin/customers` ·
`/admin/coupons` · `/admin/returns` · `/admin/reviews` · `/admin/homepage` · `/admin/banners` ·
`/admin/media` · `/admin/settings`

**API** — `POST /api/coupon` · `POST /api/orders` · `POST /api/payments/razorpay`

### Security

- Row Level Security on every table. Public reads are limited to published catalogue rows.
- Customers can only ever see their own orders, addresses, wishlist and returns.
- Guests view an order by proving the email used at checkout.
- `/admin/*` is gated twice — in middleware and again in every page via `requireAdmin()`.
- Admin mutations run through server actions that re-check the caller's role and write an
  `admin_actions` audit trail.

### Payments

`src/app/api/payments/razorpay/route.ts` implements a two-call contract — `create` then
`verify` — with server-side HMAC signature checking. Swapping in Stripe, Cashfree or PhonePe
means replacing that one file; checkout does not change. Without keys configured the store
still works on cash on delivery.

---

## Design

Dark luxury meets graphic-novel editorial: ink black, bone, brass. Oswald for display,
Playfair Display for the italic editorial voice, Inter for body. Comic language
("CASE FILE", "ISSUE #001", "THE ATTAR ARCHIVE") is used as *labels*, never as decoration —
no cartoon characters, no superhero graphics.

Each category keeps the same design system but its own personality: watches get a technical
specification panel, fragrance gets a top→heart→base pyramid, attar gets notes and heritage,
eyewear gets a frame spec, accessories get material and craft.

## Scripts

```bash
npm run dev        # development
npm run build      # production build
npm run start      # serve the production build
npm run typecheck  # tsc --noEmit
```
