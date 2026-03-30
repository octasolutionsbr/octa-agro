/**
 * 🧠 OCTA INTELLIGENCE ENGINE v3.1 — Multi-Sensor Data Fusion (Incremental)
 * 
 * Melhorias v3.1:
 *   - Atualização Incremental: verifica última cena salva, preenche lacunas
 *   - Prioridade LIFO: começa em HOJE e retrocede no tempo
 *   - Sentinel-3 SLSTR: Land Surface Temperature implementado
 *   - Simplificação de GeoJSON: redução de vértices para evitar HTTP 400
 *   - Sentinel-1 SAR estável mesmo com nuvens
 * 
 * Pipeline por cena:
 *   1. Sentinel-2 L2A (Óptico)  → Imagens + NDVI/EVI/NDMI/Reflectância
 *   2. Sentinel-1 GRD (SAR)     → Retroespalhamento VV/VH (umidade do solo)
 *   3. Sentinel-3 SLSTR (Termal) → Temperatura de superfície terrestre (LST)
 *   4. NASA POWER (Agrometeoro)  → Precipitação, Temperatura, Umidade, Vento, Radiação
 * 
 * Execução: node scripts/sync-satellites.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const envStr = fs.readFileSync(envPath, 'utf8');
  envStr.split('\n').forEach(line => {
    const [key, ...vals] = line.split('=');
    if (key && vals.length) process.env[key.trim()] = vals.join('=').trim().replace(/['"]/g, '');
  });
}

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const SH_CLIENT_ID = process.env.VITE_SH_CLIENT_ID;
const SH_CLIENT_SECRET = process.env.VITE_SH_CLIENT_SECRET;

const supabaseHeaders = {
  'apikey': supabaseKey,
  'Authorization': `Bearer ${supabaseKey}`,
  'Content-Type': 'application/json',
  'Prefer': 'return=representation'
};

// ════════════════════════════════════════════
// ENDPOINTS
// ════════════════════════════════════════════
const TOKEN_URL = 'https://services.sentinel-hub.com/auth/realms/main/protocol/openid-connect/token';
const PROCESS_URL = 'https://services.sentinel-hub.com/api/v1/process';
const STATISTICS_URL = 'https://services.sentinel-hub.com/api/v1/statistics';
const NASA_POWER_URL = 'https://power.larc.nasa.gov/api/temporal/daily/point';

const MAX_SCENES = 100;
const SCENE_INTERVAL_DAYS = 6;
const LOOKBACK_DAYS = 25;    // Janela de busca por cena
const THROTTLE_MS = 3000;    // Pausa entre cenas (Rate Limit)

// ════════════════════════════════════════════
// EVALSCRIPTS — IMAGENS (Process API)
// ════════════════════════════════════════════
const EVALSCRIPTS_IMAGES = {
  'Cores': `//VERSION=3
function setup() { return { input: ["B04", "B03", "B02", "dataMask"], output: { bands: 4 } }; }
const maxR = 3.0; const midR = 0.13; const sat = 1.2; const gamma = 1.8;
function evaluatePixel(smp) {
  const rgbLin = satEnh(sAdj(smp.B04), sAdj(smp.B03), sAdj(smp.B02));
  return [sRGB(rgbLin[0]), sRGB(rgbLin[1]), sRGB(rgbLin[2]), smp.dataMask];
}
function sAdj(a) { return adjGamma(adj(a, midR, 1, maxR)); }
const gOff = 0.01; const gOffPow = Math.pow(gOff, gamma); const gOffRange = Math.pow(1 + gOff, gamma) - gOffPow;
function adjGamma(b) { return (Math.pow((b + gOff), gamma) - gOffPow) / gOffRange; }
function satEnh(r, g, b) { const avgS = (r + g + b) / 3.0 * (1 - sat); return [clip(avgS + r * sat), clip(avgS + g * sat), clip(avgS + b * sat)]; }
function clip(s) { return s < 0 ? 0 : s > 1 ? 1 : s; }
function adj(a, tx, ty, maxC) { var ar = clip(a / maxC, 0, 1); return ar * (ar * (tx / maxC + ty - 1) - ty) / (ar * (2 * tx / maxC - 1) - tx / maxC); }
const sRGB = (c) => c <= 0.0031308 ? (12.92 * c) : (1.055 * Math.pow(c, 0.41666666666) - 0.055);`,

  'Vigor': `//VERSION=3
function setup() { return { input: ["B04", "B08", "dataMask"], output: { bands: 4 } }; }
const ramp = [[-0.5, 0x0c0c0c],[-0.2, 0xbfbfbf],[0, 0xeaeaea],[0.1, 0xccc682],[0.2, 0x91bf51],[0.4, 0x4f892d],[0.6, 0x0f540a],[1, 0x004400]];
const visualizer = new ColorRampVisualizer(ramp);
function evaluatePixel(samples) { let ndvi = index(samples.B08, samples.B04); return visualizer.process(ndvi).concat(samples.dataMask); }`,

  'Hidrico': `//VERSION=3
function setup() { return { input: ["B08", "B11", "dataMask"], output: { bands: 4 } }; }
function evaluatePixel(samples) {
  let ndmi = (samples.B08 - samples.B11) / (samples.B08 + samples.B11);
  if (ndmi <= 0) return [1, 1, 1, samples.dataMask];
  if (ndmi <= 0.2) return [0, 0.8, 0.9, samples.dataMask];
  if (ndmi <= 0.4) return [0, 0.5, 0.9, samples.dataMask]; return [0, 0, 0.7, samples.dataMask];
}`
};

// ════════════════════════════════════════════
// EVALSCRIPT — SENTINEL-2 STATISTICS
// ════════════════════════════════════════════
const EVALSCRIPT_S2_STATS = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["B02", "B03", "B04", "B08", "B11", "B12", "SCL", "dataMask"] }],
    output: [
      { id: "ndvi", bands: 1, sampleType: "FLOAT32" },
      { id: "evi", bands: 1, sampleType: "FLOAT32" },
      { id: "ndmi", bands: 1, sampleType: "FLOAT32" },
      { id: "bands", bands: 6, sampleType: "FLOAT32" },
      { id: "dataMask", bands: 1 }
    ]
  };
}
function evaluatePixel(s) {
  let scl = s.SCL;
  let valid = s.dataMask && (scl != 3) && (scl != 8) && (scl != 9) && (scl != 10) ? 1 : 0;
  let ndvi = valid ? (s.B08 - s.B04) / (s.B08 + s.B04 + 0.0001) : NaN;
  let evi = valid ? 2.5 * (s.B08 - s.B04) / (s.B08 + 6 * s.B04 - 7.5 * s.B02 + 1 + 0.0001) : NaN;
  let ndmi = valid ? (s.B08 - s.B11) / (s.B08 + s.B11 + 0.0001) : NaN;
  return {
    ndvi: [isFinite(ndvi) ? ndvi : NaN],
    evi: [isFinite(evi) ? evi : NaN],
    ndmi: [isFinite(ndmi) ? ndmi : NaN],
    bands: [s.B02, s.B03, s.B04, s.B08, s.B11, s.B12],
    dataMask: [valid]
  };
}`;

// ════════════════════════════════════════════
// EVALSCRIPT — SENTINEL-1 SAR STATISTICS
// Radar ignora nuvens: dados sempre disponíveis
// ════════════════════════════════════════════
const EVALSCRIPT_S1_STATS = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["VV", "VH", "dataMask"], units: ["LINEAR_POWER", "LINEAR_POWER", "DN"] }],
    output: [
      { id: "vv", bands: 1, sampleType: "FLOAT32" },
      { id: "vh", bands: 1, sampleType: "FLOAT32" },
      { id: "cr", bands: 1, sampleType: "FLOAT32" },
      { id: "dataMask", bands: 1 }
    ]
  };
}
function evaluatePixel(s) {
  let vvDb = s.dataMask ? 10 * Math.log10(Math.max(s.VV, 0.0001)) : NaN;
  let vhDb = s.dataMask ? 10 * Math.log10(Math.max(s.VH, 0.0001)) : NaN;
  let cr = s.dataMask ? (s.VH / (s.VV + 0.0001)) : NaN;
  return {
    vv: [isFinite(vvDb) ? vvDb : NaN],
    vh: [isFinite(vhDb) ? vhDb : NaN],
    cr: [isFinite(cr) ? cr : NaN],
    dataMask: [s.dataMask]
  };
}`;

// ════════════════════════════════════════════
// EVALSCRIPT — SENTINEL-3 SLSTR (LST)
// Land Surface Temperature: Kelvin → Celsius
// ════════════════════════════════════════════
const EVALSCRIPT_S3_STATS = `//VERSION=3
function setup() {
  return {
    input: [{ bands: ["S8", "S9", "dataMask"], units: ["BRIGHTNESS_TEMPERATURE", "BRIGHTNESS_TEMPERATURE", "DN"] }],
    output: [
      { id: "lst", bands: 1, sampleType: "FLOAT32" },
      { id: "dataMask", bands: 1 }
    ]
  };
}
function evaluatePixel(s) {
  if (!s.dataMask) return { lst: [NaN], dataMask: [0] };
  let tempK = (s.S8 + s.S9) / 2.0;
  let tempC = tempK - 273.15;
  let valid = (tempC > -50 && tempC < 80) ? 1 : 0;
  return {
    lst: [valid ? tempC : NaN],
    dataMask: [valid]
  };
}`;

// ════════════════════════════════════════════
// AUTENTICAÇÃO OAUTH2
// ════════════════════════════════════════════
let cachedToken = null;
let tokenExpiry = 0;

async function getAccessToken() {
  if (cachedToken && Date.now() < tokenExpiry - 60000) return cachedToken;
  console.log('  🔐 Requisitando token OAuth2...');
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: SH_CLIENT_ID, client_secret: SH_CLIENT_SECRET }).toString()
  });
  if (!res.ok) throw new Error('Auth falhou: ' + await res.text());
  const data = await res.json();
  cachedToken = data.access_token;
  tokenExpiry = Date.now() + (data.expires_in * 1000);
  return cachedToken;
}

// ════════════════════════════════════════════
// GEOMETRIA: NORMALIZAÇÃO + SIMPLIFICAÇÃO
// ════════════════════════════════════════════

function normalizeGeoJSON(geojson) {
  if (!geojson) return null;
  let j = typeof geojson === 'string' ? JSON.parse(geojson) : geojson;
  if (j.type === 'FeatureCollection') j = j.features[0];
  if (j.type === 'Feature') j = j.geometry;
  if (j.type === 'Polygon') return j;
  if (j.type === 'MultiPolygon') return { type: 'Polygon', coordinates: j.coordinates[0] };
  return null;
}

/**
 * Simplifica o GeoJSON reduzindo o número de vértices.
 * O Sentinel Hub rejeita geometrias muito complexas (HTTP 400).
 * Usa o algoritmo de Ramer-Douglas-Peucker simplificado.
 */
