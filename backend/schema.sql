-- Supabase Schema para o Agro MVP SaaS

-- Extensão para UUID (caso não esteja ativa)
create extension if not exists "uuid-ossp";

-- Tabela Profiles (Estendendo a auth.users do Supabase)
create table public.profiles (
  id uuid references auth.users not null primary key,
  email text,
  whatsapp_number text,
  role text default 'farmer',
  subscription_plan text default 'basic',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabela Farms
create table public.farms (
  id uuid default uuid_generate_v4() primary key,
  owner_id uuid references public.profiles(id) not null,
  name text not null,
  status text default 'active',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabela Plots (Talhões)
create table public.plots (
  id uuid default uuid_generate_v4() primary key,
  farm_id uuid references public.farms(id) on delete cascade not null,
  name text not null,
  geometry jsonb not null, -- GeoJSON
  area_hectares numeric,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabela Reports
create table public.reports (
  id uuid default uuid_generate_v4() primary key,
  plot_id uuid references public.plots(id) on delete cascade not null,
  report_date date not null,
  content jsonb not null,
  sent_status text default 'pending',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabela Chat Logs
create table public.chat_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  message text not null,
  role text not null CHECK (role IN ('user', 'assistant')),
  timestamp timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Trigger para criar profile automaticamente ao usuário assinar no Supabase Auth
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
