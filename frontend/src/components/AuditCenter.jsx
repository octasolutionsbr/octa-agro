import React, { useState } from 'react';
import { 
  FileText, Search, CheckCircle2, 
  XCircle, Clock, AlertTriangle, 
  ChevronRight, Calendar, MapPin, 
  User, ShieldCheck, Download,
  ExternalLink, ArrowLeft, MoreHorizontal,
  ClipboardCheck, HardDrive, ListFilter, Activity, Loader2
} from 'lucide-react';
import { executeFullScan } from '../lib/octaEngine';

export default function AuditCenter() {
  const [selectedAudit, setSelectedAudit] = useState(null);
  const [filter, setFilter] = useState('Pendentes');
  const [isScanning, setIsScanning] = useState(false);
  const [octaReport, setOctaReport] = useState(null);

  const handleSelectAudit = (audit) => {
    setSelectedAudit(audit);
    setOctaReport(null);
  };

  const handleRunSentry = async () => {
    setIsScanning(true);
    // Dados reais da fazenda selecionada para o scan (Mocados para compatibilidade)
    const mockFarm = { 
       id: '7bdda0d3-e2b0-482d-b064-fff74a30b426', // ID de teste existente
       name: selectedAudit.farm, 
       lat: -12.55, 
       lng: -55.72 
    };
    
    const result = await executeFullScan(mockFarm);
    setOctaReport({
       healthIndex: result.healthScore,
       verdict: result.healthScore >= 70 ? 'Fazenda em conformidade agroclimática.' : 'Alerta crítico detectado.',
       alerts: result.alerts.map(a => ({
          title: a.type,
          desc: a.description,
          severity: a.severity,
          satellite: 'NASA POWER/Octa AI'
       }))
    });
    setIsScanning(false);
  };

  const audits = [
    { 
      id: 'AUD-2026-001', 
      farm: 'Fazenda Vale Verde', 
      car: 'MT-12345-ABCD', 
      producer: 'João S. Fernandes',
      status: 'Crítico', 
      type: 'Renovação Custeio',
      date: 'há 2 horas',
      priority: 'Alta',
      compliance: { car: true, app: false, indigenous: true, embargo: true },
      area: '1.200 ha',
      city: 'Sorriso, MT'
    },
    { 
      id: 'AUD-2026-002', 
      farm: 'Agropecuária Sol', 
      car: 'GO-98765-WXYZ', 
      producer: 'Maria Oliveira',
      status: 'Análise', 
      type: 'Adesão Portfólio',
      date: 'há 5 horas',
      priority: 'Média',
      compliance: { car: true, app: true, indigenous: true, embargo: true },
      area: '850 ha',
      city: 'Rio Verde, GO'
    },
  ];

  return (
    <div className="h-full w-full bg-[#F8F9F8] flex overflow-hidden animate-in fade-in duration-700">
      
      {/* SIDEBAR: AUDIT QUEUE */}
      <aside className="w-[380px] border-r border-[#C0C8C6]/10 bg-white flex flex-col shrink-0 shadow-xl z-20">
         <div className="p-8 border-b border-[#C0C8C6]/10 shrink-0">
            <h1 className="text-xl font-black text-[#1A3E31] uppercase italic tracking-tighter mb-4">Cockpit de Auditoria</h1>
            <div className="relative">
               <Search className="w-4 h-4 text-[#1A3E31]/40 absolute left-4 top-1/2 -translate-y-1/2" />
               <input 
                  type="text" 
                  placeholder="Buscar CAR ou Produtor..." 
                  className="w-full bg-[#F8F9F8] border border-[#C0C8C6]/10 rounded-xl py-3.5 pl-11 pr-4 text-xs font-black uppercase tracking-widest text-[#1A3E31] focus:ring-1 focus:ring-[#00A31F] transition-all"
               />
            </div>
         </div>

         <div className="px-8 py-3 bg-[#F8F9F8]/50 flex items-center justify-between shrink-0">
            <div className="flex gap-6">
               {['Pendentes', 'Todos'].map(f => (
                  <button 
                    key={f} 
                    onClick={() => setFilter(f)}
                    className={`text-[10px] font-black uppercase tracking-widest pb-1 transition-all ${filter === f ? 'text-[#00A31F] border-b-2 border-[#00A31F]' : 'text-[#1A3E31]/40 hover:text-[#1A3E31]'}`}
                  >
                     {f}
                  </button>
               ))}
            </div>
            <ListFilter className="w-4 h-4 text-[#1A3E31]/40" />
         </div>

         <div className="flex-1 overflow-y-auto custom-scrollbar">
            {audits.map((audit) => (
               <button 
                  key={audit.id}
                  onClick={() => handleSelectAudit(audit)}
                  className={`w-full p-8 text-left border-b border-[#F1F5F9] transition-all hover:bg-[#F8F9F8] relative group ${selectedAudit?.id === audit.id ? 'bg-[#1A3E31] border-l-4 border-l-[#00FF33]' : ''}`}
               >
                  <div className="flex justify-between items-start mb-2">
                     <span className={`text-[9px] font-black uppercase tracking-widest ${selectedAudit?.id === audit.id ? 'text-[#00FF33]/60' : 'text-[#1A3E31]/30'}`}>{audit.id}</span>
                     <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded ${audit.priority === 'Alta' ? 'bg-red-500 text-white' : 'bg-[#F1F5F9] text-[#1A3E31]/60'}`}>
                        {audit.priority}
                     </span>
                  </div>
                  <h3 className={`text-sm font-black uppercase leading-tight mb-1 transition-colors ${selectedAudit?.id === audit.id ? 'text-white italic' : 'text-[#1A3E31]'}`}>{audit.farm}</h3>
                  <p className={`text-[10px] font-black uppercase tracking-widest mb-3 ${selectedAudit?.id === audit.id ? 'text-white/60' : 'text-[#1A3E31]/40'}`}>{audit.producer}</p>
                  
                  <div className="flex items-center justify-between mt-4">
                     <div className="flex items-center gap-2">
                        <Clock className={`w-3 h-3 ${selectedAudit?.id === audit.id ? 'text-[#00FF33]' : 'text-[#C0C8C6]'}`} />
                        <span className={`text-[9px] font-black uppercase tracking-widest ${selectedAudit?.id === audit.id ? 'text-white/40' : 'text-[#1A3E31]/30'}`}>{audit.date}</span>
                     </div>
                     <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded border transition-colors ${selectedAudit?.id === audit.id ? 'bg-white/10 border-white/20 text-white' : 'bg-white border-[#C0C8C6]/20 text-[#1A3E31]/60 shadow-sm'}`}>{audit.type}</span>
                  </div>
               </button>
            ))}
         </div>
      </aside>

      {/* MAIN WORKSPACE: THE AUDIT FILE */}
      <main className="flex-1 flex flex-col bg-[#F8F9F8] overflow-hidden relative">
         {selectedAudit ? (
            <>
               <header className="bg-white border-b border-[#C0C8C6]/10 px-12 py-8 shrink-0 flex justify-between items-center shadow-sm relative z-20">
                  <div className="flex items-center gap-8">
                     <div className="w-16 h-16 rounded-3xl bg-[#1A3E31] flex items-center justify-center text-[#00FF33] shadow-xl">
                        <ClipboardCheck className="w-8 h-8" />
                     </div>
                     <div>
                        <div className="flex items-center gap-4 mb-1">
                           <h2 className="text-2xl font-black text-[#1A3E31] uppercase italic tracking-tighter">{selectedAudit.farm}</h2>
                           <div className="bg-[#00A31F]/10 border border-[#00A31F]/20 px-3 py-1 rounded-full text-[10px] font-black text-[#00A31F] uppercase tracking-widest">Dossiê Técnico Ativo</div>
                        </div>
                        <p className="text-[10px] font-black text-[#1A3E31]/30 uppercase tracking-[0.2em] italic">Compliance Sentry • Protocolo {selectedAudit.id}</p>
                     </div>
                  </div>
                  <div className="flex gap-4">
                     <button className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#F8F9F8] border border-[#C0C8C6]/20 text-[#1A3E31] text-[10px] font-black uppercase tracking-widest hover:border-[#1A3E31] transition-all">
                        <Download className="w-4 h-4" /> Laudo Georeflexivo
                     </button>
                     <button 
                        onClick={() => setSelectedAudit(null)}
                        className="w-14 h-14 rounded-2xl bg-red-50 text-red-500 border border-red-200 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all shadow-sm active:scale-95"
                     >
                        <XCircle className="w-7 h-7" />
                     </button>
                  </div>
               </header>

               <div className="flex-1 overflow-y-auto p-12 space-y-12 custom-scrollbar">
                  
                  {/* PROPERTY DATA GRID */}
                  <div className="grid grid-cols-4 gap-6">
                     {[
                        { label: 'Produtor Titular', val: selectedAudit.producer, icon: User },
                        { label: 'Cadastro CAR', val: selectedAudit.car, icon: ShieldCheck },
                        { label: 'Biometria Área', val: selectedAudit.area, icon: MapPin },
                        { label: 'Localidade', val: selectedAudit.city, icon: Navigation }
                     ].map((item, i) => (
                        <div key={i} className="bg-white p-6 rounded-[2rem] border border-[#C0C8C6]/10 shadow-sm flex flex-col justify-between hover:shadow-lg transition-shadow">
                           <item.icon className="w-5 h-5 text-[#00A31F] mb-4" />
                           <div>
                              <span className="block text-[9px] font-black text-[#1A3E31]/30 uppercase tracking-widest mb-1 italic">{item.label}</span>
                              <span className="text-sm font-black text-[#1A3E31] uppercase tracking-tight">{item.val}</span>
                           </div>
                        </div>
                     ))}
                  </div>

                  {/* AUTOMATED COMPLIANCE VERDICT (THE OCTA ENGINE SECTION) */}
                  <div className="bg-[#1A3E31] rounded-[3rem] p-12 shadow-2xl relative overflow-hidden group">
                     <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12">
                        <div>
                           <div className="flex items-center gap-4 mb-8">
                              <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 shadow-inner">
                                 {isScanning ? <Loader2 className="w-6 h-6 text-[#00FF33] animate-spin" /> : <Activity className="w-6 h-6 text-[#00FF33]" />}
                              </div>
                              <h3 className="text-sm font-black text-white uppercase tracking-[0.3em] italic">{isScanning ? 'Octa Sentry: Digitalizando Satélites...' : octaReport ? `Score de Conformidade: ${octaReport.healthIndex}/100` : 'Processamento Geospacial IA'}</h3>
                           </div>
                           
                           {!octaReport && !isScanning && (
                             <div className="bg-white/5 p-8 rounded-3xl border border-white/10 mb-8 text-center backdrop-blur-md">
                               <p className="text-xs font-black text-white/30 uppercase tracking-[0.2em] mb-6 italic">Laudo Automatizado Não Gerado</p>
                               <button onClick={handleRunSentry} className="w-full py-5 rounded-2xl bg-[#00A31F] text-white text-[10px] font-black uppercase tracking-widest shadow-2xl hover:scale-[1.02] transition-transform active:scale-95 shadow-[#002D1E]/40">
                                  Iniciar Varredura Octa (Planet/NASA/Incra)
                               </button>
                             </div>
                           )}

                           {isScanning && (
                             <div className="bg-white/5 p-12 rounded-3xl border border-[#00FF33]/20 mb-8 text-center animate-pulse">
                               <p className="text-xs font-black text-[#00FF33] uppercase tracking-[0.3em] italic">Consultando PlanetScope & Radar Sentinel...</p>
                             </div>
                           )}

                           {octaReport && (
                             <div className="space-y-6 mb-8">
                               <div className="bg-white/5 p-8 rounded-3xl border border-white/10 backdrop-blur-sm shadow-inner">
                                 <p className="text-sm font-medium text-[#C0C8C6] leading-relaxed uppercase tracking-wide italic">
                                   {octaReport.verdict}
                                 </p>
                               </div>
                               <div className="space-y-3">
                                 {octaReport.alerts.map((al, idx) => (
                                   <div key={idx} className={`p-5 rounded-2xl border flex flex-col gap-2 transition-all hover:translate-x-1 ${al.severity === 'Crítica' || al.severity === 'Ação Premium' ? 'bg-red-500/10 border-red-500/30 text-red-200' : 'bg-amber-500/10 border-amber-500/30 text-amber-100'}`}>
                                      <div className="flex justify-between items-center">
                                        <span className="text-[10px] font-black uppercase tracking-widest opacity-60 flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-current"></div> {al.satellite}</span>
                                        <span className="text-[9px] font-black uppercase tracking-widest underline underline-offset-4">{al.title}</span>
                                      </div>
                                      <span className="text-xs font-medium leading-relaxed">{al.desc}</span>
                                   </div>
                                 ))}
                               </div>
                             </div>
                           )}
                        </div>

                        <div className="flex flex-col justify-center">
                           <h4 className="text-[10px] font-black text-white/30 uppercase tracking-[0.3em] mb-6 italic">Checklist de Conformidade Governamental</h4>
                           <div className="grid grid-cols-1 gap-4">
                              {[
                                 { label: 'Inscrição CAR Ativa', ok: selectedAudit.compliance.car },
                                 { label: 'Preservação APP/RL', ok: selectedAudit.compliance.app },
                                 { label: 'Certificação Rural (Incra)', ok: selectedAudit.compliance.indigenous },
                                 { label: 'Isenção de Embargos', ok: selectedAudit.compliance.embargo },
                              ].map((check, i) => (
                                 <div key={i} className={`p-6 rounded-2xl border flex items-center justify-between transition-all ${check.ok ? 'bg-white/5 border-white/10 opacity-40 hover:opacity-100' : 'bg-red-500/20 border-red-500/30 shadow-lg shadow-red-900/20'}`}>
                                    <span className="text-[10px] font-black text-white uppercase tracking-widest">{check.label}</span>
                                    {check.ok ? <CheckCircle2 className="w-5 h-5 text-[#00FF33]" /> : <AlertTriangle className="w-5 h-5 text-red-500 animate-pulse" />}
                                 </div>
                              ))}
                           </div>
                        </div>
                     </div>
                     <div className="absolute right-0 top-0 opacity-[0.03] scale-150 rotate-45 translate-x-1/4 -translate-y-1/4 pointer-events-none">
                        <HardDrive className="w-64 h-64 text-white" />
                     </div>
                  </div>

                  {/* ACTION SECTION */}
                  <div className="border-t border-[#C0C8C6]/10 pt-12 flex flex-col md:flex-row gap-12">
                     <div className="flex-1 bg-white border border-[#C0C8C6]/10 rounded-[3rem] p-10 shadow-sm shadow-slate-200">
                        <h4 className="text-xs font-black text-[#1A3E31] uppercase tracking-[0.2em] mb-8 flex items-center gap-3 italic">
                           <div className="w-2 h-2 bg-[#00A31F] rounded-full"></div> Conclusão do Parecer Técnico
                        </h4>
                        <div className="space-y-6">
                           <textarea className="w-full bg-[#F8F9F8] border border-[#C0C8C6]/10 rounded-2xl p-6 text-sm font-black text-[#1A3E31] placeholder:text-[#1A3E31]/20 focus:ring-1 focus:ring-[#1A3E31] transition-all uppercase tracking-widest" rows="5" placeholder="ADICIONAR NOTA DE AUDITORIA OFICIAL..."></textarea>
                           <div className="flex gap-4">
                              <button className="flex-1 flex items-center justify-center gap-3 py-5 rounded-2xl bg-[#00A31F] text-white text-[11px] font-black uppercase tracking-widest shadow-xl hover:scale-[1.02] transition-all active:scale-95">
                                 Aprovar Concessão <CheckCircle2 className="w-4 h-4" />
                              </button>
                              <button className="flex-1 flex items-center justify-center gap-3 py-5 rounded-2xl bg-white border-2 border-red-500/20 text-red-500 text-[11px] font-black uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all">
                                 Negar / Reverter <XCircle className="w-4 h-4" />
                              </button>
                           </div>
                        </div>
                     </div>
                     <div className="w-[320px] shrink-0">
                        <div className="bg-white p-8 rounded-[2.5rem] border border-[#C0C8C6]/10 shadow-sm">
                           <span className="text-[10px] font-black text-[#1A3E31]/30 uppercase tracking-widest block mb-6 italic">Arquivos e Evidências</span>
                           <div className="space-y-4">
                              {[1, 2, 3].map(i => (
                                 <div key={i} className="flex items-center gap-4 p-4 bg-[#F8F9F8] rounded-2xl group cursor-pointer hover:bg-[#1A3E31] hover:text-white transition-all border border-transparent shadow-sm hover:translate-x-2">
                                    <FileText className={`w-5 h-5 transition-colors ${i === 1 ? 'text-[#00A31F]' : 'text-[#1A3E31]/30 group-hover:text-white'}`} />
                                    <div className="flex-1 overflow-hidden">
                                       <span className="block text-[10px] font-black uppercase truncate tracking-tight">EVIDENCE_FEB_${i}.PDF</span>
                                       <span className="block text-[8px] font-bold opacity-40 uppercase tracking-widest">Satelite Imaging</span>
                                    </div>
                                    <Download className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                                 </div>
                              ))}
                           </div>
                           <button className="w-full mt-6 py-4 rounded-xl border border-dashed border-[#C0C8C6]/40 text-[#1A3E31]/30 text-[9px] font-black uppercase tracking-[0.2em] hover:bg-[#F8F9F8] transition-colors">Digitalizar Documento</button>
                        </div>
                     </div>
                  </div>

               </div>
            </>
         ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
               <div className="w-24 h-24 rounded-[2rem] bg-white flex items-center justify-center mb-10 border border-[#C0C8C6]/10 shadow-xl shadow-slate-200/50">
                  <Search className="w-10 h-10 text-[#1A3E31]/20 animate-pulse" />
               </div>
               <h2 className="text-2xl font-black text-[#1A3E31] uppercase italic tracking-tighter mb-4">Cockpit Audit Desk Octa</h2>
               <p className="max-w-sm text-[10px] font-black text-[#1A3E31]/40 uppercase tracking-[0.3em] leading-relaxed italic">
                  Aguardando seleção de dossiê na fila de triagem lateral para processamento de conformidade.
               </p>
            </div>
         )}
      </main>

    </div>
  );
}