function simplifyGeometry(geometry, maxVertices = 50) {
  if (!geometry || !geometry.coordinates || !geometry.coordinates[0]) return geometry;
  const ring = geometry.coordinates[0];

  if (ring.length <= maxVertices) return geometry;

  console.log(`    🔧 Simplificando GeoJSON: ${ring.length} → ~${maxVertices} vértices`);

  // Distância perpendicular de um ponto C à linha AB
  function perpDist(A, B, C) {
    const dx = B[0] - A[0], dy = B[1] - A[1];
    const norm = Math.sqrt(dx * dx + dy * dy);
    if (norm === 0) return Math.sqrt((C[0] - A[0]) ** 2 + (C[1] - A[1]) ** 2);
    return Math.abs(dy * C[0] - dx * C[1] + B[0] * A[1] - B[1] * A[0]) / norm;
  }

  // Ramer-Douglas-Peucker
  function rdp(points, epsilon) {
    if (points.length <= 2) return points;
    let maxDist = 0, maxIdx = 0;
    const first = points[0], last = points[points.length - 1];
    for (let i = 1; i < points.length - 1; i++) {
      const d = perpDist(first, last, points[i]);
      if (d > maxDist) { maxDist = d; maxIdx = i; }
    }
    if (maxDist > epsilon) {
      const left = rdp(points.slice(0, maxIdx + 1), epsilon);
      const right = rdp(points.slice(maxIdx), epsilon);
      return left.slice(0, -1).concat(right);
    }
    return [first, last];
  }

  // Busca binária do epsilon ideal para atingir ~maxVertices
  let lo = 0, hi = 1.0;
  let result = ring;
  for (let iter = 0; iter < 20; iter++) {
    const mid = (lo + hi) / 2;
    const simplified = rdp(ring.slice(0, -1), mid); // remove o vértice repetido (fechamento)
    if (simplified.length > maxVertices) {
      lo = mid;
    } else {
      hi = mid;
      result = simplified;
    }
  }

  // Garantir que o polígono está fechado
  if (result[0][0] !== result[result.length - 1][0] || result[0][1] !== result[result.length - 1][1]) {
    result.push([...result[0]]);
  }

  // Se simplificou demais (< 4 pontos), retorna original
  if (result.length < 4) return geometry;

  console.log(`    ✅ GeoJSON simplificado: ${ring.length} → ${result.length} vértices`);
  return { type: 'Polygon', coordinates: [result] };
}

