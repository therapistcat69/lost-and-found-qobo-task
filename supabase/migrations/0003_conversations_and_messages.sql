create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  inquirer_id uuid not null references public.users (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (item_id, inquirer_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.users (id) on delete cascade,
  message_text text not null check (length(trim(message_text)) > 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists conversations_item_id_idx on public.conversations (item_id, created_at desc);
create index if not exists conversations_inquirer_id_idx on public.conversations (inquirer_id, created_at desc);
create index if not exists messages_conversation_id_created_at_idx on public.messages (conversation_id, created_at asc);

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

revoke all on public.conversations from anon;
revoke all on public.messages from anon;

create policy "conversations_select_participants"
on public.conversations
for select
to authenticated
using (
  auth.uid() = inquirer_id
  or exists (
    select 1
    from public.items i
    where i.id = conversations.item_id
      and i.owner_user_id = auth.uid()
  )
);

create policy "conversations_insert_inquirer_only"
on public.conversations
for insert
to authenticated
with check (
  auth.uid() = inquirer_id
  and exists (
    select 1
    from public.items i
    where i.id = item_id
      and i.owner_user_id <> auth.uid()
  )
);

create policy "messages_select_participants"
on public.messages
for select
to authenticated
using (
  exists (
    select 1
    from public.conversations c
    join public.items i on i.id = c.item_id
    where c.id = messages.conversation_id
      and (c.inquirer_id = auth.uid() or i.owner_user_id = auth.uid())
  )
);

create policy "messages_insert_participants"
on public.messages
for insert
to authenticated
with check (
  auth.uid() = sender_id
  and exists (
    select 1
    from public.conversations c
    join public.items i on i.id = c.item_id
    where c.id = conversation_id
      and (c.inquirer_id = auth.uid() or i.owner_user_id = auth.uid())
  )
);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    execute 'alter publication supabase_realtime add table public.messages';
  end if;
end $$;
