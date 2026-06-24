-- TradeLog Pro — Complete Database Schema
-- Run this in Supabase SQL Editor or via CLI

-- ═══════════════════════════════════════════
-- EXTENSIONS
-- ═══════════════════════════════════════════
create extension if not exists "uuid-ossp";

-- ═══════════════════════════════════════════
-- PROFILES (extends auth.users)
-- ═══════════════════════════════════════════
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text,
  full_name text,
  avatar_url text,
  user_uid text unique, -- TL_XXXXX display ID
  is_admin boolean default false,
  plan text default 'trial' check (plan in ('trial','starter','pro','revoked')),
  billing_cycle text default 'monthly' check (billing_cycle in ('monthly','yearly')),
  trial_started_at timestamptz default now(),
  trial_days int default 3,
  subscribed_at timestamptz,
  subscription_expires_at timestamptz,
  extra_ai_reviews int default 0,
  -- dashboard settings
  enabled_markets text[] default array['Crypto F&O','NSE F&O','Intraday Stocks','Swing Stocks','Forex','MCX'],
  dashboard_layout jsonb default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ═══════════════════════════════════════════
-- TRADES
-- ═══════════════════════════════════════════
create table if not exists public.trades (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  symbol text not null,
  market text not null check (market in ('Crypto F&O','NSE F&O','Intraday Stocks','Swing Stocks','Forex','MCX')),
  direction text not null check (direction in ('LONG','SHORT')),
  trade_type text check (trade_type in ('Scalp','Intraday','Swing','Positional')),
  strategy text,
  entry_price numeric(18,4) not null,
  exit_price numeric(18,4),
  stop_loss numeric(18,4),
  take_profit numeric(18,4),
  quantity numeric(18,4) default 1,
  pnl numeric(18,2),
  rr_ratio numeric(8,2),
  emotion text,
  notes text,
  lessons text,
  screenshots text[] default array[]::text[],
  tags text[] default array[]::text[],
  broker text,
  import_source text, -- 'zerodha','upstox','angelone','manual'
  entry_at timestamptz not null default now(),
  exit_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ═══════════════════════════════════════════
-- CHECKLIST STATE (per user)
-- ═══════════════════════════════════════════
create table if not exists public.checklist_state (
  user_id uuid references public.profiles(id) on delete cascade primary key,
  state jsonb default '{}',
  updated_at timestamptz default now()
);

-- ═══════════════════════════════════════════
-- AI REVIEW USAGE
-- ═══════════════════════════════════════════
create table if not exists public.ai_usage (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  month text not null, -- 'YYYY-MM'
  count int default 0,
  unique(user_id, month)
);

-- ═══════════════════════════════════════════
-- SUBSCRIPTIONS / PAYMENTS
-- ═══════════════════════════════════════════
create table if not exists public.payments (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  razorpay_order_id text,
  razorpay_payment_id text,
  plan text not null,
  billing_cycle text,
  amount_inr numeric(10,2) not null,
  status text default 'pending' check (status in ('pending','success','failed','refunded')),
  created_at timestamptz default now()
);

-- ═══════════════════════════════════════════
-- PROP FIRM TRACKER
-- ═══════════════════════════════════════════
create table if not exists public.prop_challenges (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  firm_name text not null, -- 'Funded4','PropTradersHub','TopStep','FTMO', etc.
  account_size numeric(14,2),
  profit_target_pct numeric(6,2),
  daily_drawdown_pct numeric(6,2),
  max_drawdown_pct numeric(6,2),
  current_balance numeric(14,2),
  phase text default 'Phase 1' check (phase in ('Phase 1','Phase 2','Funded','Failed','Passed')),
  start_date date,
  end_date date,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ═══════════════════════════════════════════
-- PRICING CONFIG (admin-editable)
-- ═══════════════════════════════════════════
create table if not exists public.pricing_config (
  id int primary key default 1, -- single row
  trial_days int default 3,
  starter_monthly int default 99,
  starter_yearly int default 79,
  starter_ai_reviews int default 5,
  pro_monthly int default 199,
  pro_yearly int default 159,
  pro_ai_reviews int default 15,
  ai_bundle_price int default 49,
  ai_bundle_size int default 10,
  updated_at timestamptz default now()
);

-- Seed default pricing
insert into public.pricing_config (id) values (1) on conflict (id) do nothing;

-- ═══════════════════════════════════════════
-- WAITLIST / LEADS (for landing page)
-- ═══════════════════════════════════════════
create table if not exists public.leads (
  id uuid default uuid_generate_v4() primary key,
  email text unique not null,
  name text,
  source text, -- 'landing','referral','google','organic'
  utm_campaign text,
  created_at timestamptz default now()
);

-- ═══════════════════════════════════════════
-- ROW LEVEL SECURITY
-- ═══════════════════════════════════════════
alter table public.profiles enable row level security;
alter table public.trades enable row level security;
alter table public.checklist_state enable row level security;
alter table public.ai_usage enable row level security;
alter table public.payments enable row level security;
alter table public.prop_challenges enable row level security;

-- Profiles: users can only see/edit their own
create policy "profiles_own" on public.profiles
  for all using (auth.uid() = id);

-- Admin can see all profiles
create policy "profiles_admin" on public.profiles
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
  );

-- Trades: own only
create policy "trades_own" on public.trades
  for all using (auth.uid() = user_id);

-- Checklist: own only
create policy "checklist_own" on public.checklist_state
  for all using (auth.uid() = user_id);

-- AI usage: own only
create policy "ai_usage_own" on public.ai_usage
  for all using (auth.uid() = user_id);

-- Payments: own only
create policy "payments_own" on public.payments
  for all using (auth.uid() = user_id);

-- Prop challenges: own only
create policy "prop_own" on public.prop_challenges
  for all using (auth.uid() = user_id);

-- Pricing config: readable by all authenticated, editable by admin only
alter table public.pricing_config enable row level security;
create policy "pricing_read" on public.pricing_config for select using (auth.role() = 'authenticated');
create policy "pricing_admin" on public.pricing_config for update using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
);