function createBBoxFallback(lat, lng) {
  const d = 0.01;
  return { type: 'Polygon', coordinates: [[[lng-d, lat-d], [lng+d, lat-d], [lng+d, lat+d], [lng-d, lat+d], [lng-d, lat-d]]] };
}

function getCentroid(geometry) {
  const coords = geometry.coordinates[0];
  let latS = 0, lngS = 0;
  for (const [lng, lat] of coords) { latS += lat; lngS += lng; }
  return { lat: latS / coords.length, lng: lngS / coords.length };
}

// ════════════════════════════════════════════
// WORKER 1: SENTINEL-2 — IMAGENS
// ════════════════════════════════════════════
async function fetchImageLayer(token, geometry, layer, dateFrom, dateTo) {
  const req = {
    input: {
      bounds: { geometry, properties: { crs: 'http://www.opengis.net/def/crs/EPSG/0/4326' } },
      data: [{ type: 'sentinel-2-l2a', dataFilter: { timeRange: { from: `${dateFrom}T00:00:00Z`, to: `${dateTo}T23:59:59Z` }, maxCloudCoverage: 40, mosaickingOrder: 'leastCC' } }]
    },
    output: { width: 512, height: 512, responses: [{ identifier: 'default', format: { type: 'image/png' } }] },
    evalscript: EVALSCRIPTS_IMAGES[layer]
  };
  const res = await fetch(PROCESS_URL, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'Accept': 'image/png' },
    body: JSON.stringify(req)
  });
  if (!res.ok) throw new Error(`S2 Image HTTP ${res.status}`);
  if (!res.headers.get('content-type')?.includes('image')) throw new Error('S2: resposta não é imagem');
  const ab = await res.arrayBuffer();
  if (ab.byteLength < 4000) throw new Error('S2: imagem fantasma (< 4KB)');
  return `data:image/png;base64,${Buffer.from(ab).toString('base64')}`;
}

