alter table public.conversations
  add column if not exists owner_last_read_at timestamptz,
  add column if not exists inquirer_last_read_at timestamptz;

create index if not exists conversations_owner_last_read_at_idx on public.conversations (owner_last_read_at);
create index if not exists conversations_inquirer_last_read_at_idx on public.conversations (inquirer_last_read_at);
