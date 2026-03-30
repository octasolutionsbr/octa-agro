/**
 * 🛰️ Sentinel Hub Process API - Serviço de Imagens de Satélite Reais
 * 
 * Integração direta com Copernicus Data Space Ecosystem (CDSE) / Sentinel Hub
 * para obter imagens Sentinel-2 L2A processadas com evalscripts personalizados.
 * 
 * ⚠️ MODO FORÇADO: Sem fallback ESRI. Se falhar, exibe erro detalhado.
 * 
 * Suporta 3 camadas:
 *   1. Cores (True Color) - B04/B03/B02
 *   2. Vigor (NDVI) - B08/B04 com ColorRamp  
 *   3. Hídrico (NDMI) - B08/B11
 */

// ====================================
// CONFIGURAÇÃO
// ====================================

const SH_CLIENT_ID = (import.meta.env.VITE_SH_CLIENT_ID || '').trim();
const SH_CLIENT_SECRET = (import.meta.env.VITE_SH_CLIENT_SECRET || '').trim();

// ── Endpoints via PROXY do Vite (evita CORS) ──
// vite.config.js faz rewrite:
//   /sh-auth/*  → https://services.sentinel-hub.com/auth/*
//   /cdse-auth/* → https://identity.dataspace.copernicus.eu/auth/*
//   /sh-api/*   → https://services.sentinel-hub.com/api/*
//   /cdse-api/* → https://sh.dataspace.copernicus.eu/api/*
const SH_TOKEN_URL_PROXY = '/sh-auth/realms/main/protocol/openid-connect/token';
const CDSE_TOKEN_URL_PROXY = '/cdse-auth/realms/CDSE/protocol/openid-connect/token';
const SH_PROCESS_URL_PROXY = '/sh-api/v1/process';
const CDSE_PROCESS_URL_PROXY = '/cdse-api/v1/process';

// Endpoints diretos (para produção)
const SH_TOKEN_URL_DIRECT = 'https://services.sentinel-hub.com/auth/realms/main/protocol/openid-connect/token';
const CDSE_TOKEN_URL_DIRECT = 'https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token';
const SH_PROCESS_URL_DIRECT = 'https://services.sentinel-hub.com/api/v1/process';
const CDSE_PROCESS_URL_DIRECT = 'https://sh.dataspace.copernicus.eu/api/v1/process';

// Seleciona plataforma: 'sentinel-hub' = SH clássico, qualquer outro valor = CDSE
const USE_CDSE = import.meta.env.VITE_SH_PLATFORM !== 'sentinel-hub';
const IS_DEV = import.meta.env.DEV;

const TOKEN_URL = IS_DEV
  ? (USE_CDSE ? CDSE_TOKEN_URL_PROXY : SH_TOKEN_URL_PROXY)
  : (USE_CDSE ? CDSE_TOKEN_URL_DIRECT : SH_TOKEN_URL_DIRECT);

const PROCESS_URL = IS_DEV
  ? (USE_CDSE ? CDSE_PROCESS_URL_PROXY : SH_PROCESS_URL_PROXY)
  : (USE_CDSE ? CDSE_PROCESS_URL_DIRECT : SH_PROCESS_URL_DIRECT);

// O data_type muda dependendo da plataforma
const DATA_TYPE = USE_CDSE ? 'S2L2A' : 'sentinel-2-l2a';

// Log de configuração no boot
console.log('🛰️ [SentinelHub] ══════════════════════════════════════');
console.log(`   Modo:        ${IS_DEV ? '🛠️ DEV (Proxy Vite)' : '🚀 PROD (direto)'}`);
console.log(`   Plataforma:  ${USE_CDSE ? 'CDSE (Copernicus)' : 'Sentinel Hub Clássico'}`);
console.log(`   Data Type:   ${DATA_TYPE}`);
console.log(`   Token URL:   ${TOKEN_URL}`);
console.log(`   Process URL: ${PROCESS_URL}`);
console.log(`   Client ID:   ${SH_CLIENT_ID ? SH_CLIENT_ID.substring(0, 8) + '...' : '❌ NÃO CONFIGURADO'}`);
console.log(`   Secret:      ${SH_CLIENT_SECRET ? '***' + SH_CLIENT_SECRET.slice(-4) : '❌ NÃO CONFIGURADO'}`);
console.log('══════════════════════════════════════════════════════');

// Cache do token OAuth2
let cachedToken = null;
let tokenExpiry = 0;

