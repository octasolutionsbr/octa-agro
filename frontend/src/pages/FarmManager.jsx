import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { MapContainer, TileLayer, FeatureGroup, Polygon } from 'react-leaflet';
import { Sprout, Plus, MapPin, Zap, LogOut, ChevronRight, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

export default function FarmManager() {
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState(null);
  const navigate = useNavigate();

  // Mock polygon for visual demo
  const mockPolygon = [
    [-15.793, -47.882],
    [-15.794, -47.882],
    [-15.794, -47.881],
    [-15.793, -47.881]
  ];

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
         navigate('/auth');
         return;
      }
      setSession(data.session);
      loadFarms(data.session.user.id);
    });
  }, [navigate]);

  async function loadFarms(userId) {
    const { data: userFarms } = await supabase.from('farms').select('*');
    // Note: Em ambiente real, RLS cuidará de trazer apenas as fazendas desse profile (producer).
    // Mas se não houver policy ativa pra producer, ele trará ou tudo ou nada.
    setFarms(userFarms || []);
    setLoading(false);
  }

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  if (loading) return (
     <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 animate-pulse">
           <Sprout className="w-10 h-10 text-emerald-500" />
           <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">Sincronizando Órbita...</p>
        </div>
     </div>
  );

  return (
    <div className="min-h-screen bg-[#020617] text-slate-300 flex flex-col md:flex-row overflow-hidden font-sans selection:bg-emerald-500/20">
      
      {/* Sidebar UI - Hacker/Terminal Theme */}
      <div className="w-full md:w-[400px] bg-[#020617] border-r border-white/5 flex flex-col h-screen z-50 shadow-2xl shadow-black">
        <header className="p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                <Sprout className="text-emerald-500 w-5 h-5"/>
             </div>
             <div>
                <h2 className="font-['Outfit'] font-black text-xl text-white tracking-tight leading-none">
                   Octa<span className="text-emerald-500">.</span>Farmer
                </h2>
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-1">Agrônomo Virtual</p>
             </div>
          </div>
          <button onClick={handleLogout} className="p-2 rounded-lg bg-white/5 hover:bg-red-500/10 hover:text-red-400 text-slate-400 border border-white/5 transition-colors">
             <LogOut className="w-4 h-4" />
          </button>
        </header>

        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar">
          {farms.length === 0 ? (
            <div className="text-center py-16 px-6 border border-dashed border-white/10 rounded-3xl bg-white/[0.01]">
              <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-6">
                 <MapPin className="w-8 h-8 text-slate-600" />
              </div>
              <p className="text-slate-400 text-sm mb-6 leading-relaxed">Nenhum perímetro rural detectado no radar do satélite.</p>
              <button className="bg-emerald-500 hover:bg-emerald-400 text-[#020617] font-black py-4 px-6 rounded-2xl w-full flex justify-center items-center gap-2 transition-all shadow-lg shadow-emerald-500/10 uppercase tracking-widest text-[10px] active:scale-[0.98]">
                <Plus className="w-4 h-4" /> Registrar Polígono
              </button>
            </div>
          ) : (
            <div className="space-y-6">
               <div className="flex items-center justify-between">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Minhas Áreas</h3>
                  <button className="text-[10px] font-black uppercase text-emerald-500 hover:text-emerald-400 flex items-center gap-1">
                     Nova Área <Plus className="w-3 h-3"/>
                  </button>
               </div>

              {farms.map((farm) => (
                 <div key={farm.id} className="p-5 border border-white/10 bg-white/5 rounded-2xl group hover:border-emerald-500/50 transition-colors cursor-pointer">
                   <div className="flex justify-between items-start mb-4">
                      <div>
                         <h3 className="font-bold text-white text-lg">{farm.name}</h3>
                         <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">{farm.city} - {farm.state}</p>
                      </div>
                      <div className="flex items-center gap-1 text-[9px] font-black tracking-widest uppercase bg-emerald-500/10 text-emerald-400 px-2 py-1 rounded-md border border-emerald-500/20">
                         <Activity className="w-3 h-3" /> Analisando
                      </div>
                   </div>
                   
                   <div className="grid grid-cols-2 gap-3 mb-4">
                      <div className="bg-[#020617] border border-white/5 p-3 rounded-xl">
                         <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1">Área Total</p>
                         <p className="text-sm text-white font-mono">{farm.total_area_ha} ha</p>
                      </div>
                      <div className="bg-[#020617] border border-white/5 p-3 rounded-xl">
                         <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1">Status CAR</p>
                         <p className="text-sm text-emerald-500 font-mono">{farm.status}</p>
                      </div>
                   </div>

                   <button className="w-full py-3 bg-white/5 hover:bg-emerald-500 hover:text-[#020617] text-slate-300 font-black text-[10px] uppercase tracking-[0.2em] rounded-xl flex items-center justify-center gap-2 transition-all">
                      Acessar Dossiê Orbital <ChevronRight className="w-4 h-4" />
                   </button>
                 </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="p-6 border-t border-white/5 bg-white/[0.02]">
           <div className="flex items-center gap-3">
              <Zap className="w-8 h-8 text-emerald-500" />
              <div>
                 <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Sentry AI Ativa</p>
                 <p className="text-[9px] text-slate-500 font-medium mt-1">Varredura de constelações em tempo real.</p>
              </div>
           </div>
        </div>
      </div>

      {/* Map Content - Immersive */}
      <div className="flex-1 relative bg-[#020617] h-screen md:h-auto z-0">
        <MapContainer 
          center={[-15.793, -47.882]} 
          zoom={15} 
          className="w-full h-full"
          zoomControl={false}
        >
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution='&copy; Octa Intelligence'
          />
          {farms.length > 0 && (
             <FeatureGroup>
               <Polygon positions={mockPolygon} color="#00FF33" weight={2} fillOpacity={0.1} />
             </FeatureGroup>
          )}
        </MapContainer>

        <div className="absolute top-6 left-6 right-6 md:right-auto md:w-auto z-[1000] pointer-events-none">
          <div className="bg-[#020617]/80 backdrop-blur-md p-4 rounded-2xl border border-white/10 text-xs text-slate-300 pointer-events-auto flex items-center gap-3 shadow-2xl">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse block"></span>
            A IA está processando imagens multiespectrais dos últimos 5 dias.
          </div>
        </div>
      </div>
    </div>
  );
}
