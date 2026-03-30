import os
import time
from dotenv import load_dotenv
from supabase import create_client, Client
import random

load_dotenv()
SUPABASE_URL = os.environ.get("SUPABASE_URL", "https://mock.supabase.co")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "mock_key")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def fetch_active_farms():
    print("[SUPABASE] Buscando fazendas e dados de usuários no banco...")
    try:
        # Puxa as fazendas unindo com os planos dos donos (Exemplo de logica mockada no python sem FK direta aqui)
        farms = supabase.table('farms').select('*').eq('status', 'active').execute()
        return farms.data
    except:
        return []

def collect_sentinel_data(geojson):
    print(f"[SENTINEL-2 API] (OData) Obtendo cena L2A para a area...")
    # TODO: Implementar sentinelhub python SDK ou OData
    time.sleep(1)
    return {"ndvi_mean": round(random.uniform(0.3, 0.8), 2), "cloud_coverage": 5}

def collect_nasa_power_data(coords):
    print(f"[NASA POWER API] (AG) Coletando climatologia agrícola na API REST...")
    # TODO: pynasapower chamadas de REST
    time.sleep(1)
    return {"t_max": 32.5, "t_min": 19.1, "precip_mm": 5.4}

def collect_planet_data(geojson):
    print(f"[PLANET API] Buscando imagens de 3m de resolução (Plano Premium)...")
    time.sleep(1)
    return {"status": "high_res_acquired", "ndvi_mean": round(random.uniform(0.3, 0.8), 2)}

def process_plot(plot, user_plan):
    print(f"\n--- Iniciando Extração para Talhão: {plot['name']} ---")
    data = {}
    
    # 1. Clima (Todos os planos)
    data['climate'] = collect_nasa_power_data(plot['geometry'])
    
    # 2. Satélite (Depende do Plano)
    if user_plan == 'premium':
        print("[PLANO PREMIUM DETECTADO] Usando Planet API.")
        data['satellite'] = collect_planet_data(plot['geometry'])
    else:
        print("[PLANO BÁSICO] Usando Sentinel-2.")
        data['satellite'] = collect_sentinel_data(plot['geometry'])

    return data

def run_cron_cycle():
    print("=========================================")
    print("Iniciando Orquestrador Proativo (CRON)...")
    
    farms = fetch_active_farms()
    if not farms:
        print("Nenhuma fazenda encontrada. Skiping.")
        return

    for farm in farms:
        # Mocking user profile
        user_plan = 'basic' # Na vida real buscariamos do `profiles` table baseado em `farm.owner_id`
        
        try:
            plots = supabase.table('plots').select('*').eq('farm_id', farm['id']).execute()
            for plot in plots.data:
                # Onde veriamos a regra de negocios: Básico (5d), Premium (1d)
                collected_data = process_plot(plot, user_plan)
                print(f"[DADOS BRUTOS] = {collected_data}")
                
                # Chamaria a IA (Gemini) e envio do WhatsApp aqui
                print(f"[PRÓXIMO PASSO] -> Enviar para report_generator_and_sender.py")
        except:
             print("Erro ao processar as requisições para a:", farm['name'])

if __name__ == "__main__":
    while True:
        run_cron_cycle()
        # Sleep for hours (MVP mock rodando 1 vez ao dia base)
        print("Fim do ciclo de coleta. Aguardando 24 horas...")
        time.sleep(86400)
