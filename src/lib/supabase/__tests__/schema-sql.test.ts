import { describe, expect, it } from 'vitest';
import { SUPABASE_SETUP_SQL } from '../schema-sql';

describe('SUPABASE_SETUP_SQL', () => {
  it('defines shop_settings, products, and invoices tables with soft-delete columns', () => {
    expect(SUPABASE_SETUP_SQL).toContain('create table if not exists public.shop_settings');
    expect(SUPABASE_SETUP_SQL).toContain('create table if not exists public.products');
    expect(SUPABASE_SETUP_SQL).toContain('create table if not exists public.invoices');
    expect(SUPABASE_SETUP_SQL).toContain('is_deleted boolean not null default false');
    expect(SUPABASE_SETUP_SQL).toContain('deleted_at timestamptz');
  });

  it('configures public product-images storage bucket, table grants, and RLS policies', () => {
    expect(SUPABASE_SETUP_SQL).toContain("insert into storage.buckets (id, name, public)");
    expect(SUPABASE_SETUP_SQL).toContain("'product-images'");
    expect(SUPABASE_SETUP_SQL).toContain('enable row level security');
    expect(SUPABASE_SETUP_SQL).toContain('grant all on table public.shop_settings to anon, authenticated');
    expect(SUPABASE_SETUP_SQL).toContain('grant all on table public.products to anon, authenticated');
    expect(SUPABASE_SETUP_SQL).toContain('grant all on table public.invoices to anon, authenticated');
  });
});
