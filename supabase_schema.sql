-- =======================================================================
-- B2B AGRO SAAS - ESTRUTURA GLOBAL DE BANCO DE DADOS (SUPABASE / POSTGIS)
-- =======================================================================

-- 1. Habilita a extensão do PostGIS para Cálculos Matemáticos de Satélite (Obrigatório)
create extension if not exists postgis schema extensions;

-- ==========================================
-- ESTRUTURA DE TABELAS PRINCIPAIS
-- ==========================================

-- Tabela: Organizations (Cooperativas / Bancos / Tradings - Multi-Tenancy Base)
create table public.organizations (
    id uuid default gen_random_uuid() primary key,
    name text not null,
    cnpj text unique,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabela: Profiles (Funcionários logados do B2B)
create table public.profiles (
    id uuid references auth.users on delete cascade primary key,
    organization_id uuid references public.organizations(id) on delete set null,
    full_name text not null,
    role text check (role in ('admin', 'auditor', 'viewer', 'producer')) default 'viewer',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabela: Farms (O Core do Negócio. Onde aplicaremos O POSTGIS)
create table public.farms (
    id uuid default gen_random_uuid() primary key,
    organization_id uuid references public.organizations(id) on delete cascade not null,
    name text not null,
    car_code text unique not null,
    producer_name text not null,
    total_area_ha numeric not null,
    city text not null,
    state text not null,
    
    -- O Segredo: Uma coluna que armazena a forma geométrica da fazenda em coordenadas WGS 84 (Lng/Lat)
    boundary geography(POLYGON, 4326), 
    
    status text check (status in ('Regular', 'Analise', 'Restricao')) default 'Regular',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabela: Audits (Onde guardaremos os Laudos gerados pelo Analista de Vigor e SentryEngine)
create table public.audits (
    id uuid default gen_random_uuid() primary key,
    farm_id uuid references public.farms(id) on delete cascade not null,
    agent_id uuid references public.profiles(id),
    type text not null, -- Ex: 'Renovação Custeio'
    status text check (status in ('Pendente', 'Em Revisão', 'Concluído', 'Crítico')) default 'Pendente',
    
    -- Coluna JSONB para salvar as respostas dinâmicas da NASA e da Planet para futuras consultas
    sentry_report jsonb default '{}'::jsonb,
    
    verdict text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabela: Alerts (O feed do "AlertCenter" do Radar Inquebrável e Vigia Térmico)
create table public.alerts (
    id uuid default gen_random_uuid() primary key,
    farm_id uuid references public.farms(id) on delete cascade not null,
    type text not null, -- 'Deflação Vigor', 'Foco Incêndio'
    severity text check (severity in ('Normal', 'Atenção', 'Crítica')) not null,
    category text check (category in ('Hídrico', 'Clima', 'Fogo', 'Sanitário')) not null,
    description text,
    is_active boolean default true,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==========================================
-- BLINDAGEM MULTI-TENANT B2B (Row Level Security)
-- ==========================================

-- Habilita proteção em todas as tabelas (Se tentarem hackear a API, o banco bloqueia no nível de Célula)
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.farms enable row level security;
alter table public.audits enable row level security;
alter table public.alerts enable row level security;

-- Política Mestra: Usuários só podem ler Fazendas cadastradas sob o CNPJ da própria Cooperativa deles!
create policy "Leitura Multi-Tenant de Fazendas" 
    on public.farms for select 
    using ( organization_id = (select organization_id from public.profiles where id = auth.uid()) );

-- Política Mestra: Usuários só podem ler Alertas que perteçam a uma Fazenda que esteja sob a tutela da cooperativa deles
create policy "Leitura Multi-Tenant de Alertas" 
    on public.alerts for select 
    using ( 
        farm_id in (
            select id from public.farms 
            where organization_id = (select organization_id from public.profiles where id = auth.uid())
        ) 
    );
