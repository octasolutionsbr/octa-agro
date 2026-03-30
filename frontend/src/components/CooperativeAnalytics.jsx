import React, { useState, useEffect } from 'react';
import { 
  ChevronDown, Map as MapIcon, AlertTriangle, Activity, 
  TrendingUp, TrendingDown, Layers, Search, 
  Download, MessageCircle, Info, ShieldCheck, 
  Leaf, ThermometerSun, Zap, ArrowUpRight
} from 'lucide-react';
import { 
  LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  ScatterChart, Scatter, Cell, ZAxis, ReferenceArea, ReferenceLine
} from 'recharts';
import { supabase } from '../lib/supabase';

const ScatterTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[#1A3E31] text-white p-4 rounded-xl shadow-xl text-xs font-sans border border-white border-opacity-10">
        <p className="mb-3 text-[#00FF33] font-bold text-sm">{data.name}</p>
        <div className="grid grid-cols-2 gap-4">
           <div>
              <span className="block text-[10px] text-white text-opacity-60 mb-1">Índice de Saúde</span>
              <span className={`text-lg font-bold ${data.score < 50 ? 'text-red-500' : data.score < 80 ? 'text-amber-500' : 'text-white'}`}>{data.score} de 100</span>
           </div>
           <div>
              <span className="block text-[10px] text-white text-opacity-60 mb-1">Valor Financeiro</span>
              <span className="text-lg font-bold">R$ {data.value}M</span>
           </div>
           <div className="col-span-2 border-t border-white border-opacity-10 pt-2">
              <span className="block text-[10px] text-white text-opacity-60 mb-1">Área Monitorada</span>
              <span className="text-sm font-medium text-white">{data.area} ha</span>
           </div>
        </div>
      </div>
    );
  }
  return null;
};

