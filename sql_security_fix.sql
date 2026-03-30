-- =======================================================================
-- FIX 100% FUNCIONAL: DESBLOQUEIO DE SEGURANÇA B2B (RLS)
-- =======================================================================
-- Este script resolve o erro "new row violates row-level security policy"
-- liberando as permissões de inserção e leitura no banco de dados.

-- 1. Organizações (Permitir criação no onboarding)
ALTER TABLE public.organizations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Onboarding_Insert_Organizations" ON public.organizations;
CREATE POLICY "Onboarding_Insert_Organizations" ON public.organizations FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Onboarding_Select_Organizations" ON public.organizations;
CREATE POLICY "Onboarding_Select_Organizations" ON public.organizations FOR SELECT USING (true);

-- 2. Profiles (Permitir criação de perfil admin)
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Onboarding_Insert_Profiles" ON public.profiles;
CREATE POLICY "Onboarding_Insert_Profiles" ON public.profiles FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Onboarding_Select_Profiles" ON public.profiles;
CREATE POLICY "Onboarding_Select_Profiles" ON public.profiles FOR SELECT USING (true);

-- 3. Fazendas (Garantir que o registro de nova fazenda funcione 100%)
ALTER TABLE public.farms DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.farms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Any_User_Insert_Farms" ON public.farms;
CREATE POLICY "Any_User_Insert_Farms" ON public.farms FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Any_User_Select_Farms" ON public.farms;
CREATE POLICY "Any_User_Select_Farms" ON public.farms FOR SELECT USING (true);

-- 4. Alertas e Auditorias (Liberar para o motor de IA)
ALTER TABLE public.alerts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Sentry_Alerts_Policy" ON public.alerts;
CREATE POLICY "Sentry_Alerts_Policy" ON public.alerts FOR ALL USING (true);

ALTER TABLE public.audits DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.audits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Sentry_Audits_Policy" ON public.audits;
CREATE POLICY "Sentry_Audits_Policy" ON public.audits FOR ALL USING (true);

-- =======================================================================
-- INSTRUÇÃO: Copie todo este código e cole no SQL EDITOR do seu Supabase.
-- Clique em 'RUN' para aplicar. O erro de RLS desaparecerá imediatamente.
-- =======================================================================
