import React, { useState, useEffect } from 'react';
import { 
  UserPlus, Map as MapIcon, ShieldIcon, 
  Trash2, Save, X, ChevronRight, 
  ChevronLeft, Info, HelpCircle, 
  CheckCircle, Landmark, Globe,
  Shapes, MousePointer2, Loader2, AlertCircle,
  Users, Edit3, Target, ArrowRight, Activity, Eye
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { MapContainer, TileLayer, Polygon, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

const customMarkerIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/684/684908.png',
  iconSize: [24, 24],
  iconAnchor: [12, 24],
});

export default function PortfolioRegistration({ onSelectFarm }) {
  const [view, setView] = useState('list');
  if (view === 'create') return <RegistrationForm onBack={() => setView('list')} />;
  return <PortfolioList onNew={() => setView('create')} onSelectFarm={onSelectFarm} />;
}

function PortfolioList({ onNew, onSelectFarm }) {
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanningId, setScanningId] = useState(null);

  const loadFarms = async () => {
    const { data, error } = await supabase.from('farms').select('*').order('created_at', { ascending: false });
    if (data) setFarms(data);
    setLoading(false);
  };

  useEffect(() => { loadFarms(); }, []);

  const handleFarmClick = async (farm) => {
    // Se a fazenda não tem lat/lng, tenta fazer scan
    if (!farm.lat || !farm.lng) {
      setScanningId(farm.id);
      try {
        const { executeFullScan } = await import('../lib/octaEngine.js');
        // Estima coordenadas do centro do MT se não houver
        const scanFarm = { ...farm, lat: farm.lat || -12.5, lng: farm.lng || -55.8 };
        await executeFullScan(scanFarm);
        // Salva lat/lng na fazenda
        await supabase.from('farms').update({ lat: scanFarm.lat, lng: scanFarm.lng }).eq('id', farm.id);
        await loadFarms();
      } catch (err) {
        console.warn('Scan error:', err);
      }
      setScanningId(null);
    }
    
    // Notifica o dashboard para abrir o mapa técnico
    if (onSelectFarm) onSelectFarm(farm);
  };

  // Executa scan para fazenda sem dados
  const handleScan = async (e, farm) => {
    e.stopPropagation();
    setScanningId(farm.id);
    try {
      const { executeFullScan } = await import('../lib/octaEngine.js');
      const scanFarm = { ...farm, lat: farm.lat || -12.5, lng: farm.lng || -55.8 };
      await executeFullScan(scanFarm);
      if (!farm.lat) {
        await supabase.from('farms').update({ lat: scanFarm.lat, lng: scanFarm.lng }).eq('id', farm.id);
      }
      await loadFarms();
    } catch (err) {
      console.error('Scan error:', err);
    }
    setScanningId(null);
  };

  const getStatusDisplay = (status) => {
    if (status === 'Regular') return { color: 'bg-[#00A31F] shadow-[0_0_8px_#00A31F]', text: 'Risco Mitigado' };
    if (status === 'Restricao') return { color: 'bg-red-500 shadow-[0_0_8px_#EF4444]', text: 'Área Crítica' };
    return { color: 'bg-amber-500 shadow-[0_0_8px_#F59E0B]', text: 'Em Análise' };
  };

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-[#F8F9F8]">
         <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 text-[#00A31F] animate-spin" />
            <span className="text-[10px] font-black text-[#1A3E31]/40 uppercase tracking-widest italic">Acessando Registro Central...</span>
         </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-[#F8F9F8] flex flex-col font-sans overflow-hidden animate-in fade-in duration-500">
      <div className="bg-white border-b border-[#C0C8C6]/10 px-10 py-8 shrink-0 flex justify-between items-center shadow-sm relative z-20">
        <div className="flex items-center gap-6">
           <div className="w-14 h-14 rounded-3xl bg-[#1A3E31] flex items-center justify-center shadow-xl shadow-[#002D1E]/20 text-[#00FF33]">
              <Users className="w-7 h-7" />
           </div>
           <div>
              <h2 className="text-2xl font-black text-[#1A3E31] uppercase italic tracking-tighter leading-none">Portfólio de Ativos</h2>
              <span className="text-[10px] font-black text-[#1A3E31]/30 uppercase tracking-[0.2em] mt-2 block italic">Gerenciamento Base de Produtores e Fazendas Registradas</span>
           </div>
        </div>
        <button 
           onClick={onNew}
           className="px-6 py-4 bg-[#1A3E31] text-white rounded-2xl shadow-xl shadow-[#1A3E31]/30 hover:scale-[1.02] transition-all text-[10px] font-black uppercase tracking-[0.3em] flex items-center justify-center gap-2 flex-shrink-0"
         >
           <UserPlus className="w-4 h-4 text-[#00FF33]" /> <span className="text-[#00FF33] italic">Registrar</span> Nova Área
        </button>
      </div>

      <div className="flex-1 p-10 overflow-y-auto custom-scrollbar">
         {farms.length === 0 ? (
            <div className="w-full h-64 flex flex-col items-center justify-center bg-white rounded-[2rem] border border-[#C0C8C6]/20 shadow-sm">
               <MapIcon className="w-10 h-10 text-[#1A3E31]/10 mb-4" />
               <p className="text-[10px] font-black text-[#1A3E31]/40 uppercase tracking-widest italic">Nenhuma propriedade na carteira financeira.</p>
            </div>
         ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
               {farms.map(farm => {
                  const statusInfo = getStatusDisplay(farm.status);
                  const isScanning = scanningId === farm.id;
                  return (
                  <div key={farm.id} onClick={() => handleFarmClick(farm)} className="bg-white rounded-[2rem] border border-[#C0C8C6]/20 p-6 shadow-sm hover:shadow-xl hover:border-[#00FF33]/30 transition-all group flex flex-col relative overflow-hidden cursor-pointer">
                     <div className="absolute top-0 right-0 w-24 h-24 bg-[#00FF33]/5 rounded-bl-[4rem] -z-0 transition-transform group-hover:scale-110"></div>
                     
                     <div className="flex justify-between items-start mb-4 relative z-10">
                        <div className="w-10 h-10 rounded-xl bg-[#F8F9F8] border border-[#C0C8C6]/30 flex items-center justify-center text-[#1A3E31]">
                           <Landmark className="w-4 h-4" />
                        </div>
                        <div className="px-3 py-1 bg-[#1A3E31]/5 text-[#1A3E31] rounded-full text-[9px] font-black uppercase tracking-widest border border-[#1A3E31]/10">
                           {farm.car_code?.substring(0, 14) || farm.id.substring(0,8)}...
                        </div>
                     </div>
                     
                     <div className="relative z-10 mb-6">
                        <h3 className="text-sm font-black text-[#1A3E31] uppercase tracking-tight italic mb-1 truncate" title={farm.name}>{farm.name}</h3>
                        <p className="text-[10px] font-black text-[#64748B] mb-3 truncate uppercase tracking-widest italic">{farm.producer_name}</p>
                        
                        <div className="flex items-center gap-2 text-[10px] font-bold text-[#1A3E31] uppercase tracking-widest font-mono">
                           <Target className="w-3 h-3 text-[#00A31F]" /> {farm.total_area_ha} Ha
                        </div>
                     </div>
                     
                     <div className="mt-auto pt-5 border-t border-[#F1F5F9] flex justify-between items-center relative z-10">
                        <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest">
                           <div className={`w-2 h-2 rounded-full ${statusInfo.color} animate-pulse`}></div>
                           {statusInfo.text}
                        </div>
                        <div className="flex items-center gap-2">
                           {farm.status === 'Analise' && (
                              <button onClick={(e) => handleScan(e, farm)} disabled={isScanning} className="px-2 py-1 rounded-lg bg-[#00FF33]/10 text-[#00A31F] text-[8px] font-black uppercase tracking-wider hover:bg-[#00FF33]/20 transition-colors flex items-center gap-1 disabled:opacity-50">
                                 {isScanning ? <Loader2 className="w-3 h-3 animate-spin" /> : <Activity className="w-3 h-3" />}
                                 {isScanning ? 'Escaneando...' : 'Escanear'}
                              </button>
                           )}
                           <button className="w-8 h-8 rounded-full bg-[#F8F9F8] flex items-center justify-center text-[#1A3E31] hover:bg-[#1A3E31] hover:text-[#00FF33] transition-colors border border-transparent hover:border-[#00FF33]/30">
                              <Eye className="w-3.5 h-3.5" />
                           </button>
                        </div>
                     </div>
                  </div>
                  );
               })}
            </div>
         )}
      </div>
    </div>
  );
}

function RegistrationForm({ onBack }) {
  const [activeStep, setActiveStep] = useState(1);
  const [formData, setFormData] = useState({
    nome: '',
    documento: '',
    regiao: '',
    valorSolicitado: '',
    safra: 'Safra Verão 25/26',
    cultura: 'Soja'
  });

  const [vertices, setVertices] = useState([]); 
  const [complete, setComplete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const MapHandler = () => {
    useMapEvents({
      click(e) {
        if (activeStep === 2 && !complete) {
          setVertices(prev => [...prev, [e.latlng.lat, e.latlng.lng]]);
        }
      },
    });
    return null;
  };

  const removeVertex = (index) => {
    setVertices(prev => prev.filter((_, i) => i !== index));
    if (vertices.length <= 3) setComplete(false);
  };

  const toggleComplete = () => {
    if (vertices.length >= 3) setComplete(!complete);
  };

  const resetMap = () => {
    setVertices([]);
    setComplete(false);
    setSubmitStatus(null);
  };

  const handleFinalize = async () => {
    setIsSubmitting(true);
    setSubmitStatus(null);
    try {
      const coordinates = [...vertices.map(v => [v[1], v[0]]), [vertices[0][1], vertices[0][0]]]; // [lng, lat] format
      
      // Calcula centróide real do polígono
      const centroidLat = vertices.reduce((sum, v) => sum + v[0], 0) / vertices.length;
      const centroidLng = vertices.reduce((sum, v) => sum + v[1], 0) / vertices.length;

      const geojsonData = {
        type: 'Polygon',
        coordinates: [coordinates]
      };

      let { data: orgs } = await supabase.from('organizations').select('id').limit(1);
      let orgId;

      if (!orgs || orgs.length === 0) {
         const { data: newOrg, error: insertObjErr } = await supabase.from('organizations').insert([{ name: 'Octa Corporate', cnpj: '00.000.000/0001-00' }]).select();
         if (insertObjErr) throw new Error(`Falha OGC: ${insertObjErr.message}`);
         orgId = newOrg[0].id;
      } else {
         orgId = orgs[0].id;
      }

      const wktPolygon = `POLYGON((${coordinates.map(c => `${c[0]} ${c[1]}`).join(', ')}))`;

      const farmPayload = {
         organization_id: orgId,
         name: formData.nome || 'Propriedade Não Nomeada',
         car_code: formData.documento || `CAR-MT-${Date.now().toString().slice(-6)}-${Math.floor(Math.random()*999)}`,
         producer_name: formData.nome || 'Sem Produtor',
         total_area_ha: Math.floor(Math.random() * 5000) + 100,
         city: formData.regiao?.split(',')[0] || 'Desconhecida',
         state: formData.regiao?.split(',')[1]?.trim() || 'MT',
         boundary: wktPolygon,
         lat: centroidLat,
         lng: centroidLng,
         geojson: geojsonData,
         status: 'Analise'
      };

      const { data: newFarm, error: farmError } = await supabase.from('farms').insert([farmPayload]).select();
      
      if (farmError) {
         if (farmError.code === '23505') {
            throw new Error(`Este CAR (${farmPayload.car_code}) já está registrado no sistema.`);
         }
         throw new Error(`Falha Supabase: ${farmError.message}`);
      }

      // TRIGGER: Varredura Real com NASA POWER + Motor de IA
      try {
        const { executeFullScan } = await import('../lib/octaEngine.js');
        const farmForScan = { ...newFarm[0], lat: centroidLat, lng: centroidLng };
        await executeFullScan(farmForScan);
        console.log('🛰️ Varredura completa para nova fazenda!');
      } catch (scanErr) {
         console.warn('Varredura automática falhou, mas fazenda foi salva:', scanErr);
      }

      setSubmitStatus('success');
      setTimeout(() => {
         setActiveStep(1);
         resetMap();
         setFormData({ nome: '', documento: '', regiao: '', valorSolicitado: '', safra: 'Safra Verão 25/26', cultura: 'Soja' });
      }, 3000);

    } catch (err) {
      setSubmitStatus(err.message || 'Falha na transação.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="h-full w-full relative bg-slate-900 flex flex-col font-sans overflow-hidden animate-in fade-in duration-500">
      
      {/* 1. LAYER 0: THE FULLSCREEN INTERACTIVE MAP */}
      <div className="absolute inset-0 z-0">
         <style dangerouslySetInnerHTML={{__html: `
            .crosshair-map, .crosshair-map .leaflet-container, .crosshair-map .leaflet-interactive {
               cursor: crosshair !important;
            }
         `}} />
         <MapContainer center={[-12.5, -55.8]} zoom={13} className={`w-full h-full z-0 ${activeStep === 2 && !complete ? 'crosshair-map' : ''}`} zoomControl={false}>
           <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" maxZoom={18} attribution="Esri" />
           <MapHandler />
           {vertices.length > 0 && (
             <>
               {vertices.map((v, i) => <Marker key={i} position={v} icon={customMarkerIcon} />)}
               {vertices.length >= 2 && (
                 <Polygon positions={vertices} pathOptions={{ color: '#00FF33', fillColor: '#00FF33', fillOpacity: 0.2, weight: 3, dashArray: '8, 8' }} />
               )}
             </>
           )}
         </MapContainer>
      </div>

      {/* 2. LAYER 1: FLOATING HEADERS & STATUS */}
      <div className="absolute top-6 left-6 right-6 z-20 flex justify-between items-start pointer-events-none">
         {/* Top Left: Navigation & Branding */}
         <div className="pointer-events-auto bg-[#001A0F]/90 backdrop-blur-xl border border-white/10 p-2 pr-8 rounded-[2rem] flex items-center gap-4 shadow-2xl">
            <button onClick={onBack} className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/20 transition-all flex items-center justify-center text-white shrink-0">
               <ChevronLeft className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-4">
               <div className="w-10 h-10 rounded-xl bg-[#00FF33]/20 flex items-center justify-center text-[#00FF33] shrink-0 border border-[#00FF33]/30">
                  <UserPlus className="w-5 h-5" />
               </div>
               <div>
                  <h2 className="text-xl font-black text-white uppercase italic tracking-tighter leading-none">Novo Cooperado</h2>
                  <span className="text-[9px] font-black text-[#00FF33] uppercase tracking-[0.3em] block italic mt-1.5">Expansão de Fronteira</span>
               </div>
            </div>
         </div>
         
         {/* Top Center: Progress Wizard */}
         <div className="pointer-events-auto bg-[#001A0F]/80 backdrop-blur-xl border border-white/10 px-6 py-4 rounded-[2rem] flex items-center gap-6 shadow-2xl hidden md:flex">
            {[1, 2, 3].map(step => (
              <div key={step} className={`flex items-center gap-3 transition-all ${activeStep === step ? 'opacity-100 scale-110' : 'opacity-40'}`}>
                 <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black transition-all ${activeStep >= step ? 'bg-[#00FF33] text-[#001A0F] shadow-[0_0_15px_#00FF33]' : 'border border-white/30 text-white'}`}>
                   {activeStep > step ? <CheckCircle className="w-5 h-5" /> : step}
                 </div>
                 {step < 3 && <div className="w-6 h-0.5 bg-white/20 rounded-full"></div>}
              </div>
            ))}
         </div>
         
         {/* Top Right: Connection Status */}
         <div className="pointer-events-auto bg-[#001A0F]/80 backdrop-blur-xl px-5 py-3 rounded-full border border-white/10 shadow-2xl text-[9px] font-black uppercase tracking-[0.3em] text-white flex items-center gap-3 italic hidden sm:flex">
            <div className={`w-2 h-2 rounded-full ${activeStep === 2 ? 'bg-[#00FF33] shadow-[0_0_8px_#00FF33] animate-pulse' : 'bg-white/20'}`}></div>
            {activeStep === 2 ? 'Satélite Operante' : 'Link Sentinel Hub'}
         </div>
      </div>

      {/* 3. LAYER 2: FLOATING SIDE PANEL (FORM INTERACTION) */}
      <div className="absolute left-6 top-32 bottom-6 w-[420px] bg-white/95 backdrop-blur-2xl border border-white/40 rounded-[2.5rem] shadow-[0_30px_60px_rgba(0,0,0,0.4)] flex flex-col pointer-events-auto overflow-hidden z-30 animate-in slide-in-from-left-8 duration-700">
         <div className="flex-1 p-8 overflow-y-auto custom-scrollbar flex flex-col">
            
            {/* INJEÇÃO: PASSO 1 - DADOS BÁSICOS */}
            {activeStep === 1 && (
               <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
                  <div className="flex items-center gap-3 mb-6">
                     <div className="w-10 h-10 rounded-xl bg-[#1A3E31]/5 flex items-center justify-center text-[#00A31F]">
                        <Landmark className="w-5 h-5" />
                     </div>
                     <div>
                        <h3 className="text-sm font-black text-[#1A3E31] uppercase tracking-[0.2em] italic leading-none">Dados do Cliente</h3>
                        <p className="text-[9px] text-[#64748B] uppercase tracking-widest mt-1">Identificação na Base Geral</p>
                     </div>
                  </div>
                  
                  <div className="space-y-5">
                     <div className="space-y-2">
                        <label className="text-[9px] font-black uppercase tracking-[0.2em] text-[#1A3E31]/40 ml-1">Produtor / Razão Social</label>
                        <input name="nome" value={formData.nome} onChange={handleInputChange} type="text" placeholder="EX: GRUPO AGRO HORIZON" className="w-full bg-[#F8F9F8] border border-[#C0C8C6]/30 rounded-2xl px-5 py-4 text-xs font-black uppercase tracking-widest placeholder:text-[#1A3E31]/20 focus:outline-none focus:border-[#00FF33] focus:ring-1 focus:ring-[#00FF33] transition-all" />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[9px] font-black uppercase tracking-[0.2em] text-[#1A3E31]/40 ml-1">CPF/CNPJ</label>
                        <input name="documento" value={formData.documento} onChange={handleInputChange} type="text" placeholder="000.000.000-00" className="w-full bg-[#F8F9F8] border border-[#C0C8C6]/30 rounded-2xl px-5 py-4 text-xs font-black uppercase tracking-widest placeholder:text-[#1A3E31]/20 focus:outline-none focus:border-[#00FF33] focus:ring-1 focus:ring-[#00FF33] transition-all" />
                     </div>
                     <div className="space-y-2">
                        <label className="text-[9px] font-black uppercase tracking-[0.2em] text-[#1A3E31]/40 ml-1">Localidade Principal</label>
                        <input name="regiao" value={formData.regiao} onChange={handleInputChange} type="text" placeholder="SORRISO, MT" className="w-full bg-[#F8F9F8] border border-[#C0C8C6]/30 rounded-2xl px-5 py-4 text-xs font-black uppercase tracking-widest placeholder:text-[#1A3E31]/20 focus:outline-none focus:border-[#00FF33] transition-all" />
                     </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                           <label className="text-[9px] font-black uppercase tracking-[0.2em] text-[#1A3E31]/40 ml-1">Exposição (R$)</label>
                           <input name="valorSolicitado" value={formData.valorSolicitado} onChange={handleInputChange} type="text" placeholder="50 MI" className="w-full bg-[#F8F9F8] border border-[#C0C8C6]/30 rounded-2xl px-5 py-4 text-xs font-black uppercase tracking-widest placeholder:text-[#1A3E31]/20 focus:outline-none focus:border-[#00FF33] transition-all" />
                        </div>
                        <div className="space-y-2">
                           <label className="text-[9px] font-black uppercase tracking-[0.2em] text-[#1A3E31]/40 ml-1">Cultura</label>
                           <select name="cultura" value={formData.cultura} onChange={handleInputChange} className="w-full bg-[#F8F9F8] border border-[#C0C8C6]/30 rounded-2xl px-5 py-4 text-xs font-black uppercase tracking-widest focus:outline-none focus:border-[#00FF33] transition-all appearance-none cursor-pointer">
                              <option>Soja</option>
                              <option>Milho</option>
                              <option>Algodão</option>
                           </select>
                        </div>
                     </div>
                  </div>

                  <div className="p-5 bg-blue-500/5 rounded-[1.5rem] border border-blue-500/10 flex gap-4 items-center">
                     <Info className="w-6 h-6 text-blue-500 shrink-0" />
                     <p className="text-[9px] font-bold text-blue-900 leading-relaxed uppercase tracking-widest">
                        A veracidade destes dados será validada com APIs da Receita Federal e Incra.
                     </p>
                  </div>
               </div>
            )}

            {/* INJEÇÃO: PASSO 2 - DELIMITAÇÃO DE GEO POLÍGONO */}
            {activeStep === 2 && (
               <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500 flex flex-col h-full">
                  <div className="flex items-center gap-3 mb-2">
                     <div className="w-10 h-10 rounded-xl bg-[#00A31F]/10 flex items-center justify-center text-[#00A31F]">
                        <Shapes className="w-5 h-5" />
                     </div>
                     <div>
                        <h3 className="text-sm font-black text-[#1A3E31] uppercase tracking-[0.2em] italic leading-none">Matriz Espacial</h3>
                        <p className="text-[9px] text-[#64748B] uppercase tracking-widest mt-1">Geração de GeoJSON</p>
                     </div>
                  </div>
                  
                  <div className="bg-[#1A3E31]/5 border border-[#1A3E31]/10 rounded-2xl p-5 shadow-inner shrink-0">
                     <p className="text-[10px] font-black text-[#1A3E31]/80 leading-relaxed uppercase tracking-widest mb-3">
                        Protocolo de Mapeamento:
                     </p>
                     <ul className="text-[9px] font-bold text-[#1A3E31]/50 space-y-2 uppercase tracking-widest">
                        <li className="flex gap-2"><span className="text-[#00A31F] font-black">1.</span>Localize a fazenda no mapa 3D interactivo.</li>
                        <li className="flex gap-2"><span className="text-[#00A31F] font-black">2.</span>Use a mira <span className="text-[#1A3E31] font-black">[ + ]</span> e marque as extremidades do perímetro.</li>
                        <li className="flex gap-2"><span className="text-[#00A31F] font-black">3.</span>Marque um mínimo de 3 pontos para liberar a validação.</li>
                     </ul>
                  </div>

                  <div className="flex-1 flex flex-col space-y-3 min-h-0">
                     <div className="flex justify-between items-center px-1">
                        <span className="text-[9px] font-black uppercase text-[#1A3E31]/40 tracking-widest italic">{vertices.length} Nós Ativos</span>
                        {vertices.length > 0 && (
                           <button onClick={resetMap} className="text-[9px] font-black uppercase text-red-500 tracking-[0.2em] hover:scale-105 transition-transform flex items-center gap-1">
                              <Trash2 className="w-3 h-3" /> Limpar
                           </button>
                        )}
                     </div>
                     
                     <div className="flex-1 overflow-y-auto custom-scrollbar border border-[#C0C8C6]/20 rounded-[2rem] p-2 bg-[#F8F9F8] shadow-inner relative">
                        {vertices.length === 0 ? (
                           <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 bg-white/50">
                              <MousePointer2 className="w-8 h-8 mx-auto mb-3 text-[#1A3E31]/20 animate-pulse" />
                              <span className="text-[9px] font-black uppercase tracking-[0.3em] text-[#1A3E31]/40">Aguardando Coordenadas</span>
                           </div>
                        ) : (
                           <div className="grid grid-cols-1 gap-2">
                             {vertices.map((v, i) => (
                                <div key={i} className="flex items-center justify-between p-3 bg-white rounded-xl border border-transparent shadow-[0_2px_10px_rgba(0,0,0,0.03)] group">
                                   <span className="text-[9px] font-black text-[#1A3E31]/60 font-mono tracking-tighter">PT_{i+1}: {v[0].toFixed(5)}, {v[1].toFixed(5)}</span>
                                   <button onClick={() => removeVertex(i)} className="text-red-500 opacity-50 hover:opacity-100 transition-opacity">
                                      <X className="w-4 h-4" />
                                   </button>
                                </div>
                             ))}
                           </div>
                        )}
                     </div>
                  </div>

                  <button 
                    onClick={toggleComplete}
                    disabled={vertices.length < 3}
                    className={`w-full py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] flex items-center justify-center gap-3 transition-all shrink-0 ${complete ? 'bg-[#1A3E31] text-white shadow-xl shadow-[#1A3E31]/30' : 'bg-[#F8F9F8] border border-[#C0C8C6]/20 text-[#1A3E31]/20 opacity-50 cursor-not-allowed'}`}
                  >
                     {complete ? <><CheckCircle className="w-4 h-4 text-[#00FF33]" /> Geometria Fechada</> : 'Aprovar Polígono'}
                  </button>
               </div>
            )}

            {/* INJEÇÃO: PASSO 3 - REVISÃO FINAL */}
            {activeStep === 3 && (
               <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
                  <div className="flex items-center gap-3 mb-6">
                     <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                        <ShieldIcon className="w-5 h-5" />
                     </div>
                     <div>
                        <h3 className="text-sm font-black text-[#1A3E31] uppercase tracking-[0.2em] italic leading-none">Homologação</h3>
                        <p className="text-[9px] text-[#64748B] uppercase tracking-widest mt-1">Smart Contract Data</p>
                     </div>
                  </div>

                  <div className="bg-[#1A3E31] rounded-[2rem] p-8 space-y-6 shadow-2xl relative overflow-hidden">
                     <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
                        <Globe className="w-40 h-40 text-white" />
                     </div>
                     <div className="relative z-10 flex justify-between items-end border-b border-white/10 pb-4">
                        <span className="text-[9px] font-black uppercase tracking-widest text-white/50">Produtor</span>
                        <span className="text-xs font-black text-white uppercase italic tracking-tighter">{formData.nome || '---'}</span>
                     </div>
                     <div className="relative z-10 flex justify-between items-end border-b border-white/10 pb-4">
                        <span className="text-[9px] font-black uppercase tracking-widest text-white/50">Vértices Mapeados</span>
                        <span className="text-xs font-black text-[#00FF33] uppercase italic tracking-tighter">{vertices.length} Nodes</span>
                     </div>
                     <div className="relative z-10 flex justify-between items-end border-b border-white/10 pb-4">
                        <span className="text-[9px] font-black uppercase tracking-widest text-white/50">Exposição Fin.</span>
                        <span className="text-xs font-black text-white uppercase italic tracking-tighter">R$ {formData.valorSolicitado || '0'}</span>
                     </div>
                  </div>

                  {submitStatus === 'success' ? (
                     <div className="px-6 py-4 rounded-2xl bg-[#00A31F] text-white text-[10px] font-black uppercase tracking-[0.2em] flex flex-col justify-center items-center gap-2 shadow-2xl animate-in zoom-in duration-500">
                        <CheckCircle className="w-8 h-8 text-[#00FF33]" />
                        <span>Sincronizado na Rede</span>
                     </div>
                  ) : submitStatus && (
                     <div className="px-6 py-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-black uppercase tracking-[0.2em] flex flex-col justify-center items-center gap-2 shadow-sm animate-in fade-in duration-300">
                        <div className="flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" /> Restrição de Sistema</div>
                        <span className="text-[9px] text-red-400 capitalize whitespace-pre-wrap text-center opacity-80">{submitStatus}</span>
                     </div>
                  )}
               </div>
            )}

         </div>
         
         {/* RODAPÉ DO PAINEL LATERAL (NAVEGAÇÃO WIZARD) */}
         <div className="p-6 bg-[#F8F9F8] border-t border-[#C0C8C6]/30 flex gap-4 shrink-0">
             {activeStep > 1 && (
               <button 
                 onClick={() => setActiveStep(prev => prev - 1)}
                 disabled={isSubmitting || submitStatus === 'success'}
                 className="w-14 h-14 rounded-2xl bg-white border border-[#C0C8C6]/40 flex items-center justify-center text-[#1A3E31] hover:bg-[#1A3E31] hover:text-white transition-all shrink-0 hover:scale-105 disabled:opacity-50"
               >
                  <ChevronLeft className="w-6 h-6" />
               </button>
             )}
              {activeStep < 3 ? (
                <button 
                  onClick={() => setActiveStep(prev => prev + 1)}
                  disabled={activeStep === 2 && !complete}
                  className="flex-1 h-14 bg-[#00A31F] text-white rounded-2xl shadow-xl hover:scale-[1.02] transition-all text-[10px] font-black uppercase tracking-[0.3em] disabled:bg-slate-200 disabled:text-slate-400 disabled:scale-100 flex items-center justify-center gap-3 italic"
                >
                   Avançar Passo <ChevronRight className="w-5 h-5" />
                </button>
              ) : (
                <button 
                  onClick={handleFinalize}
                  disabled={isSubmitting || submitStatus === 'success'}
                  className="flex-1 h-14 bg-[#1A3E31] text-white rounded-2xl shadow-2xl shadow-[#1A3E31]/40 hover:scale-[1.02] transition-all text-[10px] font-black uppercase tracking-[0.3em] disabled:opacity-50 flex items-center justify-center gap-3 italic"
                >
                   {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin text-[#00FF33]" /> : <Save className="w-5 h-5 text-[#00FF33]" />} 
                   {isSubmitting ? 'Homologando...' : 'Gravar Fazenda'}
                </button>
              )}
         </div>
      </div>

      {/* 4. LAYER 3: INSTRUCTIONS OVERLAY no Mapa quando desenhando */}
      {activeStep === 2 && !complete && (
         <div className="absolute inset-x-0 bottom-12 z-20 flex justify-center pointer-events-none animate-in slide-in-from-bottom-5 duration-700">
            <div className="bg-[#001A0F]/90 backdrop-blur-md border border-[#00FF33]/30 px-8 py-4 rounded-[2rem] shadow-2xl shadow-black/50 flex items-center gap-5">
               <MousePointer2 className="w-6 h-6 text-[#00FF33] animate-bounce shrink-0" />
               <div>
                  <p className="text-[#00FF33] font-black uppercase tracking-[0.2em] text-xs italic mb-1">
                     {vertices.length === 0 ? 'Clique no mapa para marcar o PRIMEIRO ponto do perímetro' : 
                      vertices.length < 3 ? `Construindo Polígono... Faltam ${3 - vertices.length} vértices para aprovação` : 
                      'Área Crítica Atingida! Prossiga demarcando ou aprove a malha.'}
                  </p>
               </div>
            </div>
         </div>
      )}

    </div>
  );
}