// Cache de imagens por chave
const imageCache = new Map();

// Último erro detalhado para exibição na UI
let lastError = null;

// ====================================
// EVALSCRIPTS DO SENTINEL-2
// ====================================

/**
 * True Color com contraste aprimorado e compressão de highlights.
 * Bandas: B04 (Red), B03 (Green), B02 (Blue)
 */
const EVALSCRIPT_TRUE_COLOR = `//VERSION=3
function setup() {
  return {
    input: ["B04", "B03", "B02", "dataMask"],
    output: { bands: 4 }
  };
}

const maxR = 3.0;
const midR = 0.13;
const sat = 1.2;
const gamma = 1.8;

function evaluatePixel(smp) {
  const rgbLin = satEnh(sAdj(smp.B04), sAdj(smp.B03), sAdj(smp.B02));
  return [sRGB(rgbLin[0]), sRGB(rgbLin[1]), sRGB(rgbLin[2]), smp.dataMask];
}

function sAdj(a) {
  return adjGamma(adj(a, midR, 1, maxR));
}

const gOff = 0.01;
const gOffPow = Math.pow(gOff, gamma);
const gOffRange = Math.pow(1 + gOff, gamma) - gOffPow;

function adjGamma(b) {
  return (Math.pow((b + gOff), gamma) - gOffPow) / gOffRange;
}

function satEnh(r, g, b) {
  const avgS = (r + g + b) / 3.0 * (1 - sat);
  return [clip(avgS + r * sat), clip(avgS + g * sat), clip(avgS + b * sat)];
}

function clip(s) {
  return s < 0 ? 0 : s > 1 ? 1 : s;
}

function adj(a, tx, ty, maxC) {
  var ar = clip(a / maxC, 0, 1);
  return ar * (ar * (tx / maxC + ty - 1) - ty) / (ar * (2 * tx / maxC - 1) - tx / maxC);
}

const sRGB = (c) => c <= 0.0031308 ? (12.92 * c) : (1.055 * Math.pow(c, 0.41666666666) - 0.055);`;

/**
 * NDVI com ColorRamp detalhado (-0.5 a 1.0)
 * Bandas: B08 (NIR), B04 (Red)
 */
const EVALSCRIPT_NDVI = `//VERSION=3
function setup() {
  return {
    input: ["B04", "B08", "dataMask"],
    output: { bands: 4 }
  };
}

const ramp = [
  [-0.5, 0x0c0c0c],
  [-0.2, 0xbfbfbf],
  [-0.1, 0xdbdbdb],
  [0, 0xeaeaea],
  [0.025, 0xfff9cc],
  [0.05, 0xede8b5],
  [0.075, 0xddd89b],
  [0.1, 0xccc682],
  [0.125, 0xbcb76b],
  [0.15, 0xafc160],
  [0.175, 0xa3cc59],
  [0.2, 0x91bf51],
  [0.25, 0x7fb247],
  [0.3, 0x70a33f],
  [0.35, 0x609635],
  [0.4, 0x4f892d],
  [0.45, 0x3f7c23],
  [0.5, 0x306d1c],
  [0.55, 0x216011],
  [0.6, 0x0f540a],
  [1, 0x004400],
];

const visualizer = new ColorRampVisualizer(ramp);

function evaluatePixel(samples) {
  let ndvi = index(samples.B08, samples.B04);
  let imgVals = visualizer.process(ndvi);
  return imgVals.concat(samples.dataMask);
}`;

/**
 * NDMI / Stress Hídrico 
 * Bandas: B08 (NIR 820nm), B11 (SWIR 1600nm)
 */
const EVALSCRIPT_NDMI = `//VERSION=3
function setup() {
  return {
    input: ["B08", "B11", "dataMask"],
    output: { bands: 4 }
  };
}

function evaluatePixel(samples) {
  let ndmi = (samples.B08 - samples.B11) / (samples.B08 + samples.B11);
  if (ndmi <= 0) return [1, 1, 1, samples.dataMask];
  if (ndmi <= 0.2) return [0, 0.8, 0.9, samples.dataMask];
  if (ndmi <= 0.4) return [0, 0.5, 0.9, samples.dataMask];
  return [0, 0, 0.7, samples.dataMask];
}`;

