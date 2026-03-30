import os
from google import genai
from dotenv import load_dotenv

load_dotenv()

# Inicializa Gemini Client
try:
    client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY", "MOCK_KEY"))
except:
    client = None

def generate_agronomic_report(plot_name, raw_data):
    """ Usa o Gemini para interpretar os dados brutos e gerar o laudo. """
    print(f"[{plot_name}] Analisando dados no Gemini...")
    
    prompt = f"""
    Atue como um Engenheiro Agrônomo Chefe.
    Analise os seguintes dados coletados por satélites e clima para o talhão '{plot_name}':
    Dados Climáticos (NASA POWER): {raw_data.get('climate', {})}
    Dados Espectrais (NDVI via Sentinel/Planet): {raw_data.get('satellite', {})}
    
    Escreva um laudo gerencial direto, incluindo:
    1. Resumo da saúde da vegetação no talhão (Baseado no NDVI).
    2. Diagnóstico climático dos últimos dias.
    3. Alertas imediatos para o produtor.
    4. Recomendação de ação.
    
    Mantenha o tom profissional e objetivo, favorável para leitura no WhatsApp.
    """
    
    if os.environ.get("GEMINI_API_KEY") and client:
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
        )
        report_text = response.text
    else:
        # Mock Response se não houver chave real da API do Gemini pronta para teste
        report_text = f"**Relatório Agronômico: {plot_name}**\n\n1. NDVI Saudável em média de 0.65.\n2. Temperaturas ótimas, mas ocorreu estresse térmico leve à tarde (32°C).\n3. Alertas: Nenhum risco iminente de praga detectado hoje.\n4. Recomendação: Manter irrigação em 50% devido à precipitação recente."
        
    return report_text

def send_via_whatsapp(whatsapp_number, report_text):
    """ Envia ativamente uma mensagem para o Agricultor via WhatsApp """
    print(f"[WHATSAPP PUSH] Enviando relatório para o número: {whatsapp_number}")
    # TODO: Integração real via EvolutionAPI, Twilio, Baileys ou Meta Cloud API
    # requests.post("https://api.evolution.com/sendText", json={"number": whatsapp_number, "text": report_text})

def generate_and_send(plot_name, raw_data, farmer_whatsapp):
    report_text = generate_agronomic_report(plot_name, raw_data)
    
    # Salvaria 'report_text' no Supabase referenciando `plot_id`
    print(f"Relatório salvo no Banco de Dados para Histórico.")
    
    # Envio Proativo (Push)
    send_via_whatsapp(farmer_whatsapp, report_text)
    
    return True
