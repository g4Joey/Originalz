-- Clothing store template. Run once in the Supabase SQL editor.
create extension if not exists pgcrypto;

-- One row per client store.
create table if not exists tenants (
  id                  uuid primary key default gen_random_uuid(),
  slug                text unique not null,
  name                text not null,
  tagline             text not null default '',
  about               text not null default '',
  address             text not null default '',
  phone               text not null default '',
  whatsapp_display    text not null default '',      -- number customers see / wa.me link
  wa_phone_number_id  text unique,                   -- Meta "Phone number ID" for this store
  theme_color         text not null default '#111111',
  banner_text         text not null default '',
  banner_active       boolean not null default false,
  delivery_info       text not null default '',      -- e.g. "Delivery in Accra GH₵30 · Pickup in Osu"
  -- Official brand media for ORIGINAL items:
  --   off            = only the owner's photos
  --   link_only      = owner's photos + "View on adidas.com" link
  --   image_and_link = official product image + link + owner's photos
  official_media_mode text not null default 'off' check (official_media_mode in ('off','link_only','image_and_link')),
  plan                text not null default 'basic' check (plan in ('basic','pro')), -- pro = customer assistant
  -- Homepage sections in display order, e.g. [{"id":"hero","visible":true}, ...]. Empty = defaults (lib/sections.ts).
  sections            jsonb not null default '[]',
  -- Product types in display order, e.g. [{"name":"Sneakers","visible":true}]. Hidden types (and their items) don't show in the shop.
  categories          jsonb not null default '[]',
  status              text not null default 'active' check (status in ('active','suspended')), -- suspended = shop offline (e.g. unpaid)
  created_at          timestamptz not null default now()
);

-- WHITELIST: only these numbers can edit the store. Digits only with country code (e.g. 233241234567).
create table if not exists owner_numbers (
  tenant_id uuid not null references tenants(id) on delete cascade,
  phone     text not null check (phone ~ '^[0-9]{8,15}$'),
  name      text not null default '',
  primary key (tenant_id, phone)
);

create table if not exists products (
  id                   uuid primary key default gen_random_uuid(),
  tenant_id            uuid not null references tenants(id) on delete cascade,
  name                 text not null,
  brand                text not null default '',
  category             text not null default '',    -- Sneakers, Tops, Jeans, Dresses...
  audience             text not null default 'unisex' check (audience in ('men','women','kids','unisex')),
  price                numeric(10,2) not null check (price >= 0),
  compare_at_price     numeric(10,2) check (compare_at_price is null or compare_at_price >= 0), -- "was" price when on sale
  featured             boolean not null default false, -- shown in the hero
  sizes                text[] not null default '{}',
  color                text not null default '',     -- main colour (first variant)
  variants             jsonb not null default '[]',  -- colourways: [{id, color, code, images:[{url, official}], sizes:[in stock], in_stock}]
  description          text not null default '',
  photos               jsonb not null default '[]', -- owner's own photos (array of URLs)
  is_original          boolean not null default false,  -- owner states it's a genuine branded item
  official_status      text not null default 'none' check (official_status in ('none','pending','approved','rejected')),
  official_image_url   text,
  official_product_url text,
  official_source      text,                         -- e.g. "adidas.com"
  in_stock             boolean not null default true,
  visible              boolean not null default true, -- "delete" = hide, so it can be undone
  sort                 int not null default 0,
  created_at           timestamptz not null default now()
);
create index if not exists products_tenant on products (tenant_id, created_at desc);
create index if not exists products_storefront on products (tenant_id, visible, sort);

