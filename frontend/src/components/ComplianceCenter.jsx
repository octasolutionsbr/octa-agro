import React from 'react';
import { 
  ShieldCheck, AlertTriangle, Search, 
  ArrowUpRight, Info, CheckCircle2, 
  XCircle, SlidersHorizontal, Users,
  Globe, Scale, Gavel, Settings2,
  TrendingDown, TrendingUp
} from 'lucide-react';

export default function ComplianceCenter() {
  const complianceStats = [
    { label: 'Provedores Bloqueados', value: 12, delta: '+2', status: 'Bad' },
    { label: 'Auditorias Satélite', value: 450, delta: '98%', status: 'Good' },
    { label: 'Risco CAR/APPs', value: '4.2%', delta: '-1.5%', status: 'Good' },
    { label: 'Embargos Ibama', value: 5, delta: '0', status: 'Stable' },
  ];

  const complianceTable = [
    { producer: 'Fazenda Sol Poente', score: 35, status: 'Restrição Ativa', reason: 'Lista Suja Trabalho Escravo', date: '25/Mar/2026' },
    { producer: 'Agro Esperança', score: 45, status: 'Análise Suspensiva', reason: 'Sobreposição Terra Indígena', date: '22/Mar/2026' },
    { producer: 'Vale Verde', score: 92, status: 'Regular', reason: 'Conforme Requisitos', date: '20/Mar/2026' },
    { producer: 'Sítio Novo', score: 85, status: 'Regular', reason: 'Conforme Requisitos', date: '18/Mar/2026' },
  ];

  const categories = [
    { name: 'Ambiental', icon: Globe, items: ['CAR Ativo', 'APP & RL Preservada', 'Embargos Ibama'] },
    { name: 'Social', icon: Users, items: ['Trabalho Escravo', 'Terras Indígenas', 'Comunidades Tradicionais'] },
    { name: 'Jurídico', icon: Scale, items: ['Matrícula Atualizada', 'Certidão Negativa', 'Contratos Registrados'] },
    { name: 'Fiscal', icon: Gavel, items: ['Regularidade Receita', 'CADESP Ativo', 'Nota Fiscal Produtor'] },
  ];

  return (
    <div className="h-full w-full bg-[#F8F9F8] text-[#1A3E31] font-sans p-8 overflow-y-auto custom-scrollbar animate-in fade-in ease-in-out duration-500">
      
      {/* HEADER SECTION */}
      <div className="flex justify-between items-end mb-8 gap-4">
         <div>
            <h1 className="text-2xl font-black text-[#1A3E31] uppercase italic tracking-tighter mb-2 underline decoration-[#00A31F] decoration-4 underline-offset-8">Painel de Compliance</h1>
            <p className="text-xs font-bold text-[#1A3E31]/40 uppercase tracking-widest italic flex items-center gap-2 mt-4">
               Governança Socioambiental em Tempo Real • Octa IA
            </p>
         </div>
         <div className="flex items-center gap-4 bg-white px-4 py-2 rounded-2xl border border-[#C0C8C6]/20 shadow-sm text-[10px] font-black uppercase text-[#1A3E31]/60 tracking-[0.2em] italic">
            <div className="w-2 h-2 rounded-full bg-[#00A31F] animate-pulse shadow-[0_0_8px_#00A31F]"></div>
            Integrado com Receita, Ibama e Incra
         </div>
      </div>

      {/* STATS STRIP */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
         {complianceStats.map((stat, idx) => (
            <div key={idx} className="bg-white border border-[#C0C8C6]/10 p-6 rounded-3xl shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
               <div className="flex flex-col h-full justify-between relative z-10">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#1A3E31]/30 mb-2 block">{stat.label}</span>
                  <div className="flex items-baseline gap-2">
                     <span className={`text-3xl font-black italic ${stat.status === 'Bad' ? 'text-red-500 underline decoration-red-500/30' : 'text-[#1A3E31]'}`}>{stat.value}</span>
                     <span className={`text-[10px] font-black uppercase ${stat.status === 'Good' ? 'text-[#00A31F]' : stat.status === 'Bad' ? 'text-red-500' : 'text-[#1A3E31]/30'}`}>
                        {stat.delta}
                     </span>
                  </div>
               </div>
               <div className={`absolute right-4 top-1/2 -translate-y-1/2 opacity-[0.03] scale-150 rotate-12 transition-transform group-hover:rotate-0`}>
                  <ShieldCheck className="w-16 h-16" />
               </div>
            </div>
         ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         {/* Compliance Checklist / Categories */}
         <div className="lg:col-span-1 space-y-6">
            <h3 className="text-xs font-black text-[#1A3E31] uppercase tracking-widest mb-4 flex items-center gap-2">
               <SlidersHorizontal className="w-4 h-4 text-[#00A31F]" /> Matriz de Restrições Administrativas
            </h3>
            <div className="grid grid-cols-1 gap-4">
              {categories.map((cat, i) => {
                 const Icon = cat.icon;
                 return (
                    <div key={i} className="bg-white border border-[#C0C8C6]/10 rounded-[2rem] p-6 shadow-sm hover:shadow-lg transition-all">
                       <div className="flex items-center gap-3 mb-6">
                          <div className="w-12 h-12 rounded-2xl bg-[#F8F9F8] flex items-center justify-center text-[#1A3E31] border border-[#C0C8C6]/10 group shadow-sm transition-all hover:bg-[#1A3E31] hover:text-white">
                             <Icon className="w-5 h-5" />
                          </div>
                          <h4 className="text-xs font-black text-[#1A3E31] uppercase tracking-widest italic">{cat.name}</h4>
                       </div>
                       <div className="space-y-3">
                          {cat.items.map((item, j) => (
                             <div key={j} className="flex items-center justify-between text-[11px] font-bold text-[#1A3E31]/40 bg-[#F8F9F8] p-3 rounded-xl group cursor-pointer hover:bg-white hover:shadow-lg hover:text-[#00A31F] transition-all border border-transparent hover:border-[#F1F5F9]">
                                <span>{item}</span>
                                <CheckCircle2 className="w-4 h-4 text-[#00A31F] opacity-0 group-hover:opacity-100 transition-opacity" />
                             </div>
                          ))}
                       </div>
                    </div>
                 );
              })}
            </div>
         </div>

         {/* Restrict List Table */}
         <div className="lg:col-span-2 space-y-6">
            <div className="bg-[#1A3E31] rounded-[2.5rem] p-10 shadow-xl relative overflow-hidden group mb-8">
               <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-10">
                  <div className="text-white text-center md:text-left">
                     <h2 className="text-3xl font-black italic uppercase tracking-tighter mb-2 leading-none">Bloqueio Automático Ativo</h2>
                     <p className="text-sm font-bold text-white/50 uppercase tracking-widest italic tracking-wider">Ação georreferenciada via Sentry Compliance.</p>
                  </div>
                  <button className="flex items-center gap-3 px-8 py-4 rounded-2xl bg-[#00A31F] text-white text-[10px] font-black uppercase tracking-widest shadow-2xl hover:scale-105 transition-transform active:scale-95 group">
                     Rever Configurações <Settings2 className="w-4 h-4 group-hover:rotate-180 transition-transform" />
                  </button>
               </div>
               <div className="absolute right-0 top-0 opacity-10 scale-[2] rotate-12 translate-x-1/4 -translate-y-1/4 pointer-events-none">
                  <ShieldCheck className="w-64 h-64 text-white" />
               </div>
            </div>

            <div className="bg-white border border-[#C0C8C6]/10 rounded-[2.5rem] shadow-sm overflow-hidden">
               <div className="p-8 border-b border-[#C0C8C6]/5 flex justify-between items-center">
                  <h3 className="text-sm font-black text-[#1A3E31] uppercase tracking-widest">Produtores sob Sanção/Bloqueio</h3>
                  <button className="text-xs font-black text-red-500 uppercase tracking-widest underline decoration-2 underline-offset-4">Ver Todos Bloqueados (12)</button>
               </div>
               <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                     <thead>
                        <tr className="bg-[#F8F9F8] border-b border-[#C0C8C6]/10 text-[10px] uppercase tracking-widest text-[#1A3E31]/30">
                           <th className="px-8 py-5 font-black text-left">Beneficiário Principal</th>
                           <th className="px-8 py-5 font-black text-center">Score Risk</th>
                           <th className="px-8 py-5 font-black text-left">Fato Gerador / Restrição</th>
                           <th className="px-8 py-5 font-black text-right">Análise Téc.</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F1F5F9]">
                        {complianceTable.map((row, idx) => (
                           <tr key={idx} className="hover:bg-[#F8F9F8]/50 transition-colors group">
                              <td className="px-8 py-6">
                                 <span className="block text-sm font-black text-[#1A3E31] group-hover:text-[#00A31F] transition-colors uppercase italic">{row.producer}</span>
                              </td>
                              <td className="px-8 py-6 text-center">
                                 <div className={`inline-flex items-center px-4 py-1.5 rounded-full text-xs font-black italic tracking-tighter ${row.score < 50 ? 'text-red-600 bg-red-50 border border-red-200 shadow-sm shadow-red-200/50' : 'text-[#00A31F] bg-[#00A31F]/10 border border-[#00A31F]/20'}`}>
                                    {row.score}
                                 </div>
                              </td>
                              <td className="px-8 py-6">
                                 <div className="flex items-center gap-3">
                                    {row.status !== 'Regular' ? <XCircle className="w-4 h-4 text-red-500" /> : <CheckCircle2 className="w-4 h-4 text-[#00A31F]" />}
                                    <span className={`text-[11px] font-black uppercase tracking-tight ${row.status !== 'Regular' ? 'text-red-600' : 'text-[#1A3E31]/40'}`}>{row.reason}</span>
                                 </div>
                              </td>
                              <td className="px-8 py-6 text-right">
                                 <button className="text-[#1A3E31] opacity-20 hover:opacity-100 hover:text-[#00A31F] transition-all p-3 bg-[#F8F9F8] rounded-xl border border-transparent hover:border-[#C0C8C6]/20 shadow-sm" title="Abrir Laudo Completo">
                                    <ArrowUpRight className="w-5 h-5" />
                                 </button>
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            </div>
         </div>
      </div>
    </div>
  );
}