// ════════════════════════════════════════════
// WORKER 2: SENTINEL-2 — ESTATÍSTICAS
// ════════════════════════════════════════════
async function fetchS2Stats(token, geometry, dateFrom, dateTo) {
  const req = {
    input: {
      bounds: { geometry, properties: { crs: 'http://www.opengis.net/def/crs/EPSG/0/4326' } },
      data: [{ type: 'sentinel-2-l2a', dataFilter: { timeRange: { from: `${dateFrom}T00:00:00Z`, to: `${dateTo}T23:59:59Z` }, maxCloudCoverage: 60, mosaickingOrder: 'leastCC' } }]
    },
    aggregation: {
      timeRange: { from: `${dateFrom}T00:00:00Z`, to: `${dateTo}T23:59:59Z` },
      aggregationInterval: { of: 'P1D' }, resx: 20, resy: 20,
      evalscript: EVALSCRIPT_S2_STATS
    }
  };
  const res = await fetch(STATISTICS_URL, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(req)
  });
  if (!res.ok) throw new Error(`S2 Stats HTTP ${res.status}`);
  const json = await res.json();
  const intervals = json.data || [];
  for (let i = intervals.length - 1; i >= 0; i--) {
    const out = intervals[i]?.outputs;
    if (!out) continue;
    const ndvi = out.ndvi?.bands?.B0?.stats;
    if (!ndvi || ndvi.sampleCount === 0) continue;
    const evi = out.evi?.bands?.B0?.stats;
    const ndmi = out.ndmi?.bands?.B0?.stats;
    const bands = out.bands?.bands;
    return {
      s2_ndvi_mean: ndvi.mean, s2_ndvi_min: ndvi.min, s2_ndvi_max: ndvi.max, s2_ndvi_stdev: ndvi.stDev,
      s2_evi_mean: evi?.mean ?? null,
      s2_ndmi_mean: ndmi?.mean, s2_ndmi_min: ndmi?.min, s2_ndmi_max: ndmi?.max, s2_ndmi_stdev: ndmi?.stDev,
      s2_b02_mean: bands?.B0?.stats?.mean, s2_b03_mean: bands?.B1?.stats?.mean,
      s2_b04_mean: bands?.B2?.stats?.mean, s2_b08_mean: bands?.B3?.stats?.mean,
      s2_b11_mean: bands?.B4?.stats?.mean, s2_b12_mean: bands?.B5?.stats?.mean,
      s2_valid_pixels: ndvi.sampleCount,
      s2_cloud_pct: ndvi.noDataCount > 0 ? Math.round((ndvi.noDataCount / (ndvi.sampleCount + ndvi.noDataCount)) * 10000) / 100 : 0
    };
  }
  return null;
}

