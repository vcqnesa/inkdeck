-- Inkdeck's database (already set up in the Supabase project "Inkdeck").
-- Everything a person saves in Inkdeck: one row per folder, card, and their house.
create table public.inkdeck_items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('folder', 'card', 'house')),
  id text not null,
  data jsonb,
  deleted boolean not null default false,
  updated bigint not null,               -- client time of the change (ms), used to pick the newest copy
  synced_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);

alter table public.inkdeck_items enable row level security;

-- Each person can only see and change their own rows.
create policy "Read own items" on public.inkdeck_items
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own items" on public.inkdeck_items
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Change own items" on public.inkdeck_items
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Remove own items" on public.inkdeck_items
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.inkdeck_items to authenticated;
revoke all on public.inkdeck_items from anon;
