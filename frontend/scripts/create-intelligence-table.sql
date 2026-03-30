-- =====================================================
-- TABELA: farm_intelligence_core
-- Pacote de Dados Multidimensional por Fazenda/Cena.
-- Fonte Única da Verdade (Single Source of Truth).
-- Projetada para consumo pela IA (Gemini API).
-- =====================================================
-- COPIE E COLE NO SQL EDITOR DO SUPABASE:
-- https://supabase.com/dashboard/project/toimpjbvyzhbgfytbich/sql/new
-- =====================================================

CREATE TABLE IF NOT EXISTS public.farm_intelligence_core (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  acquired_at DATE NOT NULL,

  -- ═══════════════════════════════════════
  -- CAMADA ÓPTICA (Sentinel-2 L2A)
  -- ═══════════════════════════════════════
  -- NDVI (Vigor Vegetativo) — B08/B04
  s2_ndvi_mean DOUBLE PRECISION,
  s2_ndvi_min DOUBLE PRECISION,
  s2_ndvi_max DOUBLE PRECISION,
  s2_ndvi_stdev DOUBLE PRECISION,

  -- EVI (Enhanced Vegetation Index) — 2.5*(B08-B04)/(B08+6*B04-7.5*B02+1)
  s2_evi_mean DOUBLE PRECISION,

  -- NDMI (Estresse Hídrico) — B08/B11
  s2_ndmi_mean DOUBLE PRECISION,
  s2_ndmi_min DOUBLE PRECISION,
  s2_ndmi_max DOUBLE PRECISION,
  s2_ndmi_stdev DOUBLE PRECISION,

  -- Cobertura de Nuvens (% de pixels mascarados por SCL)
  s2_cloud_pct DOUBLE PRECISION,

  -- Reflectância bruta por banda
  s2_b02_mean DOUBLE PRECISION,  -- Blue
  s2_b03_mean DOUBLE PRECISION,  -- Green
  s2_b04_mean DOUBLE PRECISION,  -- Red
  s2_b08_mean DOUBLE PRECISION,  -- NIR
  s2_b11_mean DOUBLE PRECISION,  -- SWIR1
  s2_b12_mean DOUBLE PRECISION,  -- SWIR2
  s2_valid_pixels INTEGER,

  -- ═══════════════════════════════════════
  -- CAMADA RADAR (Sentinel-1 GRD - SAR)
  -- ═══════════════════════════════════════
  -- Retroespalhamento em dB
  s1_vv_mean DOUBLE PRECISION,    -- Polarização VV (estrutura vegetal)
  s1_vh_mean DOUBLE PRECISION,    -- Polarização VH (volume de biomassa)
  s1_vv_stdev DOUBLE PRECISION,
  s1_vh_stdev DOUBLE PRECISION,
  s1_cr_mean DOUBLE PRECISION,    -- Cross-Ratio VH/VV (indicador de umidade do solo)

  -- ═══════════════════════════════════════
  -- CAMADA TÉRMICA (Sentinel-3 SLSTR)
  -- ═══════════════════════════════════════
  s3_lst_mean DOUBLE PRECISION,     -- Land Surface Temperature (°C)
  s3_lst_min DOUBLE PRECISION,
  s3_lst_max DOUBLE PRECISION,

  -- ═══════════════════════════════════════
  -- CAMADA AGROMETEOROLÓGICA (NASA POWER)
  -- ═══════════════════════════════════════
  nasa_temp_mean DOUBLE PRECISION,   -- Temperatura média do ar (°C)
  nasa_temp_max DOUBLE PRECISION,    -- Temperatura máxima (°C)
  nasa_temp_min DOUBLE PRECISION,    -- Temperatura mínima (°C)
  nasa_precip DOUBLE PRECISION,      -- Precipitação total (mm/dia)
  nasa_humidity DOUBLE PRECISION,    -- Umidade relativa (%)
  nasa_wind_speed DOUBLE PRECISION,  -- Velocidade do vento (m/s)
  nasa_solar_rad DOUBLE PRECISION,   -- Radiação solar (MJ/m²/dia)

  -- ═══════════════════════════════════════
  -- METADADOS DE INGESTÃO
  -- ═══════════════════════════════════════
  raw_payload JSONB,                 -- Payload JSON bruto (backup de todos os dados para debug)
  sync_version TEXT DEFAULT 'v3.0',
  sync_source TEXT DEFAULT 'cron-script',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),

  -- Unicidade: 1 pacote por fazenda/data
  CONSTRAINT uq_intelligence_core UNIQUE (farm_id, acquired_at)
);

-- Índice para série temporal rápida
CREATE INDEX IF NOT EXISTS idx_intelligence_farm_date
  ON public.farm_intelligence_core (farm_id, acquired_at DESC);

-- RLS
ALTER TABLE public.farm_intelligence_core ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acesso publico farm_intelligence_core"
  ON public.farm_intelligence_core FOR ALL USING (true) WITH CHECK (true);
