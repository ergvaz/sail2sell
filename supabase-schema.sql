-- Run this in your Supabase SQL editor to set up the database

-- Leads table
create table public.leads (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text,
  address text,
  phone text,
  email text,
  status text not null default 'prospect',
  outreach_type text not null default 'cold_call',
  opening_line text,
  notes text,
  revenue numeric(10,2),
  follow_up_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- House pins (D2D map)
create table public.house_pins (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  latitude double precision not null,
  longitude double precision not null,
  address text,
  status text not null default 'knocked',
  opening_line text,
  notes text,
  follow_up_at timestamptz,
  created_at timestamptz default now()
);

-- Practice sessions
create table public.practice_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  scenario text not null,
  duration_seconds integer not null default 0,
  ai_score integer not null default 0,
  ai_feedback text,
  transcript text,
  created_at timestamptz default now()
);

-- Profiles (public stats)
create table public.profiles (
  user_id uuid references auth.users(id) on delete cascade primary key,
  display_name text,
  bio text,
  is_public boolean default true,
  created_at timestamptz default now()
);

-- Row-level security
alter table public.leads enable row level security;
alter table public.house_pins enable row level security;
alter table public.practice_sessions enable row level security;
alter table public.profiles enable row level security;

-- Policies: users can only access their own data
create policy "leads_own" on public.leads for all using (auth.uid() = user_id);
create policy "pins_own" on public.house_pins for all using (auth.uid() = user_id);
create policy "practice_own" on public.practice_sessions for all using (auth.uid() = user_id);
create policy "profiles_own" on public.profiles for all using (auth.uid() = user_id);
create policy "profiles_public_read" on public.profiles for select using (is_public = true);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Updated_at trigger for leads
create or replace function update_updated_at()
returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

create trigger leads_updated_at before update on public.leads
  for each row execute procedure update_updated_at();