// ════════════════════════════════════════════
// WORKER 3: SENTINEL-1 SAR — RADAR
// Radar ignora nuvens: retorna dados mesmo em tempestades
// maxCloudCoverage não se aplica ao S1
// ════════════════════════════════════════════
async function fetchS1Stats(token, geometry, dateFrom, dateTo) {
  const req = {
    input: {
      bounds: { geometry, properties: { crs: 'http://www.opengis.net/def/crs/EPSG/0/4326' } },
      data: [{ type: 'sentinel-1-grd', dataFilter: { timeRange: { from: `${dateFrom}T00:00:00Z`, to: `${dateTo}T23:59:59Z` }, acquisitionMode: 'IW', polarization: 'DV' } }]
    },
    aggregation: {
      timeRange: { from: `${dateFrom}T00:00:00Z`, to: `${dateTo}T23:59:59Z` },
      aggregationInterval: { of: 'P1D' }, resx: 20, resy: 20,
      evalscript: EVALSCRIPT_S1_STATS
    }
  };
  const res = await fetch(STATISTICS_URL, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(req)
  });
  if (!res.ok) throw new Error(`S1 Stats HTTP ${res.status}`);
  const json = await res.json();
  const intervals = json.data || [];
  for (let i = intervals.length - 1; i >= 0; i--) {
    const out = intervals[i]?.outputs;
    if (!out) continue;
    const vv = out.vv?.bands?.B0?.stats;
    if (!vv || vv.sampleCount === 0) continue;
    const vh = out.vh?.bands?.B0?.stats;
    const cr = out.cr?.bands?.B0?.stats;
    return {
      s1_vv_mean: vv.mean, s1_vv_stdev: vv.stDev,
      s1_vh_mean: vh?.mean, s1_vh_stdev: vh?.stDev,
      s1_cr_mean: cr?.mean
    };
  }
  return null;
}

// ════════════════════════════════════════════
// WORKER 4: SENTINEL-3 SLSTR — TEMPERATURA (LST)
// Land Surface Temperature: Kelvin → Celsius
// ════════════════════════════════════════════
async function fetchS3Stats(token, geometry, dateFrom, dateTo) {
  const req = {
    input: {
      bounds: { geometry, properties: { crs: 'http://www.opengis.net/def/crs/EPSG/0/4326' } },
      data: [{ type: 'sentinel-3-slstr', dataFilter: { timeRange: { from: `${dateFrom}T00:00:00Z`, to: `${dateTo}T23:59:59Z` }, mosaickingOrder: 'leastRecent' } }]
    },
    aggregation: {
      timeRange: { from: `${dateFrom}T00:00:00Z`, to: `${dateTo}T23:59:59Z` },
      aggregationInterval: { of: 'P1D' }, resx: 500, resy: 500,
      evalscript: EVALSCRIPT_S3_STATS
    }
  };
  const res = await fetch(STATISTICS_URL, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(req)
  });
  if (!res.ok) throw new Error(`S3 Stats HTTP ${res.status}`);
  const json = await res.json();
  const intervals = json.data || [];
  for (let i = intervals.length - 1; i >= 0; i--) {
    const out = intervals[i]?.outputs;
    if (!out) continue;
    const lst = out.lst?.bands?.B0?.stats;
    if (!lst || lst.sampleCount === 0) continue;
    return {
      s3_lst_mean: lst.mean,
      s3_lst_min: lst.min,
      s3_lst_max: lst.max
    };
  }
  return null;
}

