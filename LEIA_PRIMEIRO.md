# 🚀 AÇÃO OBRIGATÓRIA - Execute antes de testar

## Passo 1: Execute o SQL no Supabase
1. Abra o [Supabase Dashboard](https://supabase.com/dashboard)
2. Vá em **SQL Editor** → **New Query**
3. Copie e cole todo o conteúdo do arquivo `sql_full_migration.sql`
4. Clique em **Run**
5. Deve mostrar "Success. No rows returned" ✅

## Passo 2: Execute o Scan Real
Volte para o terminal e execute:
```
cd backend
python scan_now.py
```

## Passo 3: Teste no Frontend
1. Abra `http://localhost:5173`
2. Vá em **Portfólio** → clique na fazenda → deve abrir mapa técnico
3. Vá em **Alertas** → deve mostrar alertas reais baseados no clima
4. Vá em **Macromapa** → fazenda aparece como marcador
