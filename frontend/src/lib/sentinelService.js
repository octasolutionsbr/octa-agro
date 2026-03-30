import { supabase } from './supabase';
import { searchSatelliteImagery } from './planetApi';

/**
 * SERVIÇO DE INTELIGÊNCIA SATELITAL (Sentinel-2 / Planet)
 * 
 * Gerencia o ciclo de vida das imagens:
 * 1. Sincronização automática de histórico (Timeline)
 * 2. Busca de imagens mais recentes (Cache-first)
 * 3. Armazenamento de URLs processadas (TCI, NDVI, NDWI)
 */
export const SentinelService = {

  /**
   * Sincroniza o histórico de imagens de uma fazenda.
   * Chamado quando uma nova fazenda é adicionada ou no primeiro acesso.
   */
  async syncFarmImagery(farmId, geometry) {
    console.log(`📡 Sincronizando histórico para Fazenda: ${farmId}`);

    // Definimos um range de 6 meses para o histórico inicial
    const dateEnd = new Date().toISOString().split('T')[0];
    const pastDate = new Date();
    pastDate.setMonth(pastDate.getMonth() - 6);
    const dateStart = pastDate.toISOString().split('T')[0];

    try {
      // 1. Busca cenas na Planet/Sentinel
      const scenes = await searchSatelliteImagery(geometry, dateStart, dateEnd);
      
      if (!scenes || scenes.length === 0) return [];

      // 2. Prepara os dados para o Supabase
      const imageryToInsert = scenes.map(scene => ({
        farm_id: farmId,
        acquired_at: scene.acquired,
        cloud_cover: scene.cloud_cover,
        ndvi_avg: scene.ndvi_avg,
        ndwi_avg: 0.15, // Mock initial NDWI
        tci_url: scene.thumb, // Por enquanto usamos a thumb, mas aqui seriam os endpoints Tiles
        ndvi_url: scene.thumb.replace('thumbnail', 'ndvi'), // Mocking structured URLs
        ndwi_url: scene.thumb.replace('thumbnail', 'ndwi')
      }));

      // 3. Upsert no banco (evita duplicados pelo acquired_at se configurado, ou apenas insere)
      // Nota: No mundo real, usaríamos um ON CONFLICT no acquired_at
      const { data, error } = await supabase
        .from('satellite_imagery')
        .upsert(imageryToInsert, { onConflict: 'farm_id,acquired_at' });

      if (error) throw error;
      
      return imageryToInsert;
    } catch (err) {
      console.error('Erro ao sincronizar imagens:', err);
      return [];
    }
  },

  /**
   * Obtém a lista de imagens salvas no banco para a Timeline.
   */
  async getImageryHistory(farmId) {
    const { data, error } = await supabase
      .from('satellite_imagery')
      .select('*')
      .eq('farm_id', farmId)
      .order('acquired_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar histórico:', error);
      return [];
    }
    return data;
  },

  /**
   * Garante que temos a imagem mais atualizada disponível.
   */
  async getLatestImagery(farmId, geometry) {
    // 1. Tenta buscar do banco primeiro
    const history = await this.getImageryHistory(farmId);
    
    // 2. Verifica se a última imagem é recente (menos de 5 dias)
    const now = new Date();
    const latest = history[0];
    
    if (latest && (now - new Date(latest.acquired_at)) < (5 * 24 * 60 * 60 * 1000)) {
       return latest;
    }

    // 3. Se não for recente ou não existir, sincroniza agora
    const newImages = await this.syncFarmImagery(farmId, geometry);
    return newImages[0] || latest;
  }
};
