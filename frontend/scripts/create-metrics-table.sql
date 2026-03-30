-- =====================================================
-- TABELA: farm_metrics_history
-- Telemetria bruta de índices espectrais por fazenda.
-- Vinculada à timeline de imagens (acquired_at).
-- Projetada para consumo futuro pela IA (Gemini API).
-- =====================================================

CREATE TABLE IF NOT EXISTS public.farm_metrics_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  acquired_at DATE NOT NULL,

  -- Índice de Vegetação (NDVI) — Bandas B08/B04
  avg_ndvi DOUBLE PRECISION,
  min_ndvi DOUBLE PRECISION,
  max_ndvi DOUBLE PRECISION,
  stdev_ndvi DOUBLE PRECISION,

  -- Índice de Umidade (NDMI) — Bandas B08/B11
  avg_ndmi DOUBLE PRECISION,
  min_ndmi DOUBLE PRECISION,
  max_ndmi DOUBLE PRECISION,
  stdev_ndmi DOUBLE PRECISION,

  -- Cobertura de Nuvens (percentual de pixels mascarados)
  cloud_coverage_pct DOUBLE PRECISION,

  -- Refletância bruta média por banda espectral (para análise avançada com IA)
  band_b02_mean DOUBLE PRECISION, -- Azul
  band_b03_mean DOUBLE PRECISION, -- Verde
  band_b04_mean DOUBLE PRECISION, -- Vermelho
  band_b08_mean DOUBLE PRECISION, -- NIR (Infravermelho Próximo)
  band_b11_mean DOUBLE PRECISION, -- SWIR (Infravermelho de Ondas Curtas)

  -- Contagem de pixels válidos (sem nuvens) dentro do polígono
  valid_pixel_count INTEGER,

  -- Metadados de ingestão
  created_at TIMESTAMPTZ DEFAULT now(),
  sync_source TEXT DEFAULT 'cron-script', -- 'cron-script' | 'frontend-fallback'

  -- Constraint de unicidade: uma entrada por fazenda/data
  CONSTRAINT uq_farm_metrics_date UNIQUE (farm_id, acquired_at)
);

-- Índice para consultas rápidas por fazenda (séries temporais)
CREATE INDEX IF NOT EXISTS idx_farm_metrics_farm_date
  ON public.farm_metrics_history (farm_id, acquired_at DESC);

-- RLS (Row Level Security) — mantém o padrão do projeto
ALTER TABLE public.farm_metrics_history ENABLE ROW LEVEL SECURITY;

-- Política: permite leitura e escrita para usuários autenticados (anon key)
CREATE POLICY "Acesso público farm_metrics_history"
  ON public.farm_metrics_history
  FOR ALL
  USING (true)
  WITH CHECK (true);
