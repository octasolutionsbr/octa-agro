-- =======================================================================
-- SISTEMA DE CADASTRO B2C (PRODUTOR RURAL) - GATILHOS DE BANCO DE DADOS
-- =======================================================================
-- Esse script implementa o "Onboarding" de Agricultores direto no App B2C.
-- O Produtor tem uma "Organization" atrelada a ele como Proprietário Único,
-- mantendo a compatibilidade arquitetural com as Cooperativas (B2B).

CREATE OR REPLACE FUNCTION public.handle_new_farmer_registration()
RETURNS TRIGGER AS $$
DECLARE
    new_org_id uuid;
BEGIN
    -- Verifica se o cadastro veio pelo fluxo do AGRICULTOR (B2C)
    IF new.raw_user_meta_data->>'role' = 'producer' THEN
        
        -- A) Cria uma Organização "Pessoa Física / Rural"
        INSERT INTO public.organizations (name, cnpj)
        VALUES (
            COALESCE(new.raw_user_meta_data->>'farm_org_name', new.raw_user_meta_data->>'full_name' || ' (Propriedade Rural)'),
            COALESCE(new.raw_user_meta_data->>'document', 'CPF/CNPJ Não Informado')
        ) RETURNING id INTO new_org_id;

        -- B) Cria o Perfil Producer
        INSERT INTO public.profiles (id, organization_id, full_name, role)
        VALUES (
            new.id,
            new_org_id,
            COALESCE(new.raw_user_meta_data->>'full_name', 'Produtor Rural'),
            'producer'
        );
    END IF;
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Limpa gatilho existente se necessário
DROP TRIGGER IF EXISTS on_auth_user_created_for_farmers ON auth.users;

-- Acopla o Gatilho
CREATE TRIGGER on_auth_user_created_for_farmers
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_farmer_registration();
