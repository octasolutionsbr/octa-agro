import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://sua-url-aqui.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sua-chave-aqui';

if (!import.meta.env.VITE_SUPABASE_URL) {
  console.warn('⚠️ Supabase URL ou Chave Anon estão faltando no arquivo .env. Certifique-se de salvar as chaves corretamente usando a aba de ambiente do seu sistema.');
}

/**
 * Instância universal do Banco de Dados.
 * Todas as tabelas, Storage e a Inteligência Mapped (PostGIS) 
 * serão canalizadas por aqui.
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