// ====================================
// MAPEAMENTO DE CAMADAS
// ====================================
const LAYER_EVALSCRIPTS = {
  'Cores': EVALSCRIPT_TRUE_COLOR,
  'Vigor': EVALSCRIPT_NDVI,
  'Hidrico': EVALSCRIPT_NDMI,
  'Natural': EVALSCRIPT_TRUE_COLOR,
  'NDVI': EVALSCRIPT_NDVI,
  'NDWI': EVALSCRIPT_NDMI
};

// ====================================
// UTILIDADES GEO
// ====================================

/**
 * Cria um GeoJSON Polygon retangular a partir de lat/lng e tamanho em hectares.
 * Isto é usado como FALLBACK quando a fazenda não tem polígono cadastrado.
 * Gera um retângulo centrado nas coordenadas com área aproximada.
 */
function createBBoxPolygon(lat, lng, areaHa = 1000) {
  // Converte hectares para graus (aproximação grosseira)
  // 1° lat ≈ 111 km, 1° lng ≈ 111 km * cos(lat)
  const areaKm2 = areaHa / 100;
  const sideKm = Math.sqrt(areaKm2);
  const latDelta = sideKm / 111.0 / 2;
  const lngDelta = sideKm / (111.0 * Math.cos(lat * Math.PI / 180)) / 2;
  
  // Garante um mínimo visível (pelo menos ~0.01° ≈ 1.1km)
  const minDelta = 0.005;
  const finalLatD = Math.max(latDelta, minDelta);
  const finalLngD = Math.max(lngDelta, minDelta);

  const polygon = {
    type: 'Polygon',
    coordinates: [[
      [lng - finalLngD, lat - finalLatD],
      [lng + finalLngD, lat - finalLatD],
      [lng + finalLngD, lat + finalLatD],
      [lng - finalLngD, lat + finalLatD],
      [lng - finalLngD, lat - finalLatD]  // Fechar o polígono
    ]]
  };

  console.log(`📐 [SentinelHub] BBox gerado a partir de lat/lng:`);
  console.log(`   Centro: [${lng.toFixed(6)}, ${lat.toFixed(6)}]`);
  console.log(`   Área estimada: ${areaHa} ha`);
  console.log(`   BBox: [${(lng - finalLngD).toFixed(6)}, ${(lat - finalLatD).toFixed(6)}] → [${(lng + finalLngD).toFixed(6)}, ${(lat + finalLatD).toFixed(6)}]`);
  
  return polygon;
}

/**
 * Normaliza qualquer formato de GeoJSON/geometry para um Polygon válido.
 * Aceita:
 *   - { type: 'Polygon', coordinates: [...] }
 *   - { type: 'Feature', geometry: { type: 'Polygon', ... } }
 *   - { type: 'FeatureCollection', features: [{ geometry: ... }] }
 *   - String JSON que precisa ser parsed
 */
function normalizeGeometry(geojson) {
  if (!geojson) return null;

  // Se é string, tenta parsear
  let parsed = geojson;
  if (typeof geojson === 'string') {
    try {
      parsed = JSON.parse(geojson);
    } catch (e) {
      console.error('❌ [SentinelHub] Falha ao parsear GeoJSON string:', e);
      return null;
    }
  }

  // FeatureCollection → pega primeiro Feature
  if (parsed.type === 'FeatureCollection' && parsed.features?.length > 0) {
    return normalizeGeometry(parsed.features[0]);
  }

  // Feature → extrai geometry
  if (parsed.type === 'Feature' && parsed.geometry) {
    return normalizeGeometry(parsed.geometry);
  }

  // Polygon direto
  if (parsed.type === 'Polygon' && parsed.coordinates) {
    // Valida que tem coordenadas reais
    const coords = parsed.coordinates[0];
    if (!coords || coords.length < 4) {
      console.error('❌ [SentinelHub] Polygon com menos de 4 coordenadas');
      return null;
    }
    // Verifica se as coordenadas são números válidos
    const firstCoord = coords[0];
    if (!Array.isArray(firstCoord) || firstCoord.length < 2 || 
        isNaN(firstCoord[0]) || isNaN(firstCoord[1])) {
      console.error('❌ [SentinelHub] Coordenadas inválidas no Polygon:', firstCoord);
      return null;
    }
    return { type: 'Polygon', coordinates: parsed.coordinates };
  }

  // MultiPolygon → pega primeiro polígono
  if (parsed.type === 'MultiPolygon' && parsed.coordinates) {
    return { type: 'Polygon', coordinates: parsed.coordinates[0] };
  }

  console.error('❌ [SentinelHub] Tipo de geometria não suportado:', parsed.type);
  return null;
}