// ════════════════════════════════════════════
// WORKER 5: NASA POWER — AGROMETEOROLOGIA
// API pública, sem autenticação
// ════════════════════════════════════════════
async function fetchNASAPower(lat, lng, dateStr) {
  const d = dateStr.replace(/-/g, '');
  const url = `${NASA_POWER_URL}?parameters=T2M,T2M_MAX,T2M_MIN,PRECTOTCORR,RH2M,WS2M,ALLSKY_SFC_SW_DWN&community=AG&longitude=${lng}&latitude=${lat}&start=${d}&end=${d}&format=JSON`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`NASA HTTP ${res.status}`);
  const json = await res.json();
  const params = json.properties?.parameter;
  if (!params) return null;
  const val = (obj) => { const v = Object.values(obj || {})[0]; return (v === -999 || v === -999.0) ? null : v; };
  return {
    nasa_temp_mean: val(params.T2M),
    nasa_temp_max: val(params.T2M_MAX),
    nasa_temp_min: val(params.T2M_MIN),
    nasa_precip: val(params.PRECTOTCORR),
    nasa_humidity: val(params.RH2M),
    nasa_wind_speed: val(params.WS2M),
    nasa_solar_rad: val(params.ALLSKY_SFC_SW_DWN)
  };
}

// ════════════════════════════════════════════
// LÓGICA INCREMENTAL: DESCOBRE O QUE FALTA
// ════════════════════════════════════════════
async function getExistingDates(farmId, table) {
  const res = await fetch(
    `${supabaseUrl}/rest/v1/${table}?select=acquired_at&farm_id=eq.${farmId}`,
    { headers: supabaseHeaders }
  );
  const arr = await res.json();
  return new Set((arr || []).map(r => r.acquired_at));
}

function generateTimelineDates() {
  const now = new Date();
  const dates = [];
  // LIFO: começa em HOJE e retrocede
  for (let i = 0; i < MAX_SCENES; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i * SCENE_INTERVAL_DAYS);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates; // [hoje, hoje-6, hoje-12, ..., hoje-594]
}

