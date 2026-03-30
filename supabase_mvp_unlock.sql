-- ==========================================
-- SCRIPT DE HOMOLOGAÇÃO: DESBLOQUEIO DE SEGURANÇA (RLS)
-- ==========================================
-- Como os módulos de Login e Permissionamento (Auth) de Diretores/Analistas 
-- ainda não foram construídos nesta etapa da arquitetura, precisamos desativar 
-- temporariamente as Políticas Restritivas de Linha (RLS).
-- Dessa forma, o motor de inteligência e o formulário de portfólio poderão
-- transacionar os polígonos e laudos perfeitamente no Front-end sem serem barrados.

alter table public.organizations disable row level security;
alter table public.profiles disable row level security;
alter table public.farms disable row level security;
alter table public.audits disable row level security;
alter table public.alerts disable row level security;

-- Quando construirmos o Módulo de Acessos B2B, reativaremos o RLS!