// ====================================
// AUTENTICAÇÃO OAUTH2
// ====================================

/**
 * Obtém um token OAuth2 do Sentinel Hub / CDSE.
 * Faz cache do token e reutiliza até expirar.
 */
async function getAccessToken() {
  // Retorna cache se ainda válido (margem de 60s)
  if (cachedToken && Date.now() < tokenExpiry - 60000) {
    console.log('🔑 [SentinelHub] Token OAuth2 reutilizado do cache');
    return cachedToken;
  }

  if (!SH_CLIENT_ID || !SH_CLIENT_SECRET) {
    const errorMsg = `❌ [SentinelHub] CREDENCIAIS AUSENTES!\n` +
      `   VITE_SH_CLIENT_ID: ${SH_CLIENT_ID ? '✅ Presente' : '❌ VAZIO'}\n` +
      `   VITE_SH_CLIENT_SECRET: ${SH_CLIENT_SECRET ? '✅ Presente' : '❌ VAZIO'}\n` +
      `   Verifique o arquivo .env e reinicie o servidor de desenvolvimento.`;
    console.error(errorMsg);
    lastError = { type: 'AUTH_MISSING', message: 'Credenciais VITE_SH_CLIENT_ID / VITE_SH_CLIENT_SECRET não encontradas no .env' };
    throw new Error(errorMsg);
  }

  try {
    console.log(`🔐 [SentinelHub] Requisitando token OAuth2...`);
    console.log(`   URL: ${TOKEN_URL}`);

    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: SH_CLIENT_ID,
      client_secret: SH_CLIENT_SECRET
    });

    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });

    if (!response.ok) {
      const errText = await response.text();
      const errorMsg = `❌ [SentinelHub] FALHA NA AUTENTICAÇÃO OAuth2\n` +
        `   Status HTTP: ${response.status} ${response.statusText}\n` +
        `   URL: ${TOKEN_URL}\n` +
        `   Resposta:\n${errText}`;
      console.error(errorMsg);
      lastError = { 
        type: 'AUTH_FAILED', 
        status: response.status,
        message: `Autenticação OAuth2 falhou: HTTP ${response.status}`,
        detail: errText.substring(0, 500)
      };
      throw new Error(errorMsg);
    }

    const data = await response.json();
    cachedToken = data.access_token;
    tokenExpiry = Date.now() + (data.expires_in * 1000);
    lastError = null;
    
    console.log(`✅ [SentinelHub] Token OAuth2 obtido com sucesso!`);
    console.log(`   Expira em: ${data.expires_in}s`);
    console.log(`   Token: ${cachedToken.substring(0, 20)}...`);
    return cachedToken;
  } catch (err) {
    if (!lastError) {
      lastError = { type: 'AUTH_NETWORK', message: `Erro de rede na autenticação: ${err.message}` };
    }
    console.error('❌ [SentinelHub] Exceção na autenticação:', err);
    throw err;
  }
}

// ====================================
// PROCESS API - BUSCA DE IMAGENS
// ====================================

/**
 * Busca uma imagem de satélite real do Sentinel-2 via Process API.
 * 
 * ⚠️ SEM FALLBACK. Se falhar, lança erro detalhado.
 * 
 * @param {Object|null} geojsonInput - GeoJSON Polygon OU null (usará lat/lng)
 * @param {string} layerId - 'Cores', 'Vigor' ou 'Hidrico'
 * @param {string} dateFrom - Data inicial ISO (YYYY-MM-DD)
 * @param {string} dateTo - Data final ISO (YYYY-MM-DD)
 * @param {number} width - Largura da imagem em pixels
 * @param {number} height - Altura da imagem em pixels
 * @param {Object} farmMeta - Metadados da fazenda (lat, lng, area) para fallback
 * @param {Object|null} overrideBBox - Opcional. Força a requisição usando um BBox estrito {minLng, minLat, maxLng, maxLat} em vez de geometry.
 * @returns {Promise<string>} URL do blob da imagem
 */