// ════════════════════════════════════════════
// ORQUESTRADOR POR FAZENDA
// ════════════════════════════════════════════
async function syncFarm(farm) {
  console.log(`\n${'═'.repeat(55)}`);
  console.log(`🚜 FAZENDA: ${farm.name || farm.id}`);
  console.log(`${'═'.repeat(55)}`);

  let geometry = normalizeGeoJSON(farm.geojson);
  if (!geometry) geometry = createBBoxFallback(parseFloat(farm.lat), parseFloat(farm.lng));
  if (!geometry) return console.log('  ❌ Sem geometria válida');

  // Simplifica polígonos complexos para evitar HTTP 400
  const simpleGeometry = simplifyGeometry(geometry, 50);
  const centroid = getCentroid(simpleGeometry);
  const token = await getAccessToken();

  // Descobre o que já está salvo no banco
  const existingImages = await getExistingDates(farm.id, 'satellite_imagery_cache');
  const existingIntel = await getExistingDates(farm.id, 'farm_intelligence_core');

  console.log(`  📊 Cache atual: ${existingImages.size} imagens, ${existingIntel.size} pacotes intel`);

  // Gera timeline LIFO (hoje → passado)
  const allDates = generateTimelineDates();

  // Filtra apenas datas que faltam em PELO MENOS uma tabela
  const pendingDates = allDates.filter(d => !existingImages.has(d) || !existingIntel.has(d));

  if (pendingDates.length === 0) {
    console.log('  ✅ Fazenda 100% sincronizada! Nada a fazer.');
    return;
  }

  console.log(`  🔄 ${pendingDates.length} cenas pendentes (de ${allDates.length} possíveis)`);

  let imgCount = 0, dataCount = 0, skipped = 0;

  for (const dateTo of pendingDates) {
    const dFrom = new Date(dateTo);
    dFrom.setDate(dFrom.getDate() - LOOKBACK_DAYS);
    const dateFrom = dFrom.toISOString().split('T')[0];

    const needImg = !existingImages.has(dateTo);
    const needIntel = !existingIntel.has(dateTo);

    try {
      console.log(`\n  📡 ${dateTo} [Img:${needImg ? '❌' : '✅'} Intel:${needIntel ? '❌' : '✅'}]`);

      // ── IMAGENS SENTINEL-2 ──
      if (needImg) {
        const [cores, vigor, hidrico] = await Promise.all([
          fetchImageLayer(token, simpleGeometry, 'Cores', dateFrom, dateTo).catch(() => null),
          fetchImageLayer(token, simpleGeometry, 'Vigor', dateFrom, dateTo).catch(() => null),
          fetchImageLayer(token, simpleGeometry, 'Hidrico', dateFrom, dateTo).catch(() => null)
        ]);

        if (cores || vigor || hidrico) {
          const p = { farm_id: farm.id, acquired_at: dateTo, layer_type: 'ALL' };
          if (cores) p.image_cores_b64 = cores;
          if (vigor) p.image_vigor_b64 = vigor;
          if (hidrico) p.image_hidrico_b64 = hidrico;

          const r = await fetch(`${supabaseUrl}/rest/v1/satellite_imagery_cache?on_conflict=farm_id,acquired_at`, {
            method: 'POST', headers: { ...supabaseHeaders, 'Prefer': 'resolution=merge-duplicates' },
            body: JSON.stringify(p)
          });
          if (r.ok) { console.log(`    🖼️ Imagens salvas`); imgCount++; }
          else console.log(`    ❌ DB img: ${(await r.text()).substring(0, 100)}`);
        } else {
          console.log(`    ⛅ Sem cobertura óptica`);
        }
      }

      // ── PACOTE DE INTELIGÊNCIA MULTI-SENSOR ──
      if (needIntel) {
        const packet = { farm_id: farm.id, acquired_at: dateTo, sync_source: 'cron-script', sync_version: 'v3.1' };
        let hasSomeData = false;

        // [S2] Sentinel-2 Óptico — Estatísticas
        try {
          const s2 = await fetchS2Stats(token, simpleGeometry, dateFrom, dateTo);
          if (s2) {
            Object.assign(packet, s2); hasSomeData = true;
            console.log(`    📊 S2: NDVI=${s2.s2_ndvi_mean?.toFixed(3)} EVI=${s2.s2_evi_mean?.toFixed(3)} NDMI=${s2.s2_ndmi_mean?.toFixed(3)}`);
          } else console.log(`    ⚠️ S2 Stats: sem dados`);
        } catch (e) { console.log(`    ⚠️ S2: ${e.message}`); }

        // [S1] Sentinel-1 SAR — Radar (imune a nuvens)
        try {
          const s1 = await fetchS1Stats(token, simpleGeometry, dateFrom, dateTo);
          if (s1) {
            Object.assign(packet, s1); hasSomeData = true;
            console.log(`    📡 S1: VV=${s1.s1_vv_mean?.toFixed(2)}dB VH=${s1.s1_vh_mean?.toFixed(2)}dB CR=${s1.s1_cr_mean?.toFixed(3)}`);
          } else console.log(`    ⚠️ S1 SAR: sem dados`);
        } catch (e) { console.log(`    ⚠️ S1: ${e.message}`); }

        // [S3] Sentinel-3 SLSTR — Temperatura de Superfície
        try {
          const s3 = await fetchS3Stats(token, simpleGeometry, dateFrom, dateTo);
          if (s3) {
            Object.assign(packet, s3); hasSomeData = true;
            console.log(`    🌡️ S3: LST=${s3.s3_lst_mean?.toFixed(1)}°C (min:${s3.s3_lst_min?.toFixed(1)} max:${s3.s3_lst_max?.toFixed(1)})`);
          } else console.log(`    ⚠️ S3 SLSTR: sem dados`);
        } catch (e) { console.log(`    ⚠️ S3: ${e.message}`); }

        // [NASA] NASA POWER — Agrometeorologia
        try {
          const nasa = await fetchNASAPower(centroid.lat, centroid.lng, dateTo);
          if (nasa && nasa.nasa_temp_mean !== null) {
            Object.assign(packet, nasa); hasSomeData = true;
            console.log(`    🌤️ NASA: ${nasa.nasa_temp_mean?.toFixed(1)}°C 🌧️${nasa.nasa_precip?.toFixed(1)}mm 💧${nasa.nasa_humidity?.toFixed(0)}%`);
          } else console.log(`    ⚠️ NASA: dados indisponíveis`);
        } catch (e) { console.log(`    ⚠️ NASA: ${e.message}`); }

        // Salvar payload bruto como backup JSONB
        packet.raw_payload = JSON.parse(JSON.stringify(packet));

        if (hasSomeData) {
          const r = await fetch(`${supabaseUrl}/rest/v1/farm_intelligence_core?on_conflict=farm_id,acquired_at`, {
            method: 'POST', headers: { ...supabaseHeaders, 'Prefer': 'resolution=merge-duplicates' },
            body: JSON.stringify(packet)
          });
          if (r.ok) { console.log(`    ✅ Pacote Intel salvo`); dataCount++; }
          else console.log(`    ❌ DB intel: ${(await r.text()).substring(0, 100)}`);
        } else {
          skipped++;
        }
      }

      await new Promise(r => setTimeout(r, THROTTLE_MS));
    } catch (err) {
      console.log(`  ⚠️ ${dateTo}: ${err.message}`);
    }
  }

  console.log(`\n  📈 Resumo: +${imgCount} imagens, +${dataCount} intel, ${skipped} sem dados`);
}

