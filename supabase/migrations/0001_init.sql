-- ============================================================================
-- RR BROTHERS — THE HOUSE OF TIME & FRAGRANCE
-- Single-vendor D2C commerce schema.  Postgres 15+ / Supabase
-- ============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";
create extension if not exists "unaccent";

-- ---------------------------------------------------------------- enums ----
do $$ begin
  create type user_role as enum ('customer','staff','admin');
  create type product_status as enum ('draft','published','archived');
  create type order_status as enum ('pending','confirmed','processing','packed','shipped','out_for_delivery','delivered','cancelled','returned','refunded');
  create type payment_status as enum ('pending','paid','failed','refunded','cod_pending','cod_collected');
  create type payment_method as enum ('razorpay','stripe','upi','card','netbanking','wallet','cod');
  create type return_status as enum ('requested','approved','pickup_scheduled','received','refunded','rejected');
  create type discount_type as enum ('percentage','fixed');
  create type attribute_type as enum ('text','number','select','multiselect','boolean','richtext');
  create type banner_position as enum ('hero','category','campaign','sale','collection','strip');
  create type review_status as enum ('pending','approved','rejected');
  create type movement_reason as enum ('purchase','sale','return','damage','correction','initial','cancellation');
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------- profiles ----
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  role user_role not null default 'customer',
  is_blocked boolean not null default false,
  marketing_opt_in boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('admin','staff'));
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ----------------------------------------------------------- taxonomy ------
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  -- 'kind' drives which specification panel the product page renders
  kind text not null default 'generic',      -- watch | perfume | attar | eyewear | accessory | generic
  image_url text,
  banner_url text,
  tagline text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  show_in_nav boolean not null default true,
  seo_title text, seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_categories_parent on categories(parent_id);
create index if not exists idx_categories_active on categories(is_active, sort_order);

-- Dynamic per-category attribute definitions -> powers dynamic product forms
-- and category-aware filters without any code change.
create table if not exists category_attributes (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories(id) on delete cascade,
  key text not null,
  label text not null,
  type attribute_type not null default 'text',
  options text[] default '{}',
  unit text,
  group_name text default 'Specifications',
  is_filterable boolean not null default true,
  is_required boolean not null default false,
  show_on_card boolean not null default false,
  sort_order int not null default 0,
  unique (category_id, key)
);