export async function fetchSentinelImage(geojsonInput, layerId = 'Cores', dateFrom = null, dateTo = null, width = 512, height = 512, farmMeta = null, overrideBBox = null) {
  // Verifica cache
  const cacheKey = `${layerId}-${dateFrom}-${dateTo}-${JSON.stringify(overrideBBox || geojsonInput?.coordinates?.[0]?.[0] || farmMeta)}`;
  if (imageCache.has(cacheKey)) {
    console.log(`📦 [SentinelHub] Cache hit: ${layerId}`);
    return imageCache.get(cacheKey);
  }

  // Obtém token — lança erro se falhar
  const token = await getAccessToken();

  // Normaliza o GeoJSON
  let geometry = normalizeGeometry(geojsonInput);
  
  // Fallback: gera BBox a partir de lat/lng se GeoJSON é null
  if (!geometry && farmMeta?.lat && farmMeta?.lng) {
    console.warn('⚠️ [SentinelHub] GeoJSON ausente/inválido. Gerando BBox a partir de lat/lng...');
    const areaHa = parseFloat(farmMeta.area) || 1000;
    geometry = createBBoxPolygon(farmMeta.lat, farmMeta.lng, areaHa);
  }

  if (!geometry) {
    const msg = 'Sem geometria válida: GeoJSON null/inválido e sem lat/lng de fallback.';
    console.error(`❌ [SentinelHub] ${msg}`);
    lastError = { type: 'NO_GEOMETRY', message: msg };
    throw new Error(msg);
  }

  // Datas: padrão = últimos 90 dias (janela ampla para encontrar imagens com pouca nuvem)
  if (!dateTo) {
    const now = new Date();
    dateTo = now.toISOString().split('T')[0];
  }
  if (!dateFrom) {
    const from = new Date(dateTo);
    from.setDate(from.getDate() - 90);
    dateFrom = from.toISOString().split('T')[0];
  }

  const evalscript = LAYER_EVALSCRIPTS[layerId] || EVALSCRIPT_TRUE_COLOR;

  // ── Montar Request Body ──
  // Se o frontend passou um overrideBBox, utilizamos bounds.bbox em vez de bounds.geometry.
  // Isso garante que o Sentinel Hub não aplique distorção indesejada ou cropping arbitrário.
  const boundsConfig = overrideBBox 
    ? {
        bbox: [overrideBBox.minLng, overrideBBox.minLat, overrideBBox.maxLng, overrideBBox.maxLat],
        properties: { crs: 'http://www.opengis.net/def/crs/EPSG/0/4326' }
      }
    : {
        geometry: geometry,
        properties: { crs: 'http://www.opengis.net/def/crs/EPSG/0/4326' }
      };

  const requestBody = {
    input: {
      bounds: boundsConfig,
      data: [{
        type: DATA_TYPE,
        dataFilter: {
          timeRange: {
            from: `${dateFrom}T00:00:00Z`,
            to: `${dateTo}T23:59:59Z`
          },
          maxCloudCoverage: 40,
          mosaickingOrder: 'leastCC'
        }
      }]
    },
    output: {
      width: width,
      height: height,
      responses: [{
        identifier: 'default',
        format: { type: 'image/png' }
      }]
    },
    evalscript: evalscript
  };

  console.log(`🛰️ [SentinelHub] ── Requisição Process API ──`);
  console.log(`   Camada: ${layerId}`);
  console.log(`   Data Type: ${DATA_TYPE}`);
  console.log(`   Período: ${dateFrom} → ${dateTo}`);
  console.log(`   Resolução: ${width}x${height}`);
  console.log(`   Geometry type: ${geometry.type}`);
  console.log(`   Coordenada [0]: [${geometry.coordinates[0][0][0].toFixed(6)}, ${geometry.coordinates[0][0][1].toFixed(6)}]`);
  console.log(`   Endpoint: ${PROCESS_URL}`);

  try {
    const response = await fetch(PROCESS_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'image/png'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const contentType = response.headers.get('content-type') || '';
      let errDetail = '';
      
      if (contentType.includes('json')) {
        const errJson = await response.json();
        errDetail = JSON.stringify(errJson, null, 2);
      } else {
        errDetail = await response.text();
      }

      const errorMsg = `❌ [SentinelHub] FALHA NA REQUISIÇÃO Process API\n` +
        `   Status HTTP: ${response.status} ${response.statusText}\n` +
        `   Camada: ${layerId}\n` +
        `   Período: ${dateFrom} → ${dateTo}\n` +
        `   URL: ${PROCESS_URL}\n` +
        `   Corpo do erro:\n${errDetail}`;
      
      console.error(errorMsg);
      console.error('📋 [SentinelHub] Request body completo:', JSON.stringify(requestBody, null, 2));
      
      lastError = {
        type: 'PROCESS_FAILED',
        status: response.status,
        layer: layerId,
        message: `Requisição falhou: HTTP ${response.status} para camada ${layerId}`,
        detail: errDetail.substring(0, 1000)
      };
      throw new Error(errorMsg);
    }

    // Verifica se a resposta é realmente uma imagem
    const responseContentType = response.headers.get('content-type') || '';
    if (!responseContentType.includes('image')) {
      const text = await response.text();
      console.error(`❌ [SentinelHub] Resposta não é uma imagem! Content-Type: ${responseContentType}`);
      console.error(`   Corpo: ${text.substring(0, 500)}`);
      lastError = {
        type: 'INVALID_RESPONSE',
        layer: layerId,
        message: `Resposta não é imagem: Content-Type ${responseContentType}`,
        detail: text.substring(0, 500)
      };
      throw new Error(`Resposta inesperada: Content-Type ${responseContentType}`);
    }

    // Converte a resposta em blob URL
    const blob = await response.blob();
    
    console.log(`📊 [SentinelHub] Análise do blob recebido:`);
    console.log(`   Tamanho: ${blob.size} bytes (${(blob.size / 1024).toFixed(1)} KB)`);
    console.log(`   MIME: ${blob.type}`);

    // Verifica se o blob não está vazio ou é claramente uma máscara transparente "Fantasma" (= sem cobertura Sentinel real).
    // PNGs transparentes em 512x512 costumam ficar bem pequenos (<3-4KB).
    // Imagem real do Sentinel com dados na fazenda pesa de 20KB a 100KB no mínimo.
    if (blob.size < 4000) {
      console.error(`❌ [SentinelHub] BARRADO: Arquivo Vazio ou Imagem Transparente Fantasma (${blob.size} bytes)!`);
      lastError = {
        type: 'EMPTY_IMAGE',
        layer: layerId,
        message: `Imagem vazia retornada (${blob.size} bytes). Sem dados para a região/período.`,
        detail: `Período: ${dateFrom} → ${dateTo}`
      };
      throw new Error(`Imagem fantasma (transparente) bloqueada para camada ${layerId}`);
    }

    const blobUrl = URL.createObjectURL(blob);
    
    // Cache
    imageCache.set(cacheKey, blobUrl);
    lastError = null;
    
    console.log(`✅ [SentinelHub] Imagem ${layerId} recebida!`);
    console.log(`   Blob URL: ${blobUrl}`);
    return blobUrl;
  } catch (err) {
    if (!lastError) {
      lastError = {
        type: 'NETWORK_ERROR',
        layer: layerId,
        message: `Erro de rede: ${err.message}`,
        detail: err.stack
      };
    }
    console.error(`❌ [SentinelHub] Exceção na requisição ${layerId}:`, err);
    throw err;
  }
}

