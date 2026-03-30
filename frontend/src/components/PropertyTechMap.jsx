import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  Layers, Calendar, Info, ShieldCheck, Clock,
  ChevronRight, Loader2, Activity, Droplets, Leaf, 
  ThermometerSun, Wind, Sun, CloudRain, AlertTriangle,
  Satellite, RefreshCcw, Eye, ZoomIn, ZoomOut, XCircle
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { fetchSentinelImage, isSentinelHubConfigured, clearImageCache, getLastError } from '../lib/sentinelHubApi';

// Miniaturas das Camadas
import thumbNatural from '../assets/layers/natural.png';
import thumbVigor from '../assets/layers/vigor.png';
import thumbHidrico from '../assets/layers/hidrico.png';

/**
 * 🛰️ PropertyTechMap — Visualizador de Imagem de Satélite Real (Sentinel-2)
 * 
 * ⚠️ MODO FORÇADO: Sem fallback ESRI. Renderiza APENAS imagens reais do Sentinel-2.
 * Se houver erro, exibe painel de diagnóstico detalhado no lugar do mapa.
 * 
 * Cada aba (Cores / Vigor / Hídrico) dispara uma requisição com seu evalscript específico.
 * Data padrão: 28/12/2025
 */

/**
 * Calcula o bounding box dinâmico para garantir preservação do Aspect Ratio (sem esticar).
 * Adiciona 10% de padding e compensa a distorção da latitude.
 */
function getBoundingBoxAndRatio(geojson, fallbackLat, fallbackLng) {
  if (!geojson || !geojson.coordinates || !geojson.coordinates[0]) {
    const delta = 0.005;
    return {
      minLng: fallbackLng - delta,
      minLat: fallbackLat - delta,
      maxLng: fallbackLng + delta,
      maxLat: fallbackLat + delta,
      ratio: 1, // fallback quadrado
      isFallback: true
    };
  }

  const coords = geojson.coordinates[0];
  let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
  for (const [lng, lat] of coords) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  const latDiff = maxLat - minLat;
  const lngDiff = maxLng - minLng;

  // Adiciona padding de 10% na dimensão solicitada para margem de segurança
  const padLng = lngDiff * 0.1;
  const padLat = latDiff * 0.1;

  const finalMinLat = minLat - padLat;
  const finalMaxLat = maxLat + padLat;
  const finalMinLng = minLng - padLng;
  const finalMaxLng = maxLng + padLng;

  // O Sentinel Hub (EPSG:4326) retorna a imagem preenchendo o BBox.
  // O Aspect Ratio na tela deve ser o ratio geográfico puro (Width / Height).
  const ratio = (finalMaxLng - finalMinLng) / (finalMaxLat - finalMinLat);

  return {
    minLng: finalMinLng,
    minLat: finalMinLat,
    maxLng: finalMaxLng,
    maxLat: finalMaxLat,
    ratio: ratio,
    isFallback: false
  };
}

function getPolygonSvgPoints(geojson, bbox) {
  if (!geojson || !bbox || bbox.isFallback) return '';
  const coords = geojson.coordinates[0];
  const bboxWidth = bbox.maxLng - bbox.minLng;
  const bboxHeight = bbox.maxLat - bbox.minLat;
  const ratio = bbox.ratio || 1;
  
  return coords.map(([lng, lat]) => {
    // Escala para X indo de 0 a (100 * ratio)
    // O ratio aqui garante que o SVG acompanhe a proporção da imagem carregada
    const x = ((lng - bbox.minLng) / bboxWidth) * (100 * ratio);
    const y = ((bbox.maxLat - lat) / bboxHeight) * 100;
    return `${x},${y}`;
  }).join(' ');
}

