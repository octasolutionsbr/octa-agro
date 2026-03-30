-- =======================================================================
-- SISTEMA DE CADASTRO B2B (COOPERATIVAS) - GATILHOS DE BANCO DE DADOS
-- =======================================================================
-- Esse script implementa o "Onboarding Automatizado" onde o Cadastro do 
-- Administrador no painel gera automaticamente uma Instituição isolada e 
-- atrela o Perfil Admin à ela.

-- 1. Cria a Função que será engatilhada sempre que um cadastro via auth for feito
CREATE OR REPLACE FUNCTION public.handle_new_cooperative_registration()
RETURNS TRIGGER AS $$
DECLARE
    new_org_id uuid;
BEGIN
    -- Verifica se o cadastro veio pelo fluxo Institucional de Cooperativa
    IF new.raw_user_meta_data->>'role' = 'admin' THEN
        
        -- A) Cria a nova Instituição
        INSERT INTO public.organizations (name, cnpj)
        VALUES (
            COALESCE(new.raw_user_meta_data->>'org_name', 'Nome Institucional Pendente'),
            new.raw_user_meta_data->>'cnpj'
        ) RETURNING id INTO new_org_id;

        -- B) Cria o Perfil Admin e Atrala à Instituição Isolada
        INSERT INTO public.profiles (id, organization_id, full_name, role)
        VALUES (
            new.id,
            new_org_id,
            COALESCE(new.raw_user_meta_data->>'full_name', 'Administrador Global'),
            'admin'
        );
    END IF;
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Limpa gatilhos antigos para não dar erro
DROP TRIGGER IF EXISTS on_auth_user_created_for_cooperatives ON auth.users;

-- 3. Acopla o Gatilho na Tabela Padrão de Autenticação
CREATE TRIGGER on_auth_user_created_for_cooperatives
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_cooperative_registration();

-- 4. Opcional: Libera a Tabela organizations para os triggers operarem quietamente
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow_anon_orgs_insert" ON public.organizations;
CREATE POLICY "allow_anon_orgs_insert" ON public.organizations FOR INSERT WITH CHECK (true);