/**
 * Busca as 3 camadas de uma vez para uma fazenda.
 */
export async function fetchAllLayers(geojson, dateFrom = null, dateTo = null, farmMeta = null) {
  const results = {};
  const errors = {};
  
  const promises = ['Cores', 'Vigor', 'Hidrico'].map(async (layer) => {
    try {
      const url = await fetchSentinelImage(geojson, layer, dateFrom, dateTo, 512, 512, farmMeta);
      results[layer] = url;
    } catch (err) {
      errors[layer] = err.message;
      results[layer] = null;
      console.error(`❌ [SentinelHub] Falha na camada ${layer}:`, err.message);
    }
  });

  await Promise.all(promises);
  
  if (Object.keys(errors).length > 0) {
    console.error('❌ [SentinelHub] Resumo de erros por camada:', errors);
  }
  
  return results;
}

/**
 * Verifica se o serviço está configurado corretamente.
 */
export function isSentinelHubConfigured() {
  const configured = !!(SH_CLIENT_ID && SH_CLIENT_SECRET);
  if (!configured) {
    console.warn('⚠️ [SentinelHub] isSentinelHubConfigured() = false');
  }
  return configured;
}

/**
 * Retorna o último erro detalhado (para exibição na UI)
 */
export function getLastError() {
  return lastError;
}

/**
 * Limpa o cache de imagens (para liberar memória)
 */
export function clearImageCache() {
  imageCache.forEach(url => URL.revokeObjectURL(url));
  imageCache.clear();
  console.log('🧹 [SentinelHub] Cache de imagens limpo');
}
