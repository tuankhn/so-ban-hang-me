export const SUPABASE_SETUP_SQL = `-- Khởi tạo bảng & kho ảnh cho Sổ Bán Hàng Của Mẹ (chạy 1 lần trong Supabase SQL Editor)

create table if not exists public.shop_settings (
  id text primary key default 'default',
  shop_name text not null default 'CỬA HÀNG VẬT TƯ NÔNG NGHIỆP',
  address text not null default '',
  phone text not null default '',
  business_line text not null default 'Chuyên phân bón, thuốc BVTV sầu riêng & vật tư nông nghiệp',
  seller_name text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  price bigint not null default 0,
  unit text not null default 'Chai',
  category text not null default 'thuoc-sau-rieng',
  image_url text,
  image_data_url text,
  note text,
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id text primary key,
  invoice_number text not null,
  customer_name text not null default '',
  customer_address text not null default '',
  customer_phone text default '',
  note text default '',
  items jsonb not null default '[]'::jsonb,
  total_amount bigint not null default 0,
  issued_date text not null,
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.shop_settings enable row level security;
alter table public.products enable row level security;
alter table public.invoices enable row level security;

grant usage on schema public to anon, authenticated;
grant all on table public.shop_settings to anon, authenticated;
grant all on table public.products to anon, authenticated;
grant all on table public.invoices to anon, authenticated;

drop policy if exists "shop_settings_all_access" on public.shop_settings;
create policy "shop_settings_all_access"
  on public.shop_settings for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "products_all_access" on public.products;
create policy "products_all_access"
  on public.products for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "invoices_all_access" on public.invoices;
create policy "invoices_all_access"
  on public.invoices for all
  to anon, authenticated
  using (true)
  with check (true);

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "product_images_public_write" on storage.objects;
create policy "product_images_public_write"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'product-images');

drop policy if exists "product_images_public_update" on storage.objects;
create policy "product_images_public_update"
  on storage.objects for update
  to anon, authenticated
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');`;