// ════════════════════════════════════════════
// UTILITÁRIO: EMPACOTADOR PARA GEMINI AI
// ════════════════════════════════════════════
async function buildAIPromptPayload(farmId) {
  const res = await fetch(
    `${supabaseUrl}/rest/v1/farm_intelligence_core?farm_id=eq.${farmId}&order=acquired_at.asc&limit=100`,
    { headers: supabaseHeaders }
  );
  const records = await res.json();
  if (!records || records.length === 0) return null;

  const farmRes = await fetch(
    `${supabaseUrl}/rest/v1/farms?id=eq.${farmId}&select=name,city,state,total_area_ha`,
    { headers: supabaseHeaders }
  );
  const farm = (await farmRes.json())[0];

  const timeSeries = records.map(r => ({
    date: r.acquired_at,
    ndvi: r.s2_ndvi_mean, evi: r.s2_evi_mean, ndmi: r.s2_ndmi_mean, cloud: r.s2_cloud_pct,
    sar_vv: r.s1_vv_mean, sar_vh: r.s1_vh_mean, sar_cr: r.s1_cr_mean,
    lst: r.s3_lst_mean,
    temp: r.nasa_temp_mean, rain: r.nasa_precip, humidity: r.nasa_humidity,
    wind: r.nasa_wind_speed, solar: r.nasa_solar_rad
  }));

  return {
    role: 'system',
    content: `Você é o Octa Intelligence, um agrônomo digital de precisão. Analise a série temporal multi-sensor de ${records.length} cenas da fazenda "${farm?.name}" (${farm?.city}/${farm?.state}, ${farm?.total_area_ha} ha).

DADOS MULTI-SENSOR (JSON):
${JSON.stringify(timeSeries, null, 2)}

LEGENDAS:
- ndvi: Índice de Vegetação (-1 a 1, >0.6 = saudável)
- evi: Enhanced Vegetation Index (corrige saturação)
- ndmi: Índice de Umidade (-1 a 1, <0.1 = estresse hídrico)
- sar_vv/vh: Retroespalhamento SAR em dB (umidade do solo, estrutura da biomassa; valores típicos VV:-15 a -5, VH:-25 a -10)
- sar_cr: Cross-Ratio VH/VV (>0.25 = vegetação densa)
- lst: Temperatura de superfície terrestre em °C (Sentinel-3 SLSTR)
- temp/rain/humidity/wind/solar: Dados meteorológicos NASA POWER (°C, mm/dia, %, m/s, MJ/m²/dia)

Forneça: 1) Diagnóstico geral. 2) Tendências identificadas. 3) Alertas críticos. 4) Recomendações agronômicas.`
  };
}

// ════════════════════════════════════════════
// MAIN
// ════════════════════════════════════════════
async function start() {
  console.log('╔════════════════════════════════════════════════════════╗');
  console.log('║  🧠 OCTA INTELLIGENCE ENGINE v3.1 (Incremental)       ║');
  console.log('║  Multi-Sensor Fusion: S2 + S1 SAR + S3 LST + NASA    ║');
  console.log('║  Prioridade LIFO: Presente → Passado                  ║');
  console.log('╚════════════════════════════════════════════════════════╝');

  const farmsRes = await fetch(`${supabaseUrl}/rest/v1/farms?select=*`, { headers: supabaseHeaders });
  if (!farmsRes.ok) {
    console.error('❌ Falha ao buscar fazendas:', await farmsRes.text());
    process.exit(1);
  }

  const farms = await farmsRes.json();
  console.log(`📋 ${farms.length} fazenda(s) encontrada(s).`);

  for (const farm of farms) {
    await syncFarm(farm);
  }

  // Gerar exemplo de payload para IA
  if (farms.length > 0) {
    console.log('\n\n🧠 Gerando AI Prompt de demonstração...');
    const aiPayload = await buildAIPromptPayload(farms[0].id);
    if (aiPayload) {
      console.log(`✅ Prompt: ${aiPayload.content.length} chars, pronto para Gemini API`);
    }
  }

  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║  🎉 SYNC FINALIZADO                                    ║');
  console.log('╚════════════════════════════════════════════════════════╝');
  process.exit(0);
}

start();
