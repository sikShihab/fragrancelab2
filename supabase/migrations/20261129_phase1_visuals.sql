-- Phase 1 Visuals: shelf material theme on profiles + per-bottle fill_level on collection_items.
-- Idempotent migration with owner-only RLS policies.

alter table if exists profiles
  add column if not exists shelf_theme text not null default 'dark_walnut'
  check (shelf_theme in ('dark_walnut', 'marble', 'glass'));

alter table if exists collection_items
  add column if not exists fill_level int not null default 100
  check (fill_level >= 0 and fill_level <= 100);

alter table if exists profiles enable row level security;
alter table if exists collection_items enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'profile owner'
  ) then
    create policy "profile owner" on profiles
      for all using (auth.uid() = id) with check (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'collection_items' and policyname = 'collection owner'
  ) then
    create policy "collection owner" on collection_items
      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
end $$;