create table if not exists brands (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text not null unique,
  logo_url text, description text, is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists collections (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text not null unique,
  description text, banner_url text, mobile_banner_url text,
  display_order int not null default 0,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  seo_title text, seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------ products -----
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sku text unique,
  category_id uuid references categories(id) on delete set null,
  brand_id uuid references brands(id) on delete set null,
  short_description text,
  description text,
  story text,                                  -- "THE STORY" editorial block
  mrp numeric(10,2) not null check (mrp >= 0),
  price numeric(10,2) not null check (price >= 0),
  sale_price numeric(10,2) check (sale_price >= 0),
  tax_rate numeric(5,2) not null default 0,
  cost_price numeric(10,2),
  -- flexible, category-driven specs:  { "movement":"Automatic", "case_size":"41mm" }
  attributes jsonb not null default '{}'::jsonb,
  tags text[] not null default '{}',
  status product_status not null default 'draft',
  is_featured boolean not null default false,
  is_new_arrival boolean not null default false,
  is_best_seller boolean not null default false,
  is_limited boolean not null default false,
  track_inventory boolean not null default true,
  low_stock_threshold int not null default 3,
  weight_grams int,
  warranty text,
  included_items text[],
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  units_sold int not null default 0,
  view_count int not null default 0,
  display_order int not null default 0,
  seo_title text, seo_description text, og_image_url text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_tsv tsvector
);
create index if not exists idx_products_status on products(status);
create index if not exists idx_products_category on products(category_id);
create index if not exists idx_products_flags on products(is_featured, is_new_arrival, is_best_seller);
create index if not exists idx_products_price on products(price);
create index if not exists idx_products_attrs on products using gin (attributes jsonb_path_ops);
create index if not exists idx_products_tags on products using gin (tags);
create index if not exists idx_products_search on products using gin (search_tsv);
create index if not exists idx_products_name_trgm on products using gin (name gin_trgm_ops);

create or replace function products_search_refresh() returns trigger language plpgsql as $$
begin
  new.search_tsv :=
      setweight(to_tsvector('simple', coalesce(new.name,'')), 'A')
   || setweight(to_tsvector('simple', coalesce(new.sku,'') || ' ' || array_to_string(coalesce(new.tags,'{}'),' ')), 'B')
   || setweight(to_tsvector('simple', coalesce(new.short_description,'')), 'C')
   || setweight(to_tsvector('simple', coalesce(new.attributes::text,'')), 'C')
   || setweight(to_tsvector('simple', coalesce(new.description,'')), 'D');
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists trg_products_search on products;
create trigger trg_products_search before insert or update on products
  for each row execute function products_search_refresh();

create table if not exists product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  url text not null, alt text, caption text,
  sort_order int not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_product_images_product on product_images(product_id, sort_order);

create table if not exists product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  name text not null,                       -- "50ml" / "Black Leather Strap"
  option_type text not null default 'size', -- size | color | volume | pack | style | strap
  option_value text not null,
  sku text unique,
  price numeric(10,2),                      -- null -> inherit product price
  mrp numeric(10,2),
  sale_price numeric(10,2),
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists idx_variants_product on product_variants(product_id);

create table if not exists collection_products (
  collection_id uuid references collections(id) on delete cascade,
  product_id uuid references products(id) on delete cascade,
  sort_order int not null default 0,
  primary key (collection_id, product_id)
);

-- ----------------------------------------------------------- inventory -----
create table if not exists inventory (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  variant_id uuid references product_variants(id) on delete cascade,
  stock int not null default 0 check (stock >= 0),
  reserved int not null default 0 check (reserved >= 0),
  sold int not null default 0,
  updated_at timestamptz not null default now(),
  unique (product_id, variant_id)
);
create unique index if not exists uq_inventory_product_novariant
  on inventory(product_id) where variant_id is null;

create or replace view inventory_available as
  select i.*, greatest(i.stock - i.reserved, 0) as available from inventory i;

create table if not exists inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  variant_id uuid references product_variants(id) on delete set null,
  old_stock int not null, new_stock int not null, delta int not null,
  reason movement_reason not null default 'correction',
  note text,
  order_id uuid,
  admin_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_movements_product on inventory_movements(product_id, created_at desc);

-- Adjust stock + write history atomically.
create or replace function public.adjust_stock(
  p_product uuid, p_variant uuid, p_delta int, p_reason movement_reason, p_note text default null, p_order uuid default null)
returns int language plpgsql security definer set search_path = public as $$
declare v_old int; v_new int;
begin
  insert into inventory (product_id, variant_id, stock)
  values (p_product, p_variant, 0) on conflict do nothing;

  select stock into v_old from inventory
   where product_id = p_product and variant_id is not distinct from p_variant for update;

  v_new := greatest(coalesce(v_old,0) + p_delta, 0);

  update inventory set stock = v_new, updated_at = now(),
         sold = case when p_delta < 0 and p_reason = 'sale' then sold + abs(p_delta) else sold end
   where product_id = p_product and variant_id is not distinct from p_variant;

  insert into inventory_movements (product_id, variant_id, old_stock, new_stock, delta, reason, note, order_id, admin_id)
  values (p_product, p_variant, coalesce(v_old,0), v_new, p_delta, p_reason, p_note, p_order, auth.uid());

  return v_new;
end $$;

-- --------------------------------------------------------- gift bundles ----
create table if not exists gift_sets (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text not null unique,
  description text, cover_image_url text,
  bundle_price numeric(10,2) not null,
  original_price numeric(10,2) not null,
  stock int not null default 0,
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists gift_set_items (
  gift_set_id uuid references gift_sets(id) on delete cascade,
  product_id uuid references products(id) on delete cascade,
  variant_id uuid references product_variants(id) on delete set null,
  quantity int not null default 1,
  primary key (gift_set_id, product_id)
);

-- ------------------------------------------------- customer-owned data -----
create table if not exists addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  label text default 'Home',
  full_name text not null, phone text not null,
  line1 text not null, line2 text, landmark text,
  city text not null, state text not null, pincode text not null,
  country text not null default 'India',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_addresses_user on addresses(user_id);

create table if not exists cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  session_id text,                              -- guest carts
  product_id uuid references products(id) on delete cascade,
  variant_id uuid references product_variants(id) on delete set null,
  gift_set_id uuid references gift_sets(id) on delete cascade,
  quantity int not null default 1 check (quantity > 0),
  created_at timestamptz not null default now(),
  check (product_id is not null or gift_set_id is not null),
  check (user_id is not null or session_id is not null)
);
create index if not exists idx_cart_user on cart_items(user_id);
create index if not exists idx_cart_session on cart_items(session_id);

create table if not exists wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  price_at_save numeric(10,2),
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists back_in_stock_requests (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  variant_id uuid references product_variants(id) on delete cascade,
  email text not null, user_id uuid references profiles(id) on delete set null,
  notified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text default 'footer',
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------- coupons -----
create table if not exists coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text,
  discount_type discount_type not null default 'percentage',
  discount_value numeric(10,2) not null check (discount_value > 0),
  min_order_value numeric(10,2) not null default 0,
  max_discount numeric(10,2),
  applies_to_category_ids uuid[] default '{}',
  applies_to_product_ids uuid[] default '{}',
  applies_to_collection_ids uuid[] default '{}',
  first_order_only boolean not null default false,
  usage_limit int, per_user_limit int default 1,
  used_count int not null default 0,
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists coupon_usage (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references coupons(id) on delete cascade,
  user_id uuid references profiles(id) on delete set null,
  order_id uuid,
  email text,
  discount_amount numeric(10,2) not null,
  created_at timestamptz not null default now()
);

-- -------------------------------------------------------------- orders -----
create sequence if not exists order_number_seq start 1;

create or replace function public.next_order_number()
returns text language sql volatile as $$
  select 'RR-' || to_char(now(),'YYYY') || '-' || lpad(nextval('order_number_seq')::text, 6, '0');
$$;

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default public.next_order_number(),
  user_id uuid references profiles(id) on delete set null,
  email text not null, phone text not null, customer_name text not null,

  status order_status not null default 'pending',
  payment_status payment_status not null default 'pending',
  payment_method payment_method,
  payment_reference text,
  payment_payload jsonb,

  subtotal numeric(10,2) not null default 0,
  discount_amount numeric(10,2) not null default 0,
  coupon_id uuid references coupons(id) on delete set null,
  coupon_code text,
  shipping_fee numeric(10,2) not null default 0,
  cod_fee numeric(10,2) not null default 0,
  tax_amount numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,

  shipping_address jsonb not null,
  billing_address jsonb,
  shipping_method text default 'standard',
  courier_name text, tracking_number text, tracking_url text,
  estimated_delivery date,
  customer_note text, admin_note text,
  cancelled_reason text,
  placed_at timestamptz not null default now(),
  confirmed_at timestamptz, shipped_at timestamptz, delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_orders_user on orders(user_id, created_at desc);
create index if not exists idx_orders_status on orders(status, created_at desc);
create index if not exists idx_orders_email on orders(lower(email));

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  variant_id uuid references product_variants(id) on delete set null,
  gift_set_id uuid references gift_sets(id) on delete set null,
  -- snapshot so history survives catalog edits
  name text not null, variant_name text, sku text, image_url text,
  unit_price numeric(10,2) not null,
  mrp numeric(10,2),
  quantity int not null check (quantity > 0),
  line_total numeric(10,2) not null
);
create index if not exists idx_order_items_order on order_items(order_id);

create table if not exists order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  status order_status not null,
  note text,
  actor_id uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create or replace function orders_log_status() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into order_status_history(order_id, status, actor_id) values (new.id, new.status, auth.uid());
    if new.status = 'confirmed' and new.confirmed_at is null then new.confirmed_at := now(); end if;
    if new.status = 'shipped'   and new.shipped_at   is null then new.shipped_at   := now(); end if;
    if new.status = 'delivered' and new.delivered_at is null then new.delivered_at := now(); end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists trg_orders_status on orders;
create trigger trg_orders_status before insert or update on orders
  for each row execute function orders_log_status();

-- ------------------------------------------------------------- returns -----
create table if not exists returns (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  user_id uuid references profiles(id) on delete set null,
  reason text not null,             -- damaged | wrong_item | size_issue | product_issue | other
  description text,
  status return_status not null default 'requested',
  refund_amount numeric(10,2),
  admin_note text,
  images text[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists return_items (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references returns(id) on delete cascade,
  order_item_id uuid not null references order_items(id) on delete cascade,
  quantity int not null default 1
);

-- ------------------------------------------------------------- reviews -----
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  user_id uuid references profiles(id) on delete set null,
  order_id uuid references orders(id) on delete set null,
  author_name text not null,
  rating int not null check (rating between 1 and 5),
  title text, body text,
  status review_status not null default 'pending',
  is_featured boolean not null default false,
  is_verified_purchase boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_reviews_product on reviews(product_id, status);

create table if not exists review_images (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references reviews(id) on delete cascade,
  url text not null
);

create or replace function reviews_refresh_rating() returns trigger language plpgsql as $$
declare pid uuid := coalesce(new.product_id, old.product_id);
begin
  update products p set
    rating_avg = coalesce((select round(avg(rating)::numeric,2) from reviews where product_id = pid and status='approved'),0),
    rating_count = (select count(*) from reviews where product_id = pid and status='approved')
  where p.id = pid;
  return null;
end $$;
drop trigger if exists trg_reviews_rating on reviews;
create trigger trg_reviews_rating after insert or update or delete on reviews
  for each row execute function reviews_refresh_rating();

-- ----------------------------------------------------------------- CMS -----
create table if not exists banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  headline text, subheadline text, kicker text,
  desktop_image_url text, mobile_image_url text, video_url text,
  cta_label text, cta_url text, cta2_label text, cta2_url text,
  position banner_position not null default 'hero',
  starts_at timestamptz, ends_at timestamptz,
  priority int not null default 0,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists idx_banners_pos on banners(position, is_active, priority desc);

create table if not exists homepage_sections (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,      -- announcement | hero | shop_world | featured | watches | fragrance | attar | eyewear | new | best | giftsets | story | trust | reviews | newsletter
  title text,
  subtitle text,
  kicker text,
  cta_label text, cta_url text,
  config jsonb not null default '{}'::jsonb,   -- section-specific payload (tiles, image urls, product ids…)
  sort_order int not null default 0,
  is_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists media (
  id uuid primary key default gen_random_uuid(),
  url text not null, path text, folder text default 'products',
  filename text, mime_type text, size_bytes bigint,
  width int, height int, alt text,
  uploaded_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_media_folder on media(folder, created_at desc);

create table if not exists site_settings (
  id boolean primary key default true check (id),
  brand_name text not null default 'RR BROTHERS',
  tagline text not null default 'TIME. SCENT. STYLE.',
  logo_url text, favicon_url text,
  phone text, email text, whatsapp text,
  instagram text, facebook text, youtube text,
  address text,
  currency text not null default 'INR',
  accent_color text not null default '#C9A227',
  announcement_enabled boolean not null default true,
  announcement_text text default 'FREE SHIPPING ABOVE ₹999',
  announcement_url text,
  announcement_starts_at timestamptz, announcement_ends_at timestamptz,
  shipping_fee numeric(10,2) not null default 79,
  free_shipping_threshold numeric(10,2) not null default 999,
  express_shipping_fee numeric(10,2) not null default 149,
  cod_enabled boolean not null default true,
  cod_fee numeric(10,2) not null default 49,
  cod_max_order_value numeric(10,2) default 5000,
  return_window_days int not null default 7,
  return_policy text, privacy_policy text, terms text, warranty_policy text, shipping_policy text,
  updated_at timestamptz not null default now()
);
insert into site_settings (id) values (true) on conflict do nothing;

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  channel text not null default 'email',      -- email | whatsapp | sms | push
  template text not null,                     -- order_confirmed | shipped | delivered | back_in_stock | price_drop
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'queued',      -- queued | sent | failed
  error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists admin_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references profiles(id) on delete set null,
  action text not null, entity text, entity_id uuid, meta jsonb,
  created_at timestamptz not null default now()
);

-- keep updated_at fresh
do $$ declare t text;
begin
  foreach t in array array['profiles','categories','collections','gift_sets','returns','homepage_sections','site_settings'] loop
    execute format('drop trigger if exists trg_touch_%1$s on %1$s;', t);
    execute format('create trigger trg_touch_%1$s before update on %1$s for each row execute function touch_updated_at();', t);
  end loop;
end $$;

-- ==================================================================== RLS ===
alter table profiles              enable row level security;
alter table categories            enable row level security;
alter table category_attributes   enable row level security;
alter table brands                enable row level security;
alter table collections           enable row level security;
alter table collection_products   enable row level security;
alter table products              enable row level security;
alter table product_images        enable row level security;
alter table product_variants      enable row level security;
alter table inventory             enable row level security;
alter table inventory_movements   enable row level security;
alter table gift_sets             enable row level security;
alter table gift_set_items        enable row level security;
alter table addresses             enable row level security;
alter table cart_items            enable row level security;
alter table wishlists             enable row level security;
alter table back_in_stock_requests enable row level security;
alter table newsletter_subscribers enable row level security;
alter table coupons               enable row level security;
alter table coupon_usage          enable row level security;
alter table orders                enable row level security;
alter table order_items           enable row level security;
alter table order_status_history  enable row level security;
alter table returns               enable row level security;
alter table return_items          enable row level security;
alter table reviews               enable row level security;
alter table review_images         enable row level security;
alter table banners               enable row level security;
alter table homepage_sections     enable row level security;
alter table media                 enable row level security;
alter table site_settings         enable row level security;
alter table notifications         enable row level security;
alter table admin_actions         enable row level security;

-- public catalogue: read-only for everyone
do $$ declare t text;
begin
  foreach t in array array['categories','category_attributes','brands','collections','collection_products',
                           'product_images','product_variants','inventory','gift_sets','gift_set_items',
                           'banners','homepage_sections','site_settings'] loop
    execute format('drop policy if exists "public read %1$s" on %1$s;', t);
    execute format('create policy "public read %1$s" on %1$s for select using (true);', t);
    execute format('drop policy if exists "admin write %1$s" on %1$s;', t);
    execute format('create policy "admin write %1$s" on %1$s for all using (public.is_admin()) with check (public.is_admin());', t);
  end loop;
end $$;

drop policy if exists "public read published products" on products;
create policy "public read published products" on products for select
  using (status = 'published' or public.is_admin());
drop policy if exists "admin write products" on products;
create policy "admin write products" on products for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "own profile" on profiles;
create policy "own profile" on profiles for select using (auth.uid() = id or public.is_admin());
drop policy if exists "update own profile" on profiles;
create policy "update own profile" on profiles for update using (auth.uid() = id or public.is_admin());
drop policy if exists "admin all profiles" on profiles;
create policy "admin all profiles" on profiles for all using (public.is_admin()) with check (public.is_admin());

-- owner-scoped tables
do $$ declare t text;
begin
  foreach t in array array['addresses','wishlists'] loop
    execute format('drop policy if exists "own %1$s" on %1$s;', t);
    execute format('create policy "own %1$s" on %1$s for all using (auth.uid() = user_id or public.is_admin()) with check (auth.uid() = user_id);', t);
  end loop;
end $$;

drop policy if exists "own cart" on cart_items;
create policy "own cart" on cart_items for all
  using (auth.uid() = user_id or user_id is null or public.is_admin())
  with check (auth.uid() = user_id or user_id is null);

drop policy if exists "own orders" on orders;
create policy "own orders" on orders for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "admin manage orders" on orders;
create policy "admin manage orders" on orders for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "own order items" on order_items;
create policy "own order items" on order_items for select
  using (exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));
drop policy if exists "admin order items" on order_items;
create policy "admin order items" on order_items for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "own status history" on order_status_history;
create policy "own status history" on order_status_history for select
  using (exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

drop policy if exists "own returns" on returns;
create policy "own returns" on returns for all
  using (auth.uid() = user_id or public.is_admin()) with check (auth.uid() = user_id or public.is_admin());
drop policy if exists "own return items" on return_items;
create policy "own return items" on return_items for all
  using (exists (select 1 from returns r where r.id = return_id and (r.user_id = auth.uid() or public.is_admin())))
  with check (public.is_admin() or exists (select 1 from returns r where r.id = return_id and r.user_id = auth.uid()));

drop policy if exists "read approved reviews" on reviews;
create policy "read approved reviews" on reviews for select
  using (status = 'approved' or auth.uid() = user_id or public.is_admin());
drop policy if exists "write own review" on reviews;
create policy "write own review" on reviews for insert with check (auth.uid() = user_id);
drop policy if exists "admin reviews" on reviews;
create policy "admin reviews" on reviews for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "read review images" on review_images;
create policy "read review images" on review_images for select using (true);
drop policy if exists "admin review images" on review_images;
create policy "admin review images" on review_images for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read active coupons" on coupons;
create policy "read active coupons" on coupons for select using (public.is_admin());
drop policy if exists "admin coupons" on coupons;
create policy "admin coupons" on coupons for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin coupon usage" on coupon_usage;
create policy "admin coupon usage" on coupon_usage for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone subscribe" on newsletter_subscribers;
create policy "anyone subscribe" on newsletter_subscribers for insert with check (true);
drop policy if exists "admin newsletter" on newsletter_subscribers;
create policy "admin newsletter" on newsletter_subscribers for select using (public.is_admin());

drop policy if exists "anyone notify me" on back_in_stock_requests;
create policy "anyone notify me" on back_in_stock_requests for insert with check (true);
drop policy if exists "admin bis" on back_in_stock_requests;
create policy "admin bis" on back_in_stock_requests for select using (public.is_admin());

do $$ declare t text;
begin
  foreach t in array array['inventory_movements','media','notifications','admin_actions'] loop
    execute format('drop policy if exists "admin only %1$s" on %1$s;', t);
    execute format('create policy "admin only %1$s" on %1$s for all using (public.is_admin()) with check (public.is_admin());', t);
  end loop;
end $$;
drop policy if exists "public read media" on media;
create policy "public read media" on media for select using (true);

-- ============================================================ analytics ====
create or replace function public.admin_dashboard_metrics(days int default 30)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'revenue',        coalesce((select sum(total) from orders where payment_status in ('paid','cod_collected') and created_at > now() - (days||' days')::interval),0),
    'orders',         (select count(*) from orders where created_at > now() - (days||' days')::interval),
    'pending_orders', (select count(*) from orders where status in ('pending','confirmed','processing','packed')),
    'customers',      (select count(*) from profiles where role = 'customer'),
    'new_customers',  (select count(*) from profiles where role='customer' and created_at > now() - (days||' days')::interval),
    'products',       (select count(*) from products where status='published'),
    'units_sold',     coalesce((select sum(oi.quantity) from order_items oi join orders o on o.id=oi.order_id
                                 where o.status not in ('cancelled','returned') and o.created_at > now() - (days||' days')::interval),0),
    'aov',            coalesce((select round(avg(total),2) from orders where payment_status in ('paid','cod_collected') and created_at > now() - (days||' days')::interval),0),
    'low_stock',      (select count(*) from inventory i join products p on p.id=i.product_id where i.stock > 0 and i.stock <= p.low_stock_threshold),
    'out_of_stock',   (select count(*) from inventory where stock = 0),
    'returns',        (select count(*) from returns where status in ('requested','approved','pickup_scheduled')),
    'pending_reviews',(select count(*) from reviews where status='pending'),
    'daily', (select coalesce(jsonb_agg(d order by d->>'day'),'[]'::jsonb) from (
        select jsonb_build_object('day', to_char(day,'YYYY-MM-DD'),
                                  'revenue', coalesce(rev,0), 'orders', coalesce(cnt,0)) d
        from generate_series(current_date - (days-1), current_date, '1 day') day
        left join (
          select date_trunc('day', created_at)::date dd, sum(total) rev, count(*) cnt
          from orders where created_at > now() - (days||' days')::interval group by 1
        ) s on s.dd = day
      ) x),
    'top_products', (select coalesce(jsonb_agg(t),'[]'::jsonb) from (
        select oi.name, sum(oi.quantity) qty, sum(oi.line_total) revenue
        from order_items oi join orders o on o.id = oi.order_id
        where o.status not in ('cancelled') and o.created_at > now() - (days||' days')::interval
        group by oi.name order by qty desc limit 8) t),
    'top_categories', (select coalesce(jsonb_agg(t),'[]'::jsonb) from (
        select c.name, sum(oi.quantity) qty, sum(oi.line_total) revenue
        from order_items oi join orders o on o.id=oi.order_id
        join products p on p.id = oi.product_id join categories c on c.id = p.category_id
        where o.status not in ('cancelled') and o.created_at > now() - (days||' days')::interval
        group by c.name order by revenue desc limit 8) t)
  );
$$;

-- Best sellers derived from real orders (never faked).
create or replace view best_selling_products as
  select p.*, coalesce(s.qty,0) as sold_qty
  from products p
  left join (
    select oi.product_id, sum(oi.quantity) qty
    from order_items oi join orders o on o.id = oi.order_id
    where o.status not in ('cancelled','returned') group by 1
  ) s on s.product_id = p.id
  where p.status = 'published'
  order by coalesce(s.qty,0) desc, p.rating_avg desc;

-- Server-side coupon validation.
create or replace function public.validate_coupon(p_code text, p_subtotal numeric, p_email text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare c coupons%rowtype; v_disc numeric; v_used int;
begin
  select * into c from coupons where upper(code) = upper(p_code) and is_active limit 1;
  if not found then return jsonb_build_object('valid',false,'error','Invalid coupon code'); end if;
  if c.starts_at > now() then return jsonb_build_object('valid',false,'error','Coupon not active yet'); end if;
  if c.expires_at is not null and c.expires_at < now() then return jsonb_build_object('valid',false,'error','Coupon expired'); end if;
  if p_subtotal < c.min_order_value then
    return jsonb_build_object('valid',false,'error','Minimum order ₹'||c.min_order_value::int||' required'); end if;
  if c.usage_limit is not null and c.used_count >= c.usage_limit then
    return jsonb_build_object('valid',false,'error','Coupon usage limit reached'); end if;
  if c.per_user_limit is not null and (auth.uid() is not null or p_email is not null) then
    select count(*) into v_used from coupon_usage u
      where u.coupon_id = c.id and (u.user_id = auth.uid() or (p_email is not null and lower(u.email)=lower(p_email)));
    if v_used >= c.per_user_limit then
      return jsonb_build_object('valid',false,'error','You have already used this coupon'); end if;
  end if;

  v_disc := case when c.discount_type = 'percentage' then p_subtotal * c.discount_value / 100 else c.discount_value end;
  if c.max_discount is not null then v_disc := least(v_disc, c.max_discount); end if;
  v_disc := round(least(v_disc, p_subtotal), 2);

  return jsonb_build_object('valid',true,'coupon_id',c.id,'code',upper(c.code),'discount',v_disc,'description',c.description);
end $$;
