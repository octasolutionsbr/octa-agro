-- =====================================================================
-- 🚨 EXECUTE ESTE SQL NO SUPABASE SQL EDITOR (https://supabase.com)
-- Vá em: Dashboard > SQL Editor > New Query > Cole tudo > Run
-- =====================================================================

-- 1. ADICIONA COLUNAS DE COORDENADAS NA TABELA DE FAZENDAS
ALTER TABLE public.farms ADD COLUMN IF NOT EXISTS lat numeric;
ALTER TABLE public.farms ADD COLUMN IF NOT EXISTS lng numeric;
ALTER TABLE public.farms ADD COLUMN IF NOT EXISTS geojson jsonb;

-- 2. TABELA DE DADOS CLIMÁTICOS (NASA POWER)
CREATE TABLE IF NOT EXISTS public.climate_data (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    farm_id uuid REFERENCES public.farms(id) ON DELETE CASCADE NOT NULL,
    date date NOT NULL,
    temperature_avg numeric,
    temperature_max numeric,
    temperature_min numeric,
    precipitation_mm numeric,
    humidity_pct numeric,
    solar_radiation numeric,
    wind_speed numeric,
    created_at timestamp with time zone DEFAULT now(),
    UNIQUE(farm_id, date)
);

-- 3. TABELA DE RELATÓRIOS DE IA
CREATE TABLE IF NOT EXISTS public.ai_reports (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    farm_id uuid REFERENCES public.farms(id) ON DELETE CASCADE NOT NULL,
    report_type text NOT NULL DEFAULT 'scan',
    health_score integer,
    risk_level text DEFAULT 'Baixo',
    summary text,
    full_report jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT now()
);

-- 4. GARANTE QUE satellite_imagery EXISTE
CREATE TABLE IF NOT EXISTS public.satellite_imagery (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    farm_id uuid REFERENCES public.farms(id) ON DELETE CASCADE NOT NULL,
    acquired_at timestamp with time zone NOT NULL,
    cloud_cover numeric,
    ndvi_avg numeric,
    ndwi_avg numeric,
    tci_url text,
    ndvi_url text,
    ndwi_url text,
    created_at timestamp with time zone DEFAULT now(),
    UNIQUE(farm_id, acquired_at)
);

-- 5. LIBERA TUDO (Dev Mode)
ALTER TABLE public.climate_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.satellite_imagery ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "allow_all_climate" ON public.climate_data;
CREATE POLICY "allow_all_climate" ON public.climate_data FOR ALL USING (true);

DROP POLICY IF EXISTS "allow_all_reports" ON public.ai_reports;
CREATE POLICY "allow_all_reports" ON public.ai_reports FOR ALL USING (true);

DROP POLICY IF EXISTS "allow_all_imagery" ON public.satellite_imagery;
CREATE POLICY "allow_all_imagery" ON public.satellite_imagery FOR ALL USING (true);

DROP POLICY IF EXISTS "allow_all_farms" ON public.farms;
CREATE POLICY "allow_all_farms" ON public.farms FOR ALL USING (true);

DROP POLICY IF EXISTS "allow_all_alerts" ON public.alerts;
CREATE POLICY "allow_all_alerts" ON public.alerts FOR ALL USING (true);

DROP POLICY IF EXISTS "allow_all_orgs" ON public.organizations;
CREATE POLICY "allow_all_orgs" ON public.organizations FOR ALL USING (true);

-- PRONTO! Agora volte para o terminal e execute: python scan_now.py
