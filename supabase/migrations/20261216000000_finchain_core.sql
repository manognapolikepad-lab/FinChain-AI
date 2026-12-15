create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  name text not null default '',
  profile jsonb not null default '{}'::jsonb,
  settings jsonb not null default
    '{"notifications":true,"emailAlerts":true,"smsAlerts":false,"autoSync":true,"lowBalanceAlert":true,"theme":"dark","currency":"INR","timezone":"Asia/Kolkata","language":"English"}'::jsonb,
  annual_income numeric(14, 2) not null default 0 check (annual_income >= 0),
  investments_80c numeric(14, 2) not null default 0 check (investments_80c >= 0),
  itr_profile jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date text not null default '',
  description text not null default '',
  amount numeric(14, 2) not null,
  type text not null check (type in ('credit', 'debit')),
  constraint transactions_amount_direction check (
    (type = 'credit' and amount >= 0) or (type = 'debit' and amount <= 0)
  ),
  category text not null default 'uncategorized',
  created_at timestamptz not null default now()
);
create index if not exists transactions_user_created_idx
  on public.transactions (user_id, created_at desc);

create or replace function public.financial_dashboard_summary()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with owned_transactions as (
    select id, date, description, amount, type, category, created_at
    from public.transactions
    where user_id = (select auth.uid())
  ),
  totals as (
    select
      coalesce(sum(amount) filter (where type = 'credit'), 0) as total_credit,
      coalesce(sum(abs(amount)) filter (where type = 'debit'), 0) as total_debit,
      count(*) as transaction_count
    from owned_transactions
  ),
  categories as (
    select coalesce(jsonb_object_agg(category, total), '{}'::jsonb) as spending
    from (
      select coalesce(category, 'uncategorized') as category, sum(abs(amount)) as total
      from owned_transactions
      where type = 'debit'
      group by coalesce(category, 'uncategorized')
    ) as category_totals
  ),
  recent as (
    select coalesce(jsonb_agg(to_jsonb(recent_row)), '[]'::jsonb) as transactions
    from (
      select id, date, description, amount, type, category, created_at
      from owned_transactions
      order by created_at desc
      limit 10
    ) as recent_row
  )
  select jsonb_build_object(
    'totalCredit', totals.total_credit,
    'totalDebit', totals.total_debit,
    'balance', totals.total_credit - totals.total_debit,
    'spendingByCategory', categories.spending,
    'transactionCount', totals.transaction_count,
    'recentTransactions', recent.transactions
  )
  from totals cross join categories cross join recent;
$$;

create table if not exists public.itr_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  assessment_year text not null,
  data jsonb not null default '{}'::jsonb,
  prefill jsonb,
  status text not null default 'draft' check (status in ('draft', 'generated')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, assessment_year)
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 10000),
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_user_created_idx
  on public.chat_messages (user_id, created_at);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  file_name text not null,
  storage_path text not null unique,
  sha256 text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.bank_consents (
  id uuid primary key default gen_random_uuid(),
  consent_id uuid not null unique default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  bank_code text not null,
  bank_name text not null,
  status text not null default 'PENDING'
    check (status in ('PENDING', 'CONSENT_APPROVED', 'LINKED')),
  account_number text not null,
  masked_account text,
  balance numeric(14, 2),
  created_at timestamptz not null default now()
);
create index if not exists bank_consents_user_created_idx
  on public.bank_consents (user_id, created_at desc);

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default 'Personal workspace',
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists itr_drafts_set_updated_at on public.itr_drafts;
create trigger itr_drafts_set_updated_at
before update on public.itr_drafts
for each row execute function public.set_updated_at();

drop trigger if exists workspaces_set_updated_at on public.workspaces;
create trigger workspaces_set_updated_at
before update on public.workspaces
for each row execute function public.set_updated_at();

create or replace function public.create_finchain_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do update
  set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_finchain on auth.users;
create trigger on_auth_user_created_finchain
after insert on auth.users
for each row execute function public.create_finchain_profile();

insert into public.profiles (id, email, name)
select
  users.id,
  coalesce(users.email, ''),
  coalesce(users.raw_user_meta_data ->> 'name', '')
from auth.users as users
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.itr_drafts enable row level security;
alter table public.chat_messages enable row level security;
alter table public.reports enable row level security;
alter table public.bank_consents enable row level security;
alter table public.workspaces enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
for select to authenticated using (id = (select auth.uid()));
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
for update to authenticated using (id = (select auth.uid()))
with check (id = (select auth.uid()));

drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions
for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own" on public.transactions
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own" on public.transactions
for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "itr_drafts_all_own" on public.itr_drafts;
create policy "itr_drafts_all_own" on public.itr_drafts
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "chat_messages_select_own" on public.chat_messages;
create policy "chat_messages_select_own" on public.chat_messages
for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "chat_messages_insert_own" on public.chat_messages;
create policy "chat_messages_insert_own" on public.chat_messages
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "chat_messages_delete_own" on public.chat_messages;
create policy "chat_messages_delete_own" on public.chat_messages
for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "reports_select_own" on public.reports;
create policy "reports_select_own" on public.reports
for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own" on public.reports
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "reports_delete_own" on public.reports;
create policy "reports_delete_own" on public.reports
for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "bank_consents_all_own" on public.bank_consents;
create policy "bank_consents_all_own" on public.bank_consents
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "workspaces_all_own" on public.workspaces;
create policy "workspaces_all_own" on public.workspaces
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

grant select, insert, update on public.profiles to authenticated;
grant select, insert, delete on public.transactions to authenticated;
grant execute on function public.financial_dashboard_summary() to authenticated;
grant select, insert, update, delete on public.itr_drafts to authenticated;
grant select, insert, delete on public.chat_messages to authenticated;
grant select, insert, delete on public.reports to authenticated;
grant select, insert, update, delete on public.bank_consents to authenticated;
grant select, insert, update, delete on public.workspaces to authenticated;

create or replace function public.finchain_schema_health()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    to_regclass('public.profiles') is not null
    and to_regclass('public.transactions') is not null
    and to_regclass('public.itr_drafts') is not null
    and to_regclass('public.chat_messages') is not null
    and to_regclass('public.reports') is not null
    and to_regclass('public.bank_consents') is not null
    and to_regclass('public.workspaces') is not null;
$$;
grant execute on function public.finchain_schema_health() to anon, authenticated;

insert into storage.buckets (id, name, public)
values ('financial-reports', 'financial-reports', false)
on conflict (id) do update set public = false;
grant select, insert, delete on storage.objects to authenticated;

drop policy if exists "financial_reports_read_own" on storage.objects;
create policy "financial_reports_read_own" on storage.objects
for select to authenticated
using (
  bucket_id = 'financial-reports'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
drop policy if exists "financial_reports_insert_own" on storage.objects;
create policy "financial_reports_insert_own" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'financial-reports'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
drop policy if exists "financial_reports_delete_own" on storage.objects;
create policy "financial_reports_delete_own" on storage.objects
for delete to authenticated
using (
  bucket_id = 'financial-reports'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

do $$
begin
  alter publication supabase_realtime add table public.profiles;
exception when duplicate_object or undefined_object then
  null;
end;
$$;

do $$
begin
  alter publication supabase_realtime add table public.transactions;
exception when duplicate_object or undefined_object then
  null;
end;
$$;

do $$
begin
  alter publication supabase_realtime add table public.reports;
exception when duplicate_object or undefined_object then
  null;
end;
$$;

do $$
begin
  alter publication supabase_realtime add table public.chat_messages;
exception when duplicate_object or undefined_object then
  null;
end;
$$;
