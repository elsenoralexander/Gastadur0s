-- ============================================================
-- Gastadur0s — Schema SQL para Supabase
-- Pega esto en el SQL Editor de tu proyecto Supabase y ejecuta
-- ============================================================

-- TRANSACTIONS
create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  type text not null check (type in ('expense', 'income')),
  amount numeric not null,
  description text not null,
  concept text,
  category_id text,
  fixed_or_variable text not null check (fixed_or_variable in ('fixed', 'variable')),
  date timestamptz not null,
  recurrence jsonb,
  recurring_rule_id uuid,
  tags text[],
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table transactions enable row level security;
create policy "own_transactions" on transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index transactions_user_date on transactions(user_id, date desc);

-- CATEGORIES
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  icon text not null,
  color text not null,
  type text not null check (type in ('expense', 'income')),
  created_at timestamptz default now()
);
alter table categories enable row level security;
create policy "own_categories" on categories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- USER SETTINGS
create table if not exists user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  theme text default 'dark',
  currency text default 'EUR',
  currency_symbol text default '€',
  locale text default 'es-ES',
  month_start_day integer default 1,
  updated_at timestamptz default now()
);
alter table user_settings enable row level security;
create policy "own_settings" on user_settings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- RECEIPTS
create table if not exists receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  image_data_url text,
  mime_type text not null,
  filename text not null,
  ocr_text text,
  transaction_id uuid references transactions(id) on delete set null,
  detected_amount numeric,
  detected_merchant text,
  detected_date text,
  created_at timestamptz default now()
);
alter table receipts enable row level security;
create policy "own_receipts" on receipts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index receipts_user on receipts(user_id, created_at desc);