-- Leads: insert by anyone (anon), read by admin
alter table public.leads enable row level security;
create policy "leads_insert" on public.leads for insert with check (true);
create policy "leads_admin_read" on public.leads for select using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
);

-- ═══════════════════════════════════════════
-- FUNCTIONS
-- ═══════════════════════════════════════════

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
declare
  new_uid text;
begin
  new_uid := 'TL_' || upper(substring(md5(new.id::text) from 1 for 5));
  insert into public.profiles (id, email, full_name, user_uid)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', new_uid);
  
  insert into public.checklist_state (user_id, state)
  values (new.id, '{}');
  
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Auto-update updated_at
create or replace function public.update_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger trades_updated_at before update on public.trades
  for each row execute procedure public.update_updated_at();
create trigger profiles_updated_at before update on public.profiles
  for each row execute procedure public.update_updated_at();
create trigger prop_updated_at before update on public.prop_challenges
  for each row execute procedure public.update_updated_at();

-- ═══════════════════════════════════════════
-- STORAGE BUCKETS
-- ═══════════════════════════════════════════
insert into storage.buckets (id, name, public) values ('trade-screenshots', 'trade-screenshots', false) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict do nothing;

-- Screenshot storage policies
create policy "screenshots_own_upload" on storage.objects for insert
  with check (bucket_id = 'trade-screenshots' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "screenshots_own_read" on storage.objects for select
  using (bucket_id = 'trade-screenshots' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "screenshots_own_delete" on storage.objects for delete
  using (bucket_id = 'trade-screenshots' and auth.uid()::text = (storage.foldername(name))[1]);

-- ═══════════════════════════════════════════
-- INDEXES for performance
-- ═══════════════════════════════════════════
create index if not exists trades_user_id_idx on public.trades(user_id);
create index if not exists trades_market_idx on public.trades(market);
create index if not exists trades_entry_at_idx on public.trades(entry_at desc);
create index if not exists trades_pnl_idx on public.trades(pnl);
create index if not exists ai_usage_user_month_idx on public.ai_usage(user_id, month);
create index if not exists payments_user_id_idx on public.payments(user_id);
create index if not exists prop_user_id_idx on public.prop_challenges(user_id);