export default function CooperativeAnalytics() {
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    totalValue: 0,
    averageScore: 0,
    riskScatterData: [],
    tableData: []
  });

  useEffect(() => {
    const fetchData = async () => {
      const { data: farms, error } = await supabase.from('farms').select('*');
      if (farms && farms.length > 0) {
        let totalVal = 0;
        let totalScore = 0;
        const scatter = [];
        const table = [];
        
        farms.forEach(f => {
          // Fake financial valuation based on hectare parameter until we integrate the transaction module
          const v = Math.round(f.total_area_ha * 4.5) / 1000; 
          const s = f.status === 'Restricao' ? 35 : f.status === 'Analise' ? 65 : 85;
          totalVal += v;
          totalScore += s;
          
          scatter.push({
            name: f.name,
            score: s,
            value: parseFloat(v.toFixed(1)),
            area: f.total_area_ha
          });

          table.push({
            producer: f.producer_name,
            city: `${f.city}, ${f.state}`,
            rating: s,
            var: Math.floor(Math.random() * 20) - 10,  // Mocking market variation
            value: `R$ ${(v * 1000000).toLocaleString('pt-BR')}`
          });
        });

        table.sort((a, b) => b.rating - a.rating); // Sort by highest score first

        setDashboardData({
          totalValue: totalVal > 1000 ? (totalVal/1000).toFixed(2) + ' Bi' : totalVal.toFixed(1) + ' Mi',
          averageScore: Math.round(totalScore / farms.length),
          riskScatterData: scatter,
          tableData: table
        });
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  const sparklineData = [
    { value: 40 }, { value: 45 }, { value: 60 }, { value: 50 }, { value: 70 }, { value: 85 }, { value: 95 }
  ];

  const aiAlerts = [
    { type: 'Crítico', title: 'Queda de vigor vegetativo isolada', producer: 'Agropecuária Horizonte', time: 'Há 12 min', action: 'Analisar' },
    { type: 'Atenção', title: 'Possível stress hídrico marginal', producer: 'Fazenda Sol Nascente', time: 'Há 45 min', action: 'Verificar' },
    { type: 'Sucesso', title: 'Auditoria perimetral concluída', producer: 'Geral', time: 'Há 2h', action: 'Relatório' }
  ];

  if (loading) {
    return (
      <div className="h-full w-full p-6 space-y-6 animate-pulse bg-[#F8F9F8]">
         <div className="flex gap-4">
            {[1,2,3,4].map(i => <div key={i} className="flex-1 h-32 bg-white rounded-xl border border-[#C0C8C6] border-opacity-20"></div>)}
         </div>
         <div className="flex gap-4 h-[400px]">
            <div className="w-2/3 bg-white rounded-xl border border-[#C0C8C6] border-opacity-20"></div>
            <div className="w-1/3 bg-white rounded-xl border border-[#C0C8C6] border-opacity-20"></div>
         </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-[#F8F9F8] text-[#1A3E31] font-sans p-6 overflow-y-auto custom-scrollbar relative">
       
       <button className="fixed bottom-6 right-6 z-50 bg-[#1A3E31] text-white px-5 py-3 rounded-full shadow-lg flex items-center gap-2 text-sm font-medium hover:scale-105 transition-all active:scale-95 group border border-[#C0C8C6] border-opacity-20">
          <Download className="w-4 h-4 text-[#00FF33]" /> Exportar Relatório Geral
       </button>

       {/* HEADER & FILTERS */}
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
             <h1 className="text-2xl font-bold text-[#1A3E31] mb-1">Painel Central da Cooperativa</h1>
             <p className="text-sm font-medium text-[#64748B] flex items-center gap-2">
                Visão geospacial integrada de risco e conformidade
             </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
             <div className="relative group bg-white border border-[#C0C8C6] border-opacity-40 rounded-lg shadow-sm hover:border-[#C0C8C6] transition-colors">
                <select className="appearance-none bg-transparent px-4 py-2 pr-10 text-sm font-medium text-[#1A3E31] focus:outline-none cursor-pointer">
                   <option>Safra Verão 25/26</option>
                   <option>Safra Inverno 25</option>
                </select>
                <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none group-hover:text-[#1A3E31]" />
             </div>
             <div className="relative group bg-white border border-[#C0C8C6] border-opacity-40 rounded-lg shadow-sm hover:border-[#C0C8C6] transition-colors">
                <select className="appearance-none bg-transparent px-4 py-2 pr-10 text-sm font-medium text-[#1A3E31] focus:outline-none cursor-pointer">
                   <option>Visão Global</option>
                   <option>Agência Mato Grosso</option>
                   <option>Agência Goiás</option>
                </select>
                <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none group-hover:text-[#1A3E31]" />
             </div>
          </div>
       </div>

       {/* 4 KPI CARDS */}
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          
          <div className="bg-white rounded-2xl border border-[#C0C8C6] border-opacity-30 p-7 shadow-sm relative overflow-hidden flex flex-col justify-between h-36 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
               <span className="text-sm font-semibold text-[#64748B]">Valor da Carteira</span>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-[#00A31F]" style={{ backgroundColor: 'rgba(0, 163, 31, 0.1)' }}>
                   <Layers className="w-5 h-5" />
                </div>
            </div>
            <div>
               <span className="text-3xl font-bold text-[#1A3E31]">R$ {dashboardData.totalValue}</span>
               <div className="flex items-center gap-1.5 mt-2 text-[#00A31F] text-xs font-bold italic">
                  <TrendingUp className="w-3.5 h-3.5" /> +12% do ano anterior
               </div>
            </div>
          </div>

          <div className="bg-[#1A3E31] rounded-2xl border border-[#1A3E31] p-7 shadow-xl relative overflow-hidden flex flex-col justify-between h-36 text-white hover:shadow-lg transition-shadow">
              <div className="absolute bottom-0 left-0 w-full h-16 opacity-30 translate-y-1">
                 <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={sparklineData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                       <Area type="monotone" dataKey="value" stroke="#00FF33" fill="#00FF33" strokeWidth={2} isAnimationActive={false} />
                    </AreaChart>
                 </ResponsiveContainer>
              </div>
             <div className="relative z-10 flex justify-between items-start">
               <span className="text-sm font-semibold text-white text-opacity-70">Saúde da Carteira (Média)</span>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-[#00FF33]" style={{ backgroundColor: 'rgba(0, 255, 51, 0.2)' }}>
                   <Leaf className="w-5 h-5" />
                </div>
             </div>
             <div className="relative z-10">
               <span className="text-3xl font-bold text-[#00FF33]">{dashboardData.averageScore}<span className="text-sm text-white text-opacity-50 font-normal"> de 100</span></span>
               <div className="flex items-center gap-1.5 mt-2 text-white text-xs font-bold italic">
                  Nível aceitável
               </div>
             </div>
          </div>

          <div className="bg-white rounded-2xl border border-red-500 border-opacity-20 p-7 shadow-sm relative overflow-hidden flex flex-col justify-between h-36 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
               <span className="text-sm font-semibold text-[#64748B]">Patrimônio em Risco Crítico</span>
               <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center text-red-500">
                  <AlertTriangle className="w-5 h-5" />
               </div>
            </div>
            <div>
               <span className="text-3xl font-bold text-red-600">R$ 48 Mi</span>
               <div className="flex items-center gap-1.5 mt-2 text-red-500 text-xs font-bold italic">
                  <TrendingDown className="w-3.5 h-3.5" /> 4% do total
               </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#C0C8C6] border-opacity-30 p-7 shadow-sm relative overflow-hidden flex flex-col justify-between h-36 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
               <span className="text-sm font-semibold text-[#64748B]">Área Monitorada por IA</span>
               <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-[#1A3E31]">
                  <Activity className="w-5 h-5" />
               </div>
            </div>
            <div>
               <span className="text-3xl font-bold text-[#1A3E31]">450k ha</span>
               <div className="flex items-center gap-1.5 mt-2 text-[#64748B] text-xs font-bold italic">
                  +15k adicionados este mês
               </div>
            </div>
          </div>

       </div>

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6 items-start">
          
          {/* COLUNA ESQUERDA: GRAFICO E TABELA */}
          <div className="lg:col-span-2 space-y-6">
             
             {/* Grafico de Dispersao de Risco */}
             <div className="bg-white rounded-xl border border-[#C0C8C6] border-opacity-30 p-6 shadow-sm flex flex-col h-80 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-center mb-4">
                   <div>
                      <h3 className="text-base font-bold text-[#1A3E31]">Distribuição de Risco da Carteira</h3>
                      <p className="text-xs text-[#64748B]">Análise cruzada entre saúde ambiental e exposição financeira</p>
                   </div>
                   <div className="flex gap-3">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase text-red-500 tracking-wider">
                         <div className="w-2 h-2 rounded-full bg-red-500"></div> Crítico
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase text-amber-500 tracking-wider">
                         <div className="w-2 h-2 rounded-full bg-amber-500"></div> Alerta
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase text-[#00A31F] tracking-wider">
                         <div className="w-2 h-2 rounded-full bg-[#00A31F]"></div> Normal
                      </div>
                   </div>
                </div>
                 <div className="flex-1 w-full relative">
                   <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 0 }}>
                         <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                         <XAxis type="number" dataKey="score" name="Saúde" domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                         <YAxis type="number" dataKey="value" name="Valor" domain={[0, 'auto']} tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                         <ZAxis type="number" dataKey="area" range={[100, 1500]} name="Área" />
                         <RechartsTooltip content={<ScatterTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                         <ReferenceLine x={50} stroke="#EF4444" strokeOpacity={0.5} strokeDasharray="3 3" />
                         
                         <Scatter data={dashboardData.riskScatterData} shape="circle">
                            {dashboardData.riskScatterData.map((entry, index) => (
                               <Cell 
                                  key={`cell-${index}`} 
                                  fill={entry.score < 50 ? '#EF4444' : entry.score < 80 ? '#F59E0B' : '#00A31F'} 
                                  opacity={0.8}
                               />
                            ))}
                         </Scatter>
                      </ScatterChart>
                   </ResponsiveContainer>
                </div>
                <div className="mt-2 flex justify-between items-center text-[10px] font-bold text-[#94A3B8] uppercase tracking-widest border-t border-[#F1F5F9] pt-2">
                   <span>Zona de Risco Crítico</span>
                   <span className="flex-1 border-b border-dashed border-[#E2E8F0] mx-4 h-0"></span>
                   <span>Zona de Segurança</span>
                </div>
             </div>

             {/* TABELA DETALHADA */}
             <div className="bg-white rounded-xl border border-[#C0C8C6] border-opacity-30 shadow-sm overflow-hidden min-h-[440px]">
                <div className="p-5 border-b border-[#F1F5F9] flex justify-between items-center bg-white">
                   <h3 className="text-base font-bold text-[#1A3E31]">Análise Detalhada da Carteira</h3>
                   <button className="text-xs font-bold text-[#00A31F] hover:text-[#1A3E31] transition-colors uppercase tracking-widest">Ficha Completa</button>
                </div>
                <div className="overflow-x-auto">
                   <table className="w-full text-left border-collapse">
                      <thead>
                         <tr className="bg-[#F8F9F8] border-b border-[#F1F5F9] text-[10px] font-bold uppercase tracking-widest text-[#64748B]">
                            <th className="p-4 pl-6">Produtor e Localidade</th>
                            <th className="p-4">Exposição</th>
                            <th className="p-4">Índice Ambiental</th>
                            <th className="p-4 text-right pr-6">Ação</th>
                         </tr>
                      </thead>
                      <tbody className="text-sm text-[#1A3E31]">
                         {dashboardData.tableData.map((row, idx) => (
                            <tr key={idx} className="border-b border-[#F1F5F9] hover:bg-[#F8F9F8] transition-colors group">
                               <td className="p-4 pl-6">
                                  <span className="block font-bold text-xs uppercase tracking-tight group-hover:text-[#00A31F] transition-colors">{row.producer}</span>
                                  <span className="block text-[10px] text-[#94A3B8] font-medium leading-none mt-1">{row.city}</span>
                               </td>
                               <td className="p-4">
                                  <span className="font-bold text-xs">{row.value}</span>
                               </td>
                               <td className="p-4 w-[240px]">
                                  <div className="flex flex-col gap-1 w-full">
                                     <div className="flex justify-between items-center">
                                        <span className="font-bold text-xs italic">{row.rating}<span className="text-[10px] not-italic opacity-40"> de 100</span></span>
                                        <span className={`text-[10px] font-bold ${row.var > 0 ? 'text-[#00A31F]' : 'text-red-500'}`}>{row.var > 0 ? `+${row.var}` : row.var}%</span>
                                     </div>
                                     <div className="w-full h-1.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                                        <div className={`h-full rounded-full ${row.rating > 80 ? 'bg-[#00A31F]' : row.rating > 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${row.rating}%` }}></div>
                                     </div>
                                  </div>
                               </td>
                               <td className="p-4 text-right pr-6">
                                  <button className="px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-[10px] font-bold uppercase tracking-widest hover:bg-[#1A3E31] hover:text-white transition-all shadow-sm">
                                     Revisar
                                  </button>
                               </td>
                            </tr>
                         ))}
                         {dashboardData.tableData.length === 0 && (
                            <tr>
                               <td colSpan="4" className="text-center py-6 text-[#1A3E31]/40 text-sm font-bold italic">Sem propriedades cadastradas.</td>
                            </tr>
                         )}
                      </tbody>
                   </table>
                </div>
             </div>
          </div>

          {/* COLUNA DIREITA: ALERTAS (1/3) */}
          <div className="lg:col-span-1 h-full">
             <div className="bg-white rounded-xl border border-[#C0C8C6] border-opacity-30 p-6 shadow-sm flex flex-col h-full sticky top-0">
                <div className="flex justify-between items-center mb-5 pb-4 border-b border-[#F1F5F9]">
                   <div>
                      <h3 className="text-base font-bold text-[#1A3E31]">Monitoramento IA</h3>
                      <span className="text-xs text-[#64748B] mt-0.5 block italic">Reports Octa Sentry</span>
                   </div>
                   <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center border border-green-100">
                      <Activity className="w-4 h-4 text-green-600 animate-pulse" />
                   </div>
                </div>
                
                <div className="flex-1 space-y-3 overflow-y-auto custom-scrollbar pr-1">
                   {aiAlerts.map((al, i) => (
                      <div key={i} className="p-4 rounded-lg border border-[#F1F5F9] bg-white hover:bg-white hover:border-[#E2E8F0] hover:shadow-md transition-all cursor-pointer group">
                         <div className="flex justify-between items-center mb-2">
                            <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded flex items-center gap-1 ${al.type === 'Crítico' ? 'bg-red-50 text-red-600' : al.type === 'Atenção' ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'}`}>
                              <div className={`w-1 h-1 rounded-full ${al.type === 'Crítico' ? 'bg-red-500' : al.type === 'Atenção' ? 'bg-amber-500' : 'bg-green-500'}`}></div>
                              {al.type}
                            </span>
                            <span className="text-[10px] font-medium text-[#94A3B8]">{al.time}</span>
                         </div>
                         <p className="text-sm font-bold text-[#1A3E31] leading-tight mb-1">{al.title}</p>
                         <p className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider mb-3">{al.producer}</p>
                         <button className="w-full text-[10px] font-bold uppercase tracking-widest text-[#00A31F] group-hover:text-[#1A3E31] transition-colors flex items-center justify-between border-t border-[#F1F5F9] pt-3">
                            {al.action} <ArrowUpRight className="w-3.5 h-3.5" />
                         </button>
                      </div>
                   ))}
                </div>
                <button className="w-full mt-6 py-3 border border-dashed border-[#E2E8F0] rounded-xl text-[10px] font-bold uppercase tracking-widest text-[#64748B] hover:bg-[#F8F9F8] hover:text-[#1A3E31] transition-all">
                   Histórico Completo
                </button>
             </div>
          </div>
        </div>
     </div>
  );
}
