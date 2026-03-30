import React, { useState, useEffect } from 'react';
import { 
  Building, Map as MapIcon, ShieldCheck, AlertTriangle, FileText, 
  Search, Bell, Settings, LogOut, ChevronRight, CheckCircle2, 
  XOctagon, Activity, MapPin, Download, RefreshCcw, SlidersHorizontal, 
  Layers, ChevronLeft, Calendar, Share2, Camera, UserPlus,
  ThermometerSun, Droplets, Leaf, CloudRain, Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import CooperativeAnalytics from '../components/CooperativeAnalytics';
import PortfolioRegistration from '../components/PortfolioRegistration';
import PropertyTechMap from '../components/PropertyTechMap';
import AuditCenter from '../components/AuditCenter';
import AlertCenter from '../components/AlertCenter';
import ComplianceCenter from '../components/ComplianceCenter';
import { supabase } from '../lib/supabase';

// Component to handle automatic bounding box zoom
const MapAutoZoom = ({ farms }) => {
  const map = useMap();
  useEffect(() => {
    if (farms && farms.length > 0) {
      const bounds = L.latLngBounds(farms.map(f => [f.lat, f.lng]));
      // Calculate responsive padding based on sidebar and panel
      map.fitBounds(bounds, { padding: [50, 50], animate: true, maxZoom: 13 });
    }
  }, [farms, map]);
  return null;
};

// Component to ensure Map recalculates its size during/after CSS transitions
const MapResizeHandler = ({ selectedFarm, sidebarOpen }) => {
  const map = useMap();
  useEffect(() => {
    // We call invalidateSize multiple times during the 500ms transition 
    // to make sure no grey background is exposed.
    const steps = [10, 150, 300, 450, 600].map(duration => 
       setTimeout(() => map.invalidateSize({ animate: false }), duration)
    );
    return () => steps.forEach(clearTimeout);
  }, [selectedFarm, sidebarOpen, map]);
  return null;
};

/**
 * FarmInsightPanel - Painel lateral que mostra dados REAIS da fazenda
 * Busca: ai_reports, alerts, satellite_imagery do Supabase
 */
function FarmInsightPanel({ farmId, selectedFarm, onOpenTechMap }) {
  const [report, setReport] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const { data: rpt } = await supabase
          .from('ai_reports')
          .select('*')
          .eq('farm_id', farmId)
          .order('created_at', { ascending: false })
          .limit(1);
        if (rpt && rpt.length > 0) setReport(rpt[0]);

        const { data: alts } = await supabase
          .from('alerts')
          .select('*')
          .eq('farm_id', farmId)
          .order('created_at', { ascending: false });
        if (alts) setAlerts(alts);
      } catch (e) { console.warn(e); }
      setLoading(false);
    };
    if (farmId) fetch();
  }, [farmId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 text-[#00A31F] animate-spin" />
      </div>
    );
  }

  const climate = report?.full_report?.climate;
  const score = report?.health_score || 0;
  const riskLevel = report?.risk_level || 'Desconhecido';

  return (
    <>
      {/* SCORE de IA + Sumário */}
      <div className="bg-[#1A3E31] p-6 rounded-3xl border border-[#C0C8C6]/10 shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <Activity className="w-4 h-4 text-[#00FF33]" />
            <h3 className="text-xs font-black text-white uppercase tracking-widest">Octa Insight AI</h3>
          </div>
          {report ? (
            <>
              <div className="flex items-center gap-4 mb-4">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-black ${
                  score >= 80 ? 'bg-[#00FF33]/20 text-[#00FF33]' :
                  score >= 60 ? 'bg-amber-500/20 text-amber-400' : 'bg-red-500/20 text-red-400'
                }`}>{score}</div>
                <div>
                  <span className="text-[8px] font-black text-white/50 uppercase tracking-widest block">Score de Saúde</span>
                  <span className={`text-[10px] font-black uppercase tracking-wider ${
                    riskLevel === 'Baixo' ? 'text-[#00FF33]' :
                    riskLevel === 'Médio' ? 'text-amber-400' : 'text-red-400'
                  }`}>Risco {riskLevel}</span>
                </div>
              </div>
              <p className="text-xs font-medium text-[#C0C8C6] leading-relaxed">
                {report.summary}
              </p>
            </>
          ) : (
            <p className="text-sm font-medium text-[#C0C8C6] leading-relaxed">
              {selectedFarm.status === 'Vermelho' 
                ? 'Alerta Crítico detectado pelo Octa Engine.' 
                : 'Garantia Sólida: Desenvolvimento regular.'}
            </p>
          )}
        </div>
        <div className="absolute right-0 bottom-0 opacity-[0.05] scale-150 translate-x-1/4 translate-y-1/4">
          <ShieldCheck className="w-32 h-32" />
        </div>
      </div>

      {/* DADOS CLIMÁTICOS REAIS (NASA POWER) */}
      {climate && (
        <div className="bg-white border border-[#C0C8C6]/10 rounded-3xl p-6 shadow-sm">
          <span className="text-[10px] font-black text-[#1A3E31]/40 uppercase tracking-widest italic block mb-4">Dados Climáticos Reais (NASA POWER)</span>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-[#F8F9F8] rounded-2xl">
              <ThermometerSun className="w-5 h-5 text-amber-500 mx-auto mb-2" />
              <span className="text-base font-black text-[#1A3E31] block">{climate.avgTemperatureC}°C</span>
              <span className="text-[7px] font-bold text-[#1A3E31]/30 uppercase tracking-widest">Temp. Média</span>
            </div>
            <div className="text-center p-3 bg-[#F8F9F8] rounded-2xl">
              <CloudRain className="w-5 h-5 text-blue-500 mx-auto mb-2" />
              <span className="text-base font-black text-[#1A3E31] block">{climate.totalPrecipitationMM}mm</span>
              <span className="text-[7px] font-bold text-[#1A3E31]/30 uppercase tracking-widest">Precipitação</span>
            </div>
            <div className="text-center p-3 bg-[#F8F9F8] rounded-2xl">
              <Droplets className="w-5 h-5 text-cyan-500 mx-auto mb-2" />
              <span className="text-base font-black text-[#1A3E31] block">{climate.avgRelativeHumidity}%</span>
              <span className="text-[7px] font-bold text-[#1A3E31]/30 uppercase tracking-widest">Umidade</span>
            </div>
          </div>
        </div>
      )}

      {/* ALERTAS REAIS */}
      {alerts.length > 0 && (
        <div className="space-y-3">
          <span className="text-[10px] font-black text-[#1A3E31]/40 uppercase tracking-widest italic block">Alertas Ativos</span>
          {alerts.map((a, i) => (
            <div key={i} className={`p-4 rounded-2xl border text-sm font-medium ${
              a.severity === 'Critica' || a.severity === 'Crítica'
                ? 'bg-red-50 border-red-200 text-red-800'
                : a.severity === 'Atencao' || a.severity === 'Atenção'
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-[#00A31F]/5 border-[#00A31F]/20 text-[#1A3E31]'
            }`}>
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className={`w-3.5 h-3.5 ${
                  a.severity === 'Critica' || a.severity === 'Crítica' ? 'text-red-500' :
                  a.severity === 'Atencao' || a.severity === 'Atenção' ? 'text-amber-500' : 'text-[#00A31F]'
                }`} />
                <span className="text-[9px] font-black uppercase tracking-widest">{a.type}</span>
              </div>
              <p className="text-[10px] leading-relaxed">{a.description}</p>
            </div>
          ))}
        </div>
      )}

      {/* THUMBNAIL - Abrir mapa técnico */}
      <div className="space-y-3">
        <span className="text-[10px] font-black text-[#1A3E31]/40 uppercase tracking-widest italic block">Mapa Técnico</span>
        <div className="aspect-video bg-[#001A0F] rounded-2xl overflow-hidden border border-[#C0C8C6]/20 relative group cursor-pointer shadow-lg" onClick={onOpenTechMap}>
          <img 
            src={`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${(selectedFarm.lng || -55.85) - 0.02},${(selectedFarm.lat || -12.52) - 0.015},${(selectedFarm.lng || -55.85) + 0.02},${(selectedFarm.lat || -12.52) + 0.015}&bboxSR=4326&size=400,250&format=jpg&f=image`}
            className="w-full h-full object-cover transition-all group-hover:scale-105" 
            onError={(e) => { e.target.src = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/13/4040/3380'; }}
            alt="Satélite" 
          />
          <div className="absolute inset-0 bg-[#1A3E31]/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="text-[9px] font-black text-white uppercase tracking-widest bg-[#00A31F] px-4 py-2 rounded-xl shadow-lg">Abrir Mapa Técnico</span>
          </div>
          <div className="absolute bottom-2 left-2 bg-[#001A0F]/70 backdrop-blur-md px-2 py-1 rounded-lg">
            <span className="text-[7px] font-black text-[#00FF33] uppercase tracking-widest">ESRI Satellite • Live</span>
          </div>
        </div>
      </div>
    </>
  );
}

export default function CooperativeDashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeView, setActiveView] = useState('Dashboard');
  const [selectedFarm, setSelectedFarm] = useState(null);
  const [isTechMapOpen, setIsTechMapOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState('Todos');

  const [farms, setFarms] = useState([]);

  useEffect(() => {
    const fetchFarms = async () => {
      // Tenta buscar da view que converte PostGIS boundary → GeoJSON automaticamente
      let data, error;
      ({ data, error } = await supabase.from('vw_dashboard_farms').select('*'));
      
      // Fallback para tabela farms se a view não existir
      if (error || !data) {
        console.warn('⚠️ View vw_dashboard_farms não disponível, usando tabela farms diretamente:', error?.message);
        ({ data, error } = await supabase.from('farms').select('*'));
      }

      if (data) {
        setFarms(data.filter(f => f.lat && f.lng).map(f => ({
          id: f.id,
          name: f.name,
          car: f.car_code,
          area: `${f.total_area_ha} ha`,
          status: f.status === 'Restricao' ? 'Vermelho' : f.status === 'Analise' ? 'Amarelo' : 'Verde',
          score: f.status === 'Restricao' ? 35 : f.status === 'Analise' ? 65 : 85,
          ndvi: 0.75,
          lat: parseFloat(f.lat),
          lng: parseFloat(f.lng),
          riskText: f.status === 'Restricao' ? 'Crítico' : f.status === 'Analise' ? 'Atenção' : 'Normal',
          city: f.city,
          state: f.state,
          producer: f.producer_name,
          geojson: f.geojson || null
        })));
      }
    };
    fetchFarms();
  }, []);

  const filteredFarms = activeFilter === 'Critico' ? farms.filter(f => f.status === 'Vermelho') 
                      : activeFilter === 'Alertas' ? farms.filter(f => f.status !== 'Verde') 
                      : farms;

  const handleFarmClick = (farm) => {
    setIsLoading(true);
    setSelectedFarm(farm);
    setIsTechMapOpen(true);
    setTimeout(() => setIsLoading(false), 800);
  };

  const openTechMap = () => {
    setIsTechMapOpen(true);
    setSidebarOpen(false);
  };

  const closePanel = () => {
    setSelectedFarm(null);
    setIsTechMapOpen(false);
  };

  const createCustomIcon = (farm, isSelected) => {
    const color = farm.status === 'Verde' ? '#00FF33' : farm.status === 'Amarelo' ? '#F59E0B' : '#EF4444';
    
    // HTML for the marker with built-in Tailwind tooltip
    const html = `
      <div class="leaflet-marker-inner" style="background-color: ${color};">
        <span class="score">${farm.score}</span>
        <div class="custom-leaflet-tooltip bg-[#001A0F] border border-[#C0C8C6]/20">
           <span class="block font-black uppercase tracking-widest mb-1 text-[#C0C8C6] whitespace-nowrap">${farm.name}</span>
           <span class="block font-bold whitespace-nowrap" style="color: ${color}">NDVI: ${farm.ndvi} • Risco: ${farm.riskText}</span>
           <div class="tooltip-arrow border-t-[#001A0F]"></div>
        </div>
      </div>
    `;

    return L.divIcon({
      html,
      className: `custom-leaflet-icon-wrapper ${isSelected ? 'active-marker' : ''}`,
      iconSize: [40, 40],
      iconAnchor: [20, 20]
    });
  };

  return (
    <div className="h-screen w-full bg-[#F8F9F8] text-[#1A3E31] font-sans flex overflow-hidden selection:bg-[#00FF33]/20">
      
      {/* SIDEBAR */}
      <aside className={`bg-[#001A0F] border-r border-[#C0C8C6]/10 flex flex-col transition-all duration-300 z-[1000] shadow-2xl ${sidebarOpen ? 'w-64' : 'w-20'}`}>
        <div className="h-20 border-b border-[#C0C8C6]/10 flex items-center justify-center px-4 relative shrink-0">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-[#001A0F] border border-[#C0C8C6]/20 rounded-full flex items-center justify-center text-[#C0C8C6] hover:text-[#00FF33] shadow-sm z-10"
          >
            {sidebarOpen ? <ChevronLeft className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          </button>
          
          <div className="flex items-center justify-center w-full overflow-hidden">
             <div className={`font-['Outfit'] leading-none tracking-tight flex items-baseline transition-all ${sidebarOpen ? 'text-5xl' : 'text-6xl'}`}>
                <span className="font-bold transition-colors text-white" style={{ fontSize: '83.4%' }}>{sidebarOpen ? 'Octa' : 'O'}</span>
                <span className="font-black text-[#00FF33]">.</span>
             </div>
          </div>
        </div>
        
        <nav className="flex-1 py-6 px-3 space-y-2 flex flex-col items-center">
          {[
            { id: 'Dashboard', icon: Activity, label: 'Dashboard' },
            { id: 'Macromapa', icon: MapIcon, label: 'Macromapa' },
            { id: 'Portfolio', icon: UserPlus, label: 'Portfólio' },
            { id: 'Auditoria', icon: Search, label: 'Auditoria' },
            { id: 'Alertas', icon: Bell, label: 'Alertas', badge: 2 },
            { id: 'Compliance', icon: ShieldCheck, label: 'Compliance' },
          ].map((item, i) => (
            <button 
              key={i} 
              onClick={() => setActiveView(item.id)}
              className={`w-full flex items-center ${sidebarOpen ? 'justify-start px-4' : 'justify-center'} py-3.5 rounded-xl text-sm font-bold transition-all uppercase tracking-widest group relative ${activeView === item.id ? 'bg-[#00FF33]/20 text-white shadow-[0_0_20px_rgba(0,255,51,0.15)] border border-[#00FF33]/50' : 'text-[#C0C8C6] hover:bg-white/10 hover:text-white'}`}
            >
              <item.icon className={`w-5 h-5 shrink-0 transition-colors ${activeView === item.id ? 'text-[#00FF33]' : 'text-[#C0C8C6] group-hover:text-white'}`} />
              {sidebarOpen && <span className="ml-3 truncate">{item.label}</span>}
              {!sidebarOpen && (
                <div className="absolute left-14 bg-[#002D1E] text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity z-50 font-black">
                  {item.label}
                </div>
              )}
              {item.badge && sidebarOpen && (
                <span className="ml-auto bg-[#EF4444]/10 text-[#EF4444] px-2 py-0.5 rounded-full text-[10px]">{item.badge}</span>
              )}
              {item.badge && !sidebarOpen && (
                 <div className="absolute top-2 right-2 w-2 h-2 bg-[#EF4444] rounded-full"></div>
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-[#C0C8C6]/10">
          <Link to="/" className={`flex items-center ${sidebarOpen ? 'justify-start px-4' : 'justify-center'} py-3 text-sm font-bold text-[#C0C8C6] hover:text-white transition-colors uppercase tracking-widest`}>
            <LogOut className="w-5 h-5 shrink-0" /> 
            {sidebarOpen && <span className="ml-3">Sair</span>}
          </Link>
        </div>
      </aside>

      {/* VIEWPORT */}
      <main className="flex-1 relative flex flex-col bg-[#F8F9F8] overflow-hidden">
        {activeView === 'Dashboard' && <CooperativeAnalytics />}
        {activeView === 'Portfolio' && <PortfolioRegistration onSelectFarm={(farm) => {
          const mapped = {
            id: farm.id,
            name: farm.name,
            car: farm.car_code,
            area: `${farm.total_area_ha} ha`,
            lat: parseFloat(farm.lat) || -12.5,
            lng: parseFloat(farm.lng) || -55.8,
            status: farm.status === 'Restricao' ? 'Vermelho' : farm.status === 'Analise' ? 'Amarelo' : 'Verde',
            score: 75,
            ndvi: 0.72,
            riskText: farm.status === 'Restricao' ? 'Crítico' : farm.status === 'Analise' ? 'Atenção' : 'Normal',
            geojson: farm.geojson
          };
          setSelectedFarm(mapped);
          setActiveView('Macromapa');
          setIsTechMapOpen(true);
        }} />}
        {activeView === 'Auditoria' && <AuditCenter />}
        {activeView === 'Alertas' && <AlertCenter />}
        {activeView === 'Compliance' && <ComplianceCenter />}
        
        {activeView === 'Macromapa' && (
          <div className="flex-1 relative flex overflow-hidden">
             <div className={`flex-1 relative transition-all duration-500 overflow-hidden ${selectedFarm ? 'mr-[32rem]' : ''}`}>
                <div className="absolute inset-0 z-0">
                  {isTechMapOpen && selectedFarm ? (
                    <div className="w-full h-full relative">
                      <PropertyTechMap farm={selectedFarm} onClose={() => setIsTechMapOpen(false)} />
                      <button onClick={() => setIsTechMapOpen(false)} className="absolute top-6 right-6 z-[2001] bg-[#001A0F]/80 backdrop-blur-md px-4 py-2 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest text-[#C0C8C6] hover:text-white transition-colors shadow-2xl flex items-center gap-2">
                         <ChevronLeft className="w-4 h-4" /> Voltar ao Macromapa
                      </button>
                    </div>
                  ) : (
                    <MapContainer center={[-12.5, -55.7]} zoom={10} className="w-full h-full" zoomControl={false}>
                      <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" maxZoom={18} attribution="Esri" />
                      <MapAutoZoom farms={filteredFarms} />
                      <MapResizeHandler selectedFarm={selectedFarm} sidebarOpen={sidebarOpen} />
                      {filteredFarms.map(farm => (
                         <Marker key={farm.id} position={[farm.lat, farm.lng]} icon={createCustomIcon(farm, selectedFarm?.id === farm.id)} eventHandlers={{ click: () => handleFarmClick(farm) }} />
                      ))}
                    </MapContainer>
                  )}
                </div>

                {!isTechMapOpen && (
                  <div className="absolute inset-0 z-[400] p-6 flex flex-col justify-between pointer-events-none">
                    <div className="flex justify-between items-start w-full pointer-events-auto">
                     <div className="flex gap-4">
                        <div className="bg-[#001A0F]/90 backdrop-blur-xl border border-[#C0C8C6]/20 p-5 rounded-3xl min-w-[220px] shadow-xl">
                           <div className="flex items-center gap-2 mb-2">
                              <Layers className="w-4 h-4 text-[#00FF33]" />
                              <span className="text-[9px] font-black text-[#C0C8C6] uppercase tracking-widest">Patrimônio Risco Aberto</span>
                           </div>
                           <span className="text-3xl font-black text-white italic tracking-tighter">R$ 1.2B</span>
                        </div>
                        <div className="bg-[#001A0F]/90 backdrop-blur-xl border border-[#C0C8C6]/20 p-5 rounded-3xl min-w-[220px] relative shadow-xl overflow-hidden">
                           <div className="absolute right-0 top-0 bottom-0 w-1.5 bg-[#EF4444]"></div>
                           <div className="flex items-center gap-2 mb-2">
                              <Activity className="w-4 h-4 text-[#EF4444]" />
                              <span className="text-[9px] font-black text-[#C0C8C6] uppercase tracking-widest">Taxa de Estresse</span>
                           </div>
                           <span className="text-3xl font-black text-[#EF4444] italic tracking-tighter">14.2%</span>
                        </div>
                     </div>

                     <div className="bg-[#001A0F]/90 backdrop-blur-xl p-2 rounded-[24px] border border-[#C0C8C6]/20 flex items-center gap-2 shadow-2xl">
                        <div className="px-5 py-2 border-r border-[#C0C8C6]/10 flex items-center gap-2">
                           <SlidersHorizontal className="w-4 h-4 text-[#C0C8C6]" />
                           <span className="text-[10px] font-black text-white uppercase tracking-widest">Filtros</span>
                        </div>
                        <div className="flex bg-white/5 rounded-xl p-1 gap-1">
                           {['Todos', 'Alertas'].map((f) => (
                              <button 
                                key={f} 
                                onClick={() => setActiveFilter(f)} 
                                className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeFilter === f ? 'bg-[#00FF33]/20 text-[#00FF33] border border-[#00FF33]/30 shadow-[0_0_15px_rgba(0,255,51,0.1)]' : 'text-[#C0C8C6] hover:text-white hover:bg-white/5'}`}
                              >
                                {f}
                              </button>
                           ))}
                        </div>
                        <div className="relative ml-2">
                           <Search className="w-4 h-4 text-[#C0C8C6] absolute left-4 top-1/2 -translate-y-1/2" />
                           <input type="text" placeholder="Buscar CAR..." className="bg-white/5 border border-[#C0C8C6]/10 rounded-xl py-2 pl-11 pr-4 text-xs font-medium text-white placeholder-[#C0C8C6]/50 focus:outline-none focus:border-[#00A31F] w-56" />
                        </div>
                     </div>
                  </div>

                  <div className="flex justify-end items-end w-full pointer-events-auto pb-6 pr-6">
                     <button onClick={() => setActiveFilter(activeFilter === 'Alertas' ? 'Todos' : 'Alertas')} className={`w-14 h-14 rounded-full flex items-center justify-center backdrop-blur-xl border transition-all duration-300 shadow-2xl ${activeFilter === 'Alertas' ? 'bg-[#00A31F] border-[#00A31F] text-white' : 'bg-[#001A0F]/95 border-[#C0C8C6]/20 text-[#C0C8C6] hover:text-[#00FF33] hover:border-[#00FF33]/50'}`}>
                        <AlertTriangle className={`w-6 h-6 ${activeFilter === 'Alertas' ? 'animate-pulse' : ''}`} />
                     </button>
                    </div>
                  </div>
                )}
             </div>

             {/* SLIDE PANELS (Ficha) */}
             <div className={`absolute top-0 right-0 h-full w-[32rem] bg-white shadow-2xl transition-transform duration-500 z-[500] border-l border-[#C0C8C6]/20 ${selectedFarm ? 'translate-x-0' : 'translate-x-full'}`}>
                {isLoading ? (
                  <div className="p-8 space-y-6 animate-pulse">
                    <div className="h-8 bg-[#1A3E31]/5 rounded-lg w-2/3"></div>
                    <div className="h-48 bg-[#1A3E31]/5 rounded-3xl"></div>
                  </div>
                ) : selectedFarm && (
                  <div className="h-full flex flex-col">
                    <div className="px-8 py-8 border-b border-[#C0C8C6]/10 flex items-start justify-between">
                       <div>
                          <h2 className="text-2xl font-black text-[#1A3E31] uppercase italic tracking-tighter mb-1">{selectedFarm.name}</h2>
                          <p className="text-[10px] font-black text-[#1A3E31]/40 font-mono uppercase tracking-widest">CAR: {selectedFarm.car} • {selectedFarm.area}</p>
                       </div>
                       <button onClick={closePanel} className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all">
                          <XOctagon className="w-5 h-5" />
                       </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-8 space-y-8">
                       <FarmInsightPanel farmId={selectedFarm.id} selectedFarm={selectedFarm} onOpenTechMap={() => setIsTechMapOpen(true)} />
                    </div>

                    <div className="p-8 border-t border-[#C0C8C6]/10 bg-white grid grid-cols-2 gap-4">
                       <button className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-[#00A31F] text-white text-[10px] font-black uppercase tracking-widest hover:bg-[#00FF33]/80 transition-all shadow-lg active:scale-95 group relative overflow-hidden">
                          <Download className="w-4 h-4" /> Laudo de Auditoria PDF
                       </button>
                       <button className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-[#1A3E31]/5 border border-[#C0C8C6]/20 text-[#1A3E31] text-[10px] font-black uppercase tracking-widest hover:bg-[#1A3E31] hover:text-white transition-all active:scale-95">
                          <Share2 className="w-4 h-4" /> Notificar Produtor
                       </button>
                    </div>
                  </div>
                )}
             </div>
          </div>
        )}
      </main>



      <style dangerouslySetInnerHTML={{__html: `
        .leaflet-container { background: #001A0F; outline: none; }
        .leaflet-div-icon { background: transparent; border: none; }
        .leaflet-marker-inner { width: 100%; height: 100%; border-radius: 9999px; display: flex; align-items: center; justify-content: center; color: white; font-weight: 900; font-size: 14px; transition: transform 0.2s; position: relative; }
        .custom-leaflet-icon-wrapper:hover .leaflet-marker-inner { transform: scale(1.15); box-shadow: 0 0 0 4px white; }
        .custom-leaflet-tooltip { position: absolute; bottom: 120%; left: 50%; transform: translateX(-50%); padding: 8px 12px; border-radius: 8px; opacity: 0; visibility: hidden; transition: opacity 0.2s; pointer-events: none; z-index: 1000; }
        .custom-leaflet-icon-wrapper:hover .custom-leaflet-tooltip { opacity: 1; visibility: visible; }
        .tooltip-arrow { position: absolute; top: 100%; left: 50%; transform: translateX(-50%); width: 0; height: 0; border-left: 6px solid transparent; border-right: 6px solid transparent; border-top: 6px solid; }
      `}} />
    </div>
  );
}