export default function PropertyTechMap({ farm, onClose }) {
  const [activeLayer, setActiveLayer] = useState('Cores');
  const [timelineIndex, setTimelineIndex] = useState(-1);
  const [imagery, setImagery] = useState([]);
  const [aiReport, setAiReport] = useState(null);
  const [loading, setLoading] = useState(true);

  // Engine: Buffer de Video Editor (Pre-fetch em memória para Instant Scrubbing)
  const imageBuffer = useRef({});
  const focusedIndex = useRef(timelineIndex); // Novo: evita race conditions no slider

  // Estado das imagens reais exibidas ATUALMENTE na tela
  const [sentinelImages, setSentinelImages] = useState({
    Cores: null,
    Vigor: null,
    Hidrico: null
  });
  const [imageLoading, setImageLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null); // Erro detalhado para exibição

  const farmLat = parseFloat(farm.lat) || -12.5;
  const farmLng = parseFloat(farm.lng) || -55.8;

  // Metadados para fallback quando GeoJSON não existe
  const farmMeta = useMemo(() => ({
    lat: farmLat,
    lng: farmLng,
    area: parseFloat(farm.area) || 1000
  }), [farmLat, farmLng, farm.area]);

  // Bounding box dinâmico que preserva Aspect Ratio da área
  const bbox = useMemo(() => getBoundingBoxAndRatio(farm.geojson, farmLat, farmLng), [farm.geojson, farmLat, farmLng]);

  // Calcula a resolução ótima combinando o max width e o ratio da fazenda
  const getImageDimensions = useCallback((computedBbox) => {
    const maxDim = 512; // Resolução fixa e segura para a API
    if (!computedBbox || !computedBbox.ratio) return { width: maxDim, height: maxDim };
    
    const ratio = computedBbox.ratio;
    if (ratio >= 1) {
      // Largura maior
      return { 
        width: maxDim, 
        height: Math.round(maxDim / ratio) 
      };
    } else {
      // Altura maior
      return { 
        width: Math.round(maxDim * ratio), 
        height: maxDim 
      };
    }
  }, []);

  // ====================================
  // BUSCA DADOS DO BANCO
  // ====================================
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // 1. O cache atual contém dados reais?
        const { data: cachedDB } = await supabase
          .from('satellite_imagery_cache')
          .select('id, acquired_at')
          .eq('farm_id', farm.id)
          .order('acquired_at', { ascending: true }); // Apenas para debug/console

        if (cachedDB) {
           console.log(`🗄️ [Engine] Cache possui ${cachedDB.length} mosaicos pré-processados nesta fazenda.`);
        }

        // SEMPRE gera a timeline completa de 100 cenas terminadas HOJE, recuando 6 dias cada.
        // Isso garante que a data atual e as 100 vagas existam inegociavelmente no slider!
        const now = new Date();
        const scenes = Array.from({ length: 100 }, (_, i) => {
          const d = new Date(now);
          d.setDate(d.getDate() - (99 - i) * 6); // 600 dias de histórico
          return {
            id: `timeline-${i}`,
            acquired_at: `${d.toISOString().split('T')[0]}T10:30:00Z`
          };
        });

        setImagery(scenes);
        setTimelineIndex(scenes.length - 1); // Foca inegociavelmente em HOJE (Mais recente)
        focusedIndex.current = scenes.length - 1;

        // Busca relatório AI
        const { data: reports } = await supabase
          .from('ai_reports')
          .select('*')
          .eq('farm_id', farm.id)
          .order('created_at', { ascending: false })
          .limit(1);

        if (reports && reports.length > 0) setAiReport(reports[0]);
      } catch (err) {
        console.error('Erro ao buscar dados da fazenda:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [farm.id]);

  // ====================================
  // ENGINE: SMART PRE-LOADING & BUFFERING
  // ====================================
  
  // Atualiza apenas o índice na UI (Zero Latency Scrubbing)
  const handleTimelineChange = useCallback((index) => {
    setTimelineIndex(index);
    focusedIndex.current = index;
  }, []);

  // Efeito 1: Separamos a Inteligência de Ingestão Externa (Zero Latency + Database DB Sync)
  // Agora não usa índice bruto, e sim Date.
  const loadSceneIntoBuffer = useCallback(async (targetDateStr, isPrimary) => {
    if (!targetDateStr || imageBuffer.current[targetDateStr]) return; // Evita duplo
    
    imageBuffer.current[targetDateStr] = 'loading'; // Lock
    
    if (isPrimary) {
      setImageLoading(true);
      setFetchError(null);
    }

    const dateTo = targetDateStr;
    const dateFromDt = new Date(targetDateStr);
    dateFromDt.setDate(dateFromDt.getDate() - 25); // Recuo de 25 dias para garantir a captura sem nuvem
    const dateFrom = dateFromDt.toISOString().split('T')[0];

    const size = getImageDimensions(bbox);

    try {
      // 1. Database-First: Consulta Rápida Caching em Nuvem (Supabase B64)
      const { data: cachedDB } = await supabase
        .from('satellite_imagery_cache')
        .select('image_cores_b64, image_vigor_b64, image_hidrico_b64')
        .eq('farm_id', farm.id)
        .eq('acquired_at', dateTo)
        .single();

      let loadedLayers = { Cores: null, Vigor: null, Hidrico: null };

      if (cachedDB && cachedDB.image_cores_b64) {
        // ANTIGO PROBLEMA: Se no passado salvou-se um "Fantasma" (Nuvem 100% ou falha sem erro da API), 
        // a string em base64 da imagem transparente é muito leve (uns 5KB = ~6500 chars).
        // Apenas consideraremos cache real a partir de ~8000 caracteres de base64.
        if (cachedDB.image_cores_b64.length < 8000) {
           console.warn(`🗑️ [Engine] Cache Fantasma (Sujo) limpo! (Data: ${dateTo}) chars: ${cachedDB.image_cores_b64.length}`);
           // DELETA SILENCIOSAMENTE no Supabase:
           supabase.from('satellite_imagery_cache')
               .delete()
               .eq('farm_id', farm.id)
               .eq('acquired_at', dateTo)
               .then();

           // Lanço exceção para o bloco try/catch fazer o "Purge" da Timeline e remover a linha
           throw new Error('Imagem contida no cache era uma anomalia fantasma e acabou de ser ejetada da database.');
        }

        if (isPrimary) console.log(`🗄️ [Engine] Cache Hit Fast no Banco (Data: ${dateTo})`);
        loadedLayers = {
          Cores: cachedDB.image_cores_b64,
          Vigor: cachedDB.image_vigor_b64,
          Hidrico: cachedDB.image_hidrico_b64
        };
      } else {
        if (isPrimary) console.log(`🌐 [Engine] Requisição Lenta Sentinel Hub (Data: ${dateTo})`);
        
        // 2. Fetch via Sentinel Hub
        const res = await Promise.allSettled([
          fetchSentinelImage(farm.geojson, 'Cores', dateFrom, dateTo, size.width, size.height, farmMeta, bbox),
          fetchSentinelImage(farm.geojson, 'Vigor', dateFrom, dateTo, size.width, size.height, farmMeta, bbox),
          fetchSentinelImage(farm.geojson, 'Hidrico', dateFrom, dateTo, size.width, size.height, farmMeta, bbox)
        ]);

        loadedLayers = {
          Cores: res[0].status === 'fulfilled' ? res[0].value : null,
          Vigor: res[1].status === 'fulfilled' ? res[1].value : null,
          Hidrico: res[2].status === 'fulfilled' ? res[2].value : null
        };

        // PREVENÇÃO DE BUG (Imagens Sumindo):
        // Se todas as conexões falharem (ex: Rate Limit HTTP 429), não podemos 
        // armazenar o objeto vazio na memória. Devemos invalidar para que haja retry depois!
        if (!loadedLayers.Cores && !loadedLayers.Vigor && !loadedLayers.Hidrico) {
           throw new Error('Sem imagens válidas recuperadas (Rate Limit ou Falha de Rede).');
        }

        // 3. Serializa p/ B64 e Arquiva em Background
        const urlToBase64 = async (url) => {
           if (!url) return null;
           try {
             const response = await fetch(url);
             const blob = await response.blob();
             return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.readAsDataURL(blob);
             });
           } catch (err) { return null; }
        };

        const [coresB64, vigorB64, hidricoB64] = await Promise.all([
           urlToBase64(loadedLayers.Cores),
           urlToBase64(loadedLayers.Vigor),
           urlToBase64(loadedLayers.Hidrico)
        ]);

        // Arquivamento (Silent Sync)
        if (coresB64) {
           console.log(`💾 [Engine] Arquivando B64 p/ Próxima Sessão (Data: ${dateTo})`);
           supabase.from('satellite_imagery_cache').upsert({
             farm_id: farm.id,
             acquired_at: dateTo,
             layer_type: 'ALL',
             image_cores_b64: coresB64,
             image_vigor_b64: vigorB64,
             image_hidrico_b64: hidricoB64
           }, { onConflict: 'farm_id, acquired_at' })
           .then(({error}) => { if (error && isPrimary) console.warn('Erro ao upar pro BD', error); });
        }
      }

      imageBuffer.current[targetDateStr] = loadedLayers;

      // Se for UI forçando, renderiza (checando se o foco AINDA tá na mesma data, pra evitar atropelo temporal)
      if (isPrimary && imagery[focusedIndex.current] && imagery[focusedIndex.current].acquired_at.startsWith(targetDateStr)) {
        setSentinelImages(loadedLayers);
        setImageLoading(false);
        if (!loadedLayers.Cores && !loadedLayers.Vigor && !loadedLayers.Hidrico) {
           setFetchError({ type: 'ALL_FAILED', message: 'Camadas falharam (Sem dados)' });
        }
      }

    } catch (e) {
      // Falha ou Imagem Transparente: libera o lock
      // (Não removemos mais do array, o usuário quer manter o comprimento estrito da Timeline de 100)
      imageBuffer.current[targetDateStr] = null; 
      
      if (isPrimary && imagery[focusedIndex.current] && imagery[focusedIndex.current].acquired_at.startsWith(targetDateStr)) {
        setFetchError({ type: 'EXCEPTION', message: e.message || 'Dados insuficientes/Nuvens pesadas' });
        setImageLoading(false);
      }
    }
  }, [imagery, farm.id, farm.geojson, farmMeta, bbox, getImageDimensions]);

  // Efeito 2: Supervisor de UI (Zero Latency Tracking)
  useEffect(() => {
    if (!imagery || imagery.length === 0 || timelineIndex < 0 || timelineIndex >= imagery.length) return;

    const currentSceneStr = imagery[timelineIndex].acquired_at.split('T')[0];

    const applyUIBuffer = async () => {
       const bufferData = imageBuffer.current[currentSceneStr];
       if (bufferData && bufferData !== 'loading') {
          setSentinelImages(bufferData);
          setFetchError(null);
          setImageLoading(false);
       } else {
          await loadSceneIntoBuffer(currentSceneStr, true);
       }
    };

    applyUIBuffer();
  }, [timelineIndex, imagery, loadSceneIntoBuffer]);

  // O "Efeito 3: Mass Background Orchestrator" foi REMOVIDO!
  // O Frontend não deve mais tentar iterar assincronamente as 100 cenas da API (causava gargalo e Rate Limit no navegador).
  // Agora a inteligência funciona em 2 passos:
  // 1. Script Cron (Backend/Node) faz o pré-fetting diário de TODAS as fazendas à noite e salva Base64 no Supabase.
  // 2. Quando o usuário clica com o slider (Efeito 2), o Frontend puxa instântaneamente do Supabase.
  // Caso de fallback: Se o cron falhar, o Efeito 2 buscará on-demand na Sentinel API e fará o auto-cadastro.

  // Seletor de camada apenas alterna estado (as camadas já vêm do buffer juntas)
  const handleLayerChange = useCallback((layerId) => {
    setActiveLayer(layerId);
  }, []);

  // Limpa cache ao desmontar
  useEffect(() => {
    return () => clearImageCache();
  }, []);

  const currentScene = useMemo(() => imagery[timelineIndex], [imagery, timelineIndex]);

  // Imagem atual para a camada selecionada (SOMENTE Sentinel-2, sem fallback)
  const currentSentinelImage = sentinelImages[activeLayer];

  // ====================================
  // CONFIGURAÇÃO VISUAL POR CAMADA
  // ====================================
  const layerConfig = useMemo(() => {
    switch (activeLayer) {
      case 'Vigor':
        return {
          polygonBorder: '#00FF33',
          label: 'Índice de Vegetação (NDVI)',
          description: 'Sentinel-2 L2A • B08/B04',
          glowColor: 'rgba(0, 255, 51, 0.3)'
        };
      case 'Hidrico':
        return {
          polygonBorder: '#3B82F6',
          label: 'Índice Hídrico (NDMI)',
          description: 'Sentinel-2 L2A • B08/B11',
          glowColor: 'rgba(59, 130, 246, 0.3)'
        };
      default:
        return {
          polygonBorder: '#FFFFFF',
          label: 'Cores Naturais',
          description: 'Sentinel-2 L2A • B04/B03/B02',
          glowColor: 'rgba(255, 255, 255, 0.2)'
        };
    }
  }, [activeLayer]);

  const layers = [
    { id: 'Cores', image: thumbNatural, title: 'Cores Naturais' },
    { id: 'Vigor', image: thumbVigor, title: 'Índice de Vigor (NDVI)' },
    { id: 'Hidrico', image: thumbHidrico, title: 'Índice Hídrico (NDMI)' },
  ];

  // ====================================
  // LOADING STATE (inicial)
  // ====================================
  if (loading) {
    return (
      <div className="w-full h-full bg-[#001A0F] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-10 h-10 text-[#00FF33] animate-spin" />
        <p className="text-[#00FF33] text-[10px] font-black uppercase tracking-[0.3em]">
          Conectando à Constelação Sentinel-2...
        </p>
      </div>
    );
  }

  // ====================================
  // RENDER
  // ====================================
  return (
    <div className="w-full h-full bg-[#001A0F] flex flex-col animate-in fade-in duration-500 overflow-hidden relative">
      
      {/* ============================== */}
      {/* SELETOR DE CAMADAS */}
      {/* ============================== */}
      <div className="absolute top-8 left-8 z-[1000] flex flex-col gap-4">
        <div className="bg-[#001A0F]/60 backdrop-blur-md p-2 rounded-2xl border border-white/10 shadow-2xl flex flex-col gap-2 transition-all">
          {layers.map(l => (
            <button 
              key={l.id} 
              onClick={() => handleLayerChange(l.id)}
              className={`relative overflow-hidden w-12 h-12 rounded-xl transition-all duration-300 group ${
                activeLayer === l.id 
                  ? 'ring-2 ring-[#00FF33] scale-110 z-10' 
                  : 'opacity-50 hover:opacity-100 grayscale hover:grayscale-0'
              }`}
              title={l.title}
            >
              <img src={l.image} alt={l.id} className="w-full h-full object-cover" />
              {activeLayer === l.id && (
                <div className="absolute inset-0 bg-[#00FF33]/10" />
              )}
            </button>
          ))}

          <div className="h-px bg-white/10 mx-2 my-1" />

          {/* Botão de Refresh */}
          <button 
            onClick={() => {
              clearImageCache();
              setSentinelImages({ Cores: null, Vigor: null, Hidrico: null });
              setFetchError(null);
              const currentSceneStr = imagery[timelineIndex]?.acquired_at.split('T')[0];
              if (currentSceneStr) {
                 imageBuffer.current[currentSceneStr] = null;
                 loadSceneIntoBuffer(currentSceneStr, true);
              }
            }}
            disabled={imageLoading}
            className="w-12 h-12 flex items-center justify-center rounded-xl text-[#C0C8C6]/50 hover:text-[#00FF33] hover:bg-white/5 transition-all disabled:opacity-30"
            title="Atualizar Imagem"
          >
            <RefreshCcw className={`w-5 h-5 ${imageLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* STATUS DISCRETO */}
        <div className="flex items-center gap-2 bg-[#001A0F]/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 w-fit">
          <div className={`w-2 h-2 rounded-full ${fetchError ? 'bg-red-500' : 'bg-[#00FF33]'} ${imageLoading ? 'animate-pulse' : ''}`} />
          <span className="text-[8px] font-black text-white/40 uppercase tracking-widest leading-none">
            {imageLoading ? 'Sincronizando' : fetchError ? 'Erro de Sinal' : 'Online'}
          </span>
        </div>
      </div>

      {/* ============================== */}
      {/* CONTAINER DE IMAGEM DE SATÉLITE */}
      {/* ============================== */}
      <div className="flex-1 relative overflow-hidden bg-[#001A0F] p-10 flex items-center justify-center">
        
        {/* SVG MASTER: Centralização Absoluta, Aspect Ratio Nativo, e Auto-Fit */}
        {(currentSentinelImage || farm.geojson) && (
          <svg 
            viewBox={`0 0 ${100 * (bbox.ratio || 1)} 100`} 
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full overflow-visible z-10"
            style={{ filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.5))' }}
          >
            {/* IMAGEM REAL DO SENTINEL-2 */}
            {currentSentinelImage && (
              <image 
                href={currentSentinelImage} 
                x="0" y="0" 
                width={`${100 * (bbox.ratio || 1)}`} height="100" 
                preserveAspectRatio="none" 
                opacity={imageLoading ? 0.4 : 1}
                style={{ 
                  filter: imageLoading ? 'blur(2px)' : 'none', 
                  transition: 'opacity 0.7s, filter 0.7s'
                }}
                onError={(e) => {
                  console.error(`❌ [PropertyTechMap] Falha ao renderizar imagem SVG da camada ${activeLayer}`);
                }}
              />
            )}

            {/* O desenho de polígono e máscara foi removido para priorizar a imagem real do satélite */}
          </svg>
        )}

        {/* Loading overlay para imagens Sentinel */}
        {imageLoading && (
          <div className="absolute inset-0 z-[200] bg-[#001A0F]/60 backdrop-blur-sm flex flex-col items-center justify-center space-y-3 pointer-events-none">
            <div className="relative">
              <Loader2 className="w-10 h-10 text-[#00FF33] animate-spin" />
              <div className="absolute inset-0 w-10 h-10 rounded-full border-2 border-[#00FF33]/20 animate-ping" />
            </div>
            <span className="text-[9px] font-black text-[#00FF33] uppercase tracking-[0.3em] animate-pulse">
              Processando Sentinel-2 L2A...
            </span>
            <span className="text-[7px] font-bold text-white/30 uppercase tracking-widest">
              {layerConfig.description}
            </span>
          </div>
        )}

        {/* ============================== */}
        {/* PAINEL DE ERRO DETALHADO (substitui fallback ESRI) */}
        {/* ============================== */}
        {!currentSentinelImage && !imageLoading && fetchError && (
          <div className="absolute inset-0 z-[200] bg-[#001A0F] flex items-center justify-center p-8">
            <div className="max-w-2xl w-full bg-[#0D1F17] border border-red-500/30 rounded-3xl p-8 shadow-2xl space-y-5">
              
              {/* Header do erro */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center">
                  <XCircle className="w-6 h-6 text-red-400" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-red-400 uppercase tracking-widest">
                    Falha na Renderização Sentinel-2
                  </h3>
                  <p className="text-[8px] font-bold text-white/30 uppercase tracking-widest">
                    Modo ESRI desativado — Exibindo diagnóstico
                  </p>
                </div>
              </div>

              {/* Mensagem principal */}
              <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-4">
                <p className="text-xs font-bold text-red-300 leading-relaxed">
                  {fetchError.message}
                </p>
              </div>

              {/* Erros por camada */}
              {fetchError.layers && fetchError.layers.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">Erros por Camada:</span>
                  {fetchError.layers.map((layerErr, i) => (
                    <div key={i} className="bg-white/5 rounded-xl px-4 py-2 text-[10px] font-mono text-amber-300/80 break-all">
                      {layerErr}
                    </div>
                  ))}
                </div>
              )}

              {/* Detalhes da API */}
              {fetchError.apiError && (
                <div className="space-y-2">
                  <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">Resposta da API:</span>
                  <div className="bg-[#001A0F] rounded-xl p-4 border border-white/5 max-h-48 overflow-y-auto">
                    <pre className="text-[9px] font-mono text-[#C0C8C6]/60 whitespace-pre-wrap break-all leading-relaxed">
                      {JSON.stringify(fetchError.apiError, null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {/* Ação: Tentar novamente */}
              <div className="flex items-center gap-4 pt-2">
                <button 
                  onClick={() => {
                    setFetchError(null);
                    setSentinelImages({ Cores: null, Vigor: null, Hidrico: null });
                    const currentSceneStr = imagery[timelineIndex]?.acquired_at.split('T')[0];
                    if (currentSceneStr) {
                       imageBuffer.current[currentSceneStr] = null; // Libera o lock de falha
                       loadSceneIntoBuffer(currentSceneStr, true);
                    }
                  }}
                  className="flex items-center gap-2 px-6 py-3 bg-[#00FF33]/20 text-[#00FF33] rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#00FF33]/30 transition-all border border-[#00FF33]/20"
                >
                  <RefreshCcw className="w-4 h-4" />
                  Tentar Novamente
                </button>
                <span className="text-[7px] font-bold text-white/20 uppercase tracking-widest">
                  Verifique o Console (F12) para logs completos
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Aguardando primeira busca (sem erro, sem imagem, sem loading) */}
        {!currentSentinelImage && !imageLoading && !fetchError && (
          <div className="absolute inset-0 z-[200] bg-[#001A0F] flex flex-col items-center justify-center space-y-4">
            <Satellite className="w-10 h-10 text-[#00FF33]/30 animate-pulse" />
            <span className="text-[9px] font-black text-white/30 uppercase tracking-[0.25em]">
              Preparando conexão com Sentinel-2...
            </span>
            <span className="text-[7px] font-bold text-white/15 uppercase tracking-widest">
              {farm.geojson ? 'GeoJSON detectado' : `Usando BBox lat/lng [${farmLat.toFixed(4)}, ${farmLng.toFixed(4)}]`}
            </span>
          </div>
        )}
      </div>

      {/* Painéis laterais de inteligência removidos para evitar redundância com a Sidebar externa */}

      {/* Indicador de status unificado no cabeçalho superior esquerdo */}

      {/* ============================== */}
      {/* LEGENDA DA CAMADA (NDVI / NDMI) */}
      {/* ============================== */}
      {/* ============================== */}
      {activeLayer === 'Vigor' && currentSentinelImage && (
        <div className="absolute bottom-28 right-6 z-[1000]">
          <div className="bg-[#001A0F]/40 backdrop-blur-sm border border-white/10 p-3 rounded-2xl shadow-lg transition-all hover:bg-[#001A0F]/70">
            <span className="text-[6px] font-black text-white/50 uppercase tracking-[0.2em] block mb-2">Escala NDVI</span>
            <div className="flex flex-col gap-0.5">
              {[
                { color: '#004400', label: '≥ 0.6 — Excelente' },
                { color: '#306d1c', label: '0.5 — Muito Bom' },
                { color: '#609635', label: '0.35 — Bom' },
                { color: '#91bf51', label: '0.2 — Moderado' },
                { color: '#ccc682', label: '0.1 — Baixo' },
                { color: '#eaeaea', label: '0.0 — Solo Exposto' },
                { color: '#0c0c0c', label: '< -0.2 — Água' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-4 h-3 rounded-sm" style={{ backgroundColor: item.color }} />
                  <span className="text-[7px] font-bold text-white/60">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeLayer === 'Hidrico' && currentSentinelImage && (
        <div className="absolute bottom-28 right-6 z-[1000]">
          <div className="bg-[#001A0F]/40 backdrop-blur-sm border border-white/10 p-3 rounded-2xl shadow-lg transition-all hover:bg-[#001A0F]/70">
            <span className="text-[6px] font-black text-white/50 uppercase tracking-[0.2em] block mb-2">Escala NDMI</span>
            <div className="flex flex-col gap-1">
              {[
                { color: '#0000B3', label: '> 0.4 — Hidratado' },
                { color: '#0080E6', label: '0.2-0.4 — Adequado' },
                { color: '#00CCE6', label: '0.0-0.2 — Leve Stress' },
                { color: '#FFFFFF', label: '≤ 0.0 — Stress Hídrico' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-4 h-3 rounded-sm border border-white/20" style={{ backgroundColor: item.color }} />
                  <span className="text-[7px] font-bold text-white/60">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Fallback de IA removido para remover redundância */}

      {/* ============================== */}
      {/* TIMELINE */}
      {/* ============================== */}
      {imagery.length > 0 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] w-full max-w-2xl px-6">
          <div className="flex flex-col items-center">
            {/* Header Ultra-Minimalista - Slim */}
            <div className="flex items-center gap-3 mb-2">
              <span className="text-[6px] font-black text-[#C0C8C6]/50 uppercase tracking-[0.3em]">Cena:</span>
              <span className="text-[9px] font-black text-white/80 uppercase tracking-widest">
                {currentScene ? new Date(currentScene.acquired_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) : '--'}
              </span>
              {imageLoading && <Loader2 className="w-2.5 h-2.5 text-[#00FF33] animate-spin" />}
            </div>

            {/* Engine Scrubbing Slider - Alta Fluidez Linear */}
            <div className="relative h-4 w-full flex items-center mt-2 group px-2">
              <input 
                type="range"
                min="0"
                max={Math.max(0, imagery.length - 1)}
                step="1"
                value={timelineIndex}
                onChange={(e) => handleTimelineChange(parseInt(e.target.value))}
                className="w-full appearance-none bg-transparent [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:bg-white/10 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#00FF33] [&::-webkit-slider-thumb]:shadow-[0_0_12px_#00FF33] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:-mt-1.5 focus:outline-none z-10 relative transition-transform hover:[&::-webkit-slider-thumb]:scale-125"
              />
              {/* Gradiente preenchido acompanhando o thumb */}
              <div className="absolute left-2 right-2 top-1/2 -translate-y-1/2 h-1 rounded-full pointer-events-none overflow-hidden">
                 <div 
                   className="h-full bg-gradient-to-r from-[#00A31F] to-[#00FF33] transition-all duration-75"
                   style={{ width: imagery.length > 1 ? `${(timelineIndex / (imagery.length - 1)) * 100}%` : '100%' }}
                 />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
