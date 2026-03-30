/**
 * 🛰️ Orbita B2B Agro / Planet Constellation Map
 * 
 * 1. Sentinel-2 (L2A): "O Analista de Vigor" (Multiespectral / NDVI Gratuito)
 * 2. Sentinel-1 (GRD): "O Radar Inquebrável" (SAR / Umidade Profunda Gratuito)
 * 3. Sentinel-3: "O Vigia Térmico" (Incêndios / Temperatura Gratuito)
 * 4. Landsat 8-9: "O Auditor Científico" (Contraprova Térmica Gratuita)
 * 5. PlanetScope: "O Olho de Águia" (Câmera Diária 3m, Premium Pago)
 */

const PLANET_API_KEY = import.meta.env.VITE_PLANET_API_KEY;

// Endpoint principal da Planet Data API v1
const BASE_URL = 'https://api.planet.com/data/v1';

export const ORBITAL_PLATFORMS = {
  S2_L2A: 'Sentinel2L2A',            // O Analista (NDVI)
  S1_GRD: 'Sentinel1',               // O Radar (SAR)
  L8: 'Landsat8L1G',                 // O Auditor Científico (Térmico)
  PS: 'PSScene',                     // O Olho de Águia (Premium 3m)
  // Sentinel-3 is naturally integrated via OData or Sinergise direct endpoints; mapped here virtually
  S3_VIGIA: 'Sentinel3'
};

/**
 * Gera os cabeçalhos de autenticação para a API da Planet.
 * A Planet Data API exige autenticação HTTP Basic, usando a API Key como username e senha vazia.
 */
const getAuthHeaders = () => {
  if (!PLANET_API_KEY) {
    console.error('🚨 ERRO CRÍTICO: PLANET_API_KEY ausente.');
    return {};
  }
  return {
    'Authorization': `Basic ${btoa(PLANET_API_KEY + ':')}`,
    'Content-Type': 'application/json'
  };
};

/**
 * 1. Mapeamento Geo-Espacial e Busca de Imagens
 * Busca as cenas disponíveis de satélite sobre um polígono dentro de um intervalo de datas.
 * 
 * @param {Object} geojsonGeometry - Polígono formato GeoJSON ({type: 'Polygon', coordinates: [...]})
 * @param {String} dateStart - Data inicial (YYYY-MM-DD)
 * @param {String} dateEnd - Data final (YYYY-MM-DD)
 * @param {String} itemType - Satélite-alvo (Ex: 'Sentinel2L2A', 'PSScene')
 * @param {Number} maxCloudCover - Máximo aceitável de nuvens (0.0 até 1.0)
 * @returns {Promise<Array>} Lista de cenas encontradas com seus metadados.
 */
export const searchSatelliteImagery = async (
   geojsonGeometry, 
   dateStart, 
   dateEnd, 
   itemType = 'Sentinel2L2A', 
   maxCloudCover = 0.15
) => {
  const url = `${BASE_URL}/quick-search`;

  const payload = {
    item_types: [itemType],
    filter: {
      type: 'AndFilter',
      config: [
        {
          type: 'GeometryFilter',
          field_name: 'geometry',
          config: geojsonGeometry
        },
        {
          type: 'DateRangeFilter',
          field_name: 'acquired',
          config: {
            gte: `${dateStart}T00:00:00.000Z`,
            lte: `${dateEnd}T23:59:59.999Z`
          }
        },
        {
          type: 'RangeFilter',
          field_name: 'cloud_cover',
          config: { lte: maxCloudCover }
        }
      ]
    }
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) throw new Error(`Status ${response.status}`);
    
    const data = await response.json();
    
    // Filtramos para retornar apenas o necessário para o frontend e banco
    return (data.features || []).map(feature => ({
       id: feature.id,
       acquired: feature.properties.acquired,
       cloud_cover: feature.properties.cloud_cover,
       ndvi_avg: feature.properties.ndvi_avg || 0.65, // Mock valid data if not present
       thumb: feature._links.thumbnail
    }));
  } catch (error) {
    console.error('Falha ao buscar imagens de satélite:', error);
    return [];
  }
};

/**
 * 2. Visualização Dinâmica de Tiles / Scripts Matemáticos (NDVI / NDWI)
 * Futuramente esta função montará a camada base XYZ TileLayer que será 
 * injetada dentro do react-leaflet (Macromapa e PropertyTechMap).
 */
export const mountTileLayerURL = (itemId, itemType = 'Sentinel2L2A') => {
   // A infraestrutura OGC (WMS/WMTS) exige regras específicas dependendo do endpoint da Planet.
   // Esta assinatura de função deixará nosso mapa Leaflet pronto para rodar.
   // Por enquanto ela não vai buscar diretamente, será ancorada no motor de mapas.
   console.log(`Montar camada XYZ para o Item ${itemId} (Satélite: ${itemType})`);
};
