create extension if not exists pgcrypto;
create extension if not exists pg_trgm;
create extension if not exists vector;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'item_category') then
    create type public.item_category as enum ('electronics', 'documentation', 'apparel', 'academic');
  end if;

  if not exists (select 1 from pg_type where typname = 'item_status') then
    create type public.item_status as enum ('lost', 'found', 'resolved');
  end if;

  if not exists (select 1 from pg_type where typname = 'claim_status') then
    create type public.claim_status as enum ('pending', 'approved', 'rejected');
  end if;
end $$;

create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  student_id text not null unique,
  campus_location text not null,
  contact_preference text not null check (contact_preference in ('email', 'phone', 'in_app')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  description text not null,
  category public.item_category not null,
  item_status public.item_status not null,
  location_identifier text not null,
  image_url text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  embedding vector(384)
);

create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  status public.claim_status not null default 'pending',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.found_item_stats (
  singleton boolean primary key default true check (singleton),
  total_active_found_count integer not null default 0,
  updated_at timestamptz not null default timezone('utc', now())
);

insert into public.found_item_stats (singleton, total_active_found_count)
values (true, 0)
on conflict (singleton) do nothing;

create index if not exists items_status_created_at_idx on public.items (item_status, created_at desc);
create index if not exists items_owner_user_id_idx on public.items (owner_user_id);
create index if not exists items_title_trgm_idx on public.items using gin (title gin_trgm_ops);
create index if not exists items_description_trgm_idx on public.items using gin (description gin_trgm_ops);
create index if not exists items_embedding_idx on public.items using ivfflat (embedding vector_cosine_ops) with (lists = 100);
create index if not exists claims_user_id_idx on public.claims (user_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.sync_found_item_stats()
returns trigger
language plpgsql
as $$
declare
  delta integer := 0;
begin
  if tg_op = 'INSERT' then
    if new.item_status = 'found' then
      delta := 1;
    end if;
  elsif tg_op = 'DELETE' then
    if old.item_status = 'found' then
      delta := -1;
    end if;
  elsif tg_op = 'UPDATE' then
    if old.item_status <> 'found' and new.item_status = 'found' then
      delta := 1;
    elsif old.item_status = 'found' and new.item_status <> 'found' then
      delta := -1;
    end if;
  end if;

  if delta <> 0 then
    insert into public.found_item_stats (singleton, total_active_found_count, updated_at)
    values (true, delta, timezone('utc', now()))
    on conflict (singleton) do update
      set total_active_found_count = public.found_item_stats.total_active_found_count + excluded.total_active_found_count,
          updated_at = timezone('utc', now());
  elsif tg_op = 'UPDATE' then
    update public.found_item_stats
      set updated_at = timezone('utc', now())
      where singleton = true;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists users_set_updated_at on public.users;
create trigger users_set_updated_at
before update on public.users
for each row
execute function public.set_updated_at();

drop trigger if exists items_set_updated_at on public.items;
create trigger items_set_updated_at
before update on public.items
for each row
execute function public.set_updated_at();

drop trigger if exists claims_set_updated_at on public.claims;
create trigger claims_set_updated_at
before update on public.claims
for each row
execute function public.set_updated_at();

drop trigger if exists items_sync_found_stats on public.items;
create trigger items_sync_found_stats
after insert or update or delete on public.items
for each row
execute function public.sync_found_item_stats();

alter table public.users enable row level security;
alter table public.items enable row level security;
alter table public.claims enable row level security;
alter table public.found_item_stats enable row level security;

revoke all on public.users from anon;
revoke all on public.items from anon;
revoke all on public.claims from anon;
revoke all on public.found_item_stats from anon;

create policy "users_select_own_profile"
on public.users
for select
to authenticated
using (auth.uid() = id);

create policy "users_insert_own_profile"
on public.users
for insert
to authenticated
with check (auth.uid() = id);

create policy "users_update_own_profile"
on public.users
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "users_delete_own_profile"
on public.users
for delete
to authenticated
using (auth.uid() = id);

create policy "items_select_active_feeds"
on public.items
for select
to authenticated
using (item_status in ('lost', 'found'));

create policy "items_insert_owned_records"
on public.items
for insert
to authenticated
with check (auth.uid() = owner_user_id);

create policy "items_update_owned_records"
on public.items
for update
to authenticated
using (auth.uid() = owner_user_id)
with check (auth.uid() = owner_user_id);

create policy "items_delete_owned_records"
on public.items
for delete
to authenticated
using (auth.uid() = owner_user_id);

create policy "claims_select_own_claims"
on public.claims
for select
to authenticated
using (auth.uid() = user_id);

create policy "claims_insert_own_claims"
on public.claims
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "claims_update_own_claims"
on public.claims
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "found_item_stats_select_authenticated"
on public.found_item_stats
for select
to authenticated
using (true);
