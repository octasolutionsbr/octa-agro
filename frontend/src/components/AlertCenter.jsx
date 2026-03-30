import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, Filter, Search, 
  MapPin, Clock, ArrowRight, Flame, 
  Droplets, ThermometerSun, Leaf,
  Navigation, CheckCircle2, MoreVertical,
  Loader2, RefreshCcw
} from 'lucide-react';
import { supabase } from '../lib/supabase';

const ICON_MAP = {
  'Hídrico': Droplets,
  'Clima': ThermometerSun,
  'Fogo': Flame,
  'Sanitário': Leaf
};

const COLOR_MAP = {
  'Hídrico': { color: 'text-blue-500', bg: 'bg-blue-50' },
  'Clima': { color: 'text-amber-500', bg: 'bg-amber-50' },
  'Fogo': { color: 'text-red-500', bg: 'bg-red-50' },
  'Sanitário': { color: 'text-[#00A31F]', bg: 'bg-[#00A31F]/10' }
};

export default function AlertCenter() {
  const [activeTab, setActiveTab] = useState('Todos');
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      // Busca alertas reais do banco, com join na fazenda para obter nome/produtor
      const { data, error } = await supabase
        .from('alerts')
        .select('*, farms(name, producer_name)')
        .order('created_at', { ascending: false });

      if (data && data.length > 0) {
        setAlerts(data.map(a => ({
          id: a.id,
          type: a.type,
          severity: a.severity,
          category: a.category,
          desc: a.description,
          date: getTimeAgo(a.created_at),
          producer: a.farms?.producer_name || 'Produtor',
          farm: a.farms?.name || 'Fazenda',
          icon: ICON_MAP[a.category] || AlertTriangle,
          ...COLOR_MAP[a.category] || { color: 'text-[#1A3E31]', bg: 'bg-[#1A3E31]/10' }
        })));
      } else {
        // Se não há alertas no banco, mostra estado vazio
        setAlerts([]);
      }
    } catch (err) {
      console.error('Erro ao buscar alertas:', err);
    }
    setLoading(false);
  };

  useEffect(() => { fetchAlerts(); }, []);

  const getTimeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `há ${mins} min`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `há ${hours}h`;
    const days = Math.floor(hours / 24);
    return `há ${days}d`;
  };

  const criticalCount = alerts.filter(a => a.severity === 'Crítica').length;
  const warningCount = alerts.filter(a => a.severity === 'Atenção').length;

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-[#F8F9F8]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 text-[#00A31F] animate-spin" />
          <span className="text-[10px] font-black text-[#1A3E31]/40 uppercase tracking-widest italic">Carregando Central de Alertas...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-[#F8F9F8] text-[#1A3E31] font-sans p-8 overflow-y-auto custom-scrollbar animate-in fade-in ease-in-out duration-500">
      
      {/* HEADER SECTION */}
      <div className="flex justify-between items-end mb-8 gap-4">
         <div>
            <h1 className="text-2xl font-black text-[#1A3E31] uppercase italic tracking-tighter mb-2 underline decoration-[#00A31F] decoration-4 underline-offset-8">Central de Alertas</h1>
            <p className="text-xs font-bold text-[#1A3E31]/40 uppercase tracking-widest italic flex items-center gap-2 mt-4">
               Monitoramento em Tempo Real via Octa AI Engine
            </p>
         </div>
         <div className="flex gap-4 items-center">
            <button onClick={fetchAlerts} className="w-10 h-10 rounded-xl bg-white border border-[#C0C8C6]/20 flex items-center justify-center text-[#1A3E31] hover:bg-[#1A3E31] hover:text-white transition-all">
               <RefreshCcw className="w-4 h-4" />
            </button>
            <div className="flex gap-4 bg-white px-6 py-4 rounded-3xl border border-[#C0C8C6]/20 shadow-sm">
               <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                  <span className="text-[10px] font-black uppercase text-red-500 italic tracking-widest">{criticalCount} Críticos</span>
               </div>
               <div className="w-px h-6 bg-[#C0C8C6]/20 mx-2"></div>
               <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                  <span className="text-[10px] font-black uppercase text-amber-500 tracking-widest">{warningCount} Atenção</span>
               </div>
            </div>
         </div>
      </div>

      {/* FILTER BAR */}
      <div className="flex flex-col md:flex-row gap-4 mb-4 items-center justify-between">
         <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-[#C0C8C6]/20 shadow-sm">
            {['Todos', 'Hídrico', 'Fogo', 'Clima', 'Sanitário'].map((tab) => (
               <button 
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-[#1A3E31] text-white shadow-lg' : 'text-[#1A3E31]/40 hover:text-[#1A3E31]'}`}
               >
                  {tab}
               </button>
            ))}
         </div>
         <div className="flex items-center gap-4">
            <button className="flex items-center gap-2 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-[#1A3E31] hover:text-[#00A31F] transition-colors">
               <CheckCircle2 className="w-4 h-4" /> Marcar todos lidos
            </button>
         </div>
      </div>

      {/* ALERT FEED */}
      {alerts.length === 0 ? (
         <div className="w-full h-64 flex flex-col items-center justify-center bg-white rounded-[2rem] border border-[#C0C8C6]/20 shadow-sm">
            <CheckCircle2 className="w-10 h-10 text-[#00A31F]/20 mb-4" />
            <p className="text-[10px] font-black text-[#1A3E31]/40 uppercase tracking-widest italic">Nenhum alerta ativo. Todas as fazendas estão em conformidade.</p>
            <p className="text-[9px] font-bold text-[#1A3E31]/20 uppercase tracking-widest mt-2">Registre fazendas e execute a varredura para gerar alertas reais.</p>
         </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         {alerts.filter(a => activeTab === 'Todos' || a.category === activeTab).map((alert, idx) => {
            const Icon = alert.icon;
            return (
               <div key={alert.id || idx} className="bg-white border border-[#C0C8C6]/20 rounded-[2.5rem] p-8 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden">
                  <div className="flex justify-between items-start mb-6">
                     <div className="flex items-center gap-5">
                        <div className={`w-16 h-16 rounded-3xl flex items-center justify-center shrink-0 border border-[#C0C8C6]/10 shadow-lg ${alert.bg}`}>
                           <Icon className={`w-7 h-7 ${alert.color}`} />
                        </div>
                        <div>
                           <div className="flex items-center gap-3 mb-1">
                              <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${alert.severity === 'Crítica' ? 'bg-red-500 text-white' : alert.severity === 'Atenção' ? 'bg-amber-100 text-amber-700' : 'bg-[#00A31F]/10 text-[#00A31F]'}`}>
                                 {alert.severity}
                              </span>
                              <span className="text-[10px] font-black text-[#1A3E31]/30 uppercase tracking-widest flex items-center gap-1">
                                 <Clock className="w-3.5 h-3.5" /> {alert.date}
                              </span>
                           </div>
                           <h2 className="text-xl font-black text-[#1A3E31] italic tracking-tighter">{alert.type}</h2>
                        </div>
                     </div>
                  </div>

                  <div className="space-y-4 mb-8">
                     <div className="bg-[#F8F9F8] p-5 rounded-2xl border border-[#C0C8C6]/10">
                        <p className="text-xs font-bold text-[#1A3E31]/60 leading-relaxed uppercase tracking-widest italic">
                           {alert.desc}
                        </p>
                     </div>
                     <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-[#1A3E31]/40">
                        <MapPin className="w-3.5 h-3.5" /> {alert.producer} • <span className="italic">{alert.farm}</span>
                     </div>
                  </div>

                  <div className="flex gap-4">
                     <button className="flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl bg-[#00A31F] text-white text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-[#1A3E31] transition-all active:scale-95 group">
                        Localizar CAR <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                     </button>
                     <button className="flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl bg-[#1A3E31]/5 text-[#1A3E31]/40 text-[10px] font-black uppercase tracking-widest hover:bg-[#1A3E31]/10 transition-all">
                        Arquivar
                     </button>
                  </div>
               </div>
            );
         })}
      </div>
      )}
    </div>
  );
}