-- Photos the owner sent that haven't been attached to a product yet.
create table if not exists owner_uploads (
  id         bigserial primary key,
  tenant_id  uuid not null references tenants(id) on delete cascade,
  phone      text not null,
  url        text not null,
  used       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists owner_uploads_recent on owner_uploads (tenant_id, phone, used, created_at desc);

-- weekday: 0 = Sunday ... 6 = Saturday
create table if not exists hours (
  tenant_id  uuid not null references tenants(id) on delete cascade,
  weekday    int not null check (weekday between 0 and 6),
  open_time  text not null default '09:00',
  close_time text not null default '18:00',
  closed     boolean not null default false,
  primary key (tenant_id, weekday)
);

-- Order REQUESTS from customers; the owner confirms them on WhatsApp.
create table if not exists orders (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references tenants(id) on delete cascade,
  ref            text,                                -- 6-character reference shown to the customer
  items          jsonb not null default '[]',         -- web orders: [{product_id, variant_id, name, color, size, qty, price}] priced by the server
  total          numeric(10,2),
  address        text not null default '',
  product_id     uuid references products(id),
  size           text not null default '',
  color          text not null default '',
  qty            int not null default 1 check (qty between 1 and 20),
  customer_name  text not null,
  customer_phone text not null,
  channel        text not null default 'whatsapp' check (channel in ('whatsapp','web')),
  fulfilment     text not null default 'pickup' check (fulfilment in ('pickup','delivery')),
  delivery_area  text not null default '',
  status         text not null default 'pending' check (status in ('pending','confirmed','cancelled')),
  notes          text not null default '',
  created_at     timestamptz not null default now()
);
create index if not exists orders_tenant on orders (tenant_id, created_at desc);
create unique index if not exists orders_ref on orders (tenant_id, ref) where ref is not null;

-- CHANGE HISTORY: every edit stores before/after so "undo" can reverse it.
create table if not exists change_log (
  id          bigserial primary key,
  tenant_id   uuid not null references tenants(id) on delete cascade,
  actor_phone text not null,
  action      text not null,
  table_name  text not null,
  row_id      text not null,
  before      jsonb,          -- null = row was created
  after       jsonb,
  undone      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists change_log_tenant on change_log (tenant_id, id desc);

-- Short conversation memory for the bot.
create table if not exists messages (
  id         bigserial primary key,
  tenant_id  uuid not null references tenants(id) on delete cascade,
  phone      text not null,
  channel    text not null check (channel in ('owner','whatsapp','web')),
  role       text not null check (role in ('user','assistant')),
  content    text not null,
  created_at timestamptz not null default now()
);
create index if not exists messages_lookup on messages (tenant_id, phone, channel, id desc);

-- Meta can deliver the same webhook twice; this stops double edits.
create table if not exists processed_messages (
  wa_message_id text primary key,
  created_at    timestamptz not null default now()
);

-- ADMIN PANEL LOGINS (/admin). Passwords are scrypt hashes.
--   superadmin = platform owner (you): every store + /platform, notified of every change. tenant_id may be empty.
--   owner      = runs one store: products, orders, homepage, settings, team
--   staff      = helps in one store: products and orders only
-- The first superadmin is created with: npm run create-admin -- --role superadmin ...
create table if not exists admins (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       uuid references tenants(id) on delete cascade,
  name            text not null,
  email           text not null unique check (email = lower(email)),
  password_hash   text not null,
  phone           text check (phone is null or phone ~ '^[0-9]{8,15}$'), -- links web edits to the same person on WhatsApp
  role            text not null default 'owner' check (role in ('superadmin','owner','staff')),
  session_version int not null default 1,   -- bump to log this admin out everywhere
  created_at      timestamptz not null default now(),
  constraint admins_store_required check (role = 'superadmin' or tenant_id is not null)
);

-- Rate limiting events (failed logins, website chat per IP). Old rows can be deleted any time.
create table if not exists rate_events (
  id         bigserial primary key,
  key        text not null,          -- e.g. "login:email:x@y.com", "login:ip:1.2.3.4", "chat:ip:1.2.3.4"
  created_at timestamptz not null default now()
);
create index if not exists rate_events_key on rate_events (key, created_at desc);

-- Row level security: the public may only READ visible content. The server uses the service-role key.
alter table tenants            enable row level security;
alter table owner_numbers      enable row level security;
alter table products           enable row level security;
alter table owner_uploads      enable row level security;
alter table hours              enable row level security;
alter table orders             enable row level security;
alter table change_log         enable row level security;
alter table messages           enable row level security;
alter table processed_messages enable row level security;
alter table admins             enable row level security;   -- no public policies: server only
alter table rate_events        enable row level security;

drop policy if exists "public read products" on products;
create policy "public read products" on products for select using (visible);
drop policy if exists "public read hours" on hours;
create policy "public read hours" on hours for select using (true);

-- Public bucket for product photos sent over WhatsApp.
insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do nothing;

-- ---------- upgrades for databases created with an older version of this file (safe to re-run) ----------
alter table products add column if not exists variants jsonb not null default '[]';
alter table products add column if not exists audience text not null default 'unisex' check (audience in ('men','women','kids','unisex'));
alter table orders   add column if not exists ref text;
alter table orders   add column if not exists items jsonb not null default '[]';
alter table orders   add column if not exists total numeric(10,2);
alter table orders   add column if not exists address text not null default '';
create unique index if not exists orders_ref on orders (tenant_id, ref) where ref is not null;
alter table tenants  add column if not exists categories jsonb not null default '[]';
alter table tenants  add column if not exists status text not null default 'active' check (status in ('active','suspended'));
alter table admins   alter column tenant_id drop not null;
alter table admins   drop constraint if exists admins_role_check;
update admins set role = 'superadmin' where role = 'developer';
alter table admins   add constraint admins_role_check check (role in ('superadmin','owner','staff'));
alter table admins   drop constraint if exists admins_store_required;
alter table admins   add constraint admins_store_required check (role = 'superadmin' or tenant_id is not null);
