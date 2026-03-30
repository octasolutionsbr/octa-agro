import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as Lucide from 'lucide-react';

const PillarCard = ({ icon: Icon, title, desc }) => (
  <div className="p-8 rounded-[32px] bg-[#ECFDF5] border border-[#10B981]/10 flex flex-col items-start transition-all hover:shadow-xl hover:shadow-[#10B981]/5 group">
    <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
      {Icon && <Icon className="w-7 h-7 text-[#064E3B]" strokeWidth={1.5} />}
    </div>
    <h3 className="text-xl font-bold text-[#1E293B] mb-3 leading-tight">{title}</h3>
    <p className="text-sm text-slate-600 font-medium leading-relaxed">{desc}</p>
  </div>
);

export default function CreditCooperativeLanding() {
  const [reportVisible, setReportVisible] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setReportVisible(prev => !prev);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const stylesString = `
      @keyframes scan {
        0% { transform: translateY(0); opacity: 0; }
        10% { opacity: 1; }
        90% { opacity: 1; }
        100% { transform: translateY(600px); opacity: 0; }
      }
      .animate-scan {
        animation: scan 4s linear infinite;
      }
      @keyframes spin-slow {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      .animate-spin-slow {
        animation: spin-slow 8s linear infinite;
      }
    `;
    const styleSheet = document.createElement("style");
    styleSheet.innerText = stylesString;
    document.head.appendChild(styleSheet);
    return () => {
      if (document.head.contains(styleSheet)) {
        document.head.removeChild(styleSheet);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#1E293B] font-sans selection:bg-[#10B981]/20 overflow-x-hidden scroll-smooth">
      
      {/* Premium Light Header */}
      <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-xl border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-[#064E3B] flex items-center justify-center shadow-lg shadow-[#064E3B]/20">
              <Lucide.ShieldCheck className="w-5 h-5 text-white" />
            </div>
          <div className="flex items-center gap-3">
            <div className="font-['Outfit'] leading-none tracking-tight flex items-baseline text-2xl">
              <span className="font-bold transition-colors text-[#002D1E]" style={{ fontSize: '83.4%' }}>Octa</span>
              <span className="font-black text-[#00FF33]">.</span>
            </div>
            <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full lowercase tracking-tight font-bold italic">institucional</span>
          </div>
          </Link>
          
          <nav className="hidden lg:flex items-center gap-10">
            {['Infraestrutura', 'Pilares', 'IA-Octa', 'Contato'].map(item => (
              <a key={item} href={`#${item.toLowerCase()}`} className="text-[11px] font-bold text-[#1E293B]/70 uppercase tracking-widest hover:text-[#064E3B] transition-colors relative group">
                {item}
                <span className="absolute -bottom-1 left-0 w-0 h-[2px] bg-[#10B981] transition-all group-hover:w-full"></span>
              </a>
            ))}
          </nav>

          <Link to="/cooperativas/auth" className="px-6 py-3 bg-[#064E3B] text-white font-bold text-[11px] rounded-xl transition-all uppercase tracking-widest shadow-xl shadow-[#064E3B]/10 hover:bg-[#08634b] hover:-translate-y-0.5 active:scale-95">
            Acesso Restrito
          </Link>
        </div>
      </header>

      <main>
        {/* HERO SECTION - The Risk War Room */}
        <section id="infraestrutura" className="relative h-screen flex items-center px-6 overflow-hidden bg-white">
          <div className="absolute inset-0 z-0">
             <div className="absolute top-0 right-0 w-1/2 h-full bg-[#ECFDF5]/30 skew-x-[-12deg] translate-x-1/4"></div>
             <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:32px_32px] opacity-40"></div>
          </div>

          <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 items-center relative z-10 pt-12">
            <div className="space-y-10">
              <div className="inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-white border border-slate-100 shadow-sm text-[#064E3B] text-[10px] font-black tracking-[0.2em] uppercase">
                <Lucide.Activity className="w-3 h-3 text-[#10B981]" /> Risk Infrastructure v4.0
              </div>
              
              <h1 className="text-3xl md:text-5xl lg:text-[4.2rem] font-black text-[#1E293B] leading-[0.95] tracking-tighter uppercase italic">
                Governança <br/>
                <span className="text-[#064E3B]">Total em Risco</span> <br/>
                Agrícola.
              </h1>
              
              <p className="text-lg md:text-2xl text-slate-600 font-medium leading-relaxed max-w-xl italic">
                Reduza custos operacionais de fiscalização e proteja sua carteira com monitoramento orbital de alta precisão.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-6">
                <Link to="/cooperativas/auth" className="px-12 py-5 bg-[#10B981] text-white font-black text-sm rounded-2xl flex items-center justify-center gap-4 shadow-3xl shadow-[#10B981]/30 hover:bg-[#0eab76] transition-all uppercase tracking-widest italic group">
                  Agendar Demonstração Técnico <Lucide.ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
                </Link>
                <div className="flex flex-col justify-center">
                  <span className="text-[10px] font-black text-[#064E3B] uppercase tracking-widest mb-1">Status do Sistema</span>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-[12px] font-bold text-slate-500 uppercase tracking-tighter">Rede Orbital Ativa: 100%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative flex justify-center lg:justify-end h-full max-h-[75vh]">
               <div className="absolute -inset-10 bg-[#10B981]/10 blur-[120px] rounded-full opacity-60"></div>
               <div className="relative w-full max-w-2xl bg-white rounded-[40px] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.15)] border border-slate-100 overflow-hidden flex flex-col group hover:shadow-[0_60px_120px_-20px_rgba(16,185,129,0.1)] transition-all duration-700">
                  <div className="h-14 bg-slate-50 border-b border-slate-100 flex items-center px-8 gap-4">
                     <div className="flex gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-[#ff5f57]"></div>
                        <div className="w-3 h-3 rounded-full bg-[#febc2e]"></div>
                        <div className="w-3 h-3 rounded-full bg-[#28c840]"></div>
                     </div>
                     <div className="flex-1 bg-white rounded-xl border border-slate-200 h-8 flex items-center px-4 gap-3">
                        <Lucide.Lock className="w-3 h-3 text-slate-300" />
                        <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest">coop-panel.octa.farm/auditoria-ativa</span>
                     </div>
                  </div>
                  <div className="relative flex-1 bg-white overflow-hidden p-1">
                     <img 
                       src="/images/satellite_hero_river.jpg" 
                       className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105 shadow-inner" 
                       alt="Orbital Real-Color Feed" 
                     />
                     <div className="absolute inset-0 p-8 flex flex-col justify-between z-20">
                        <div className="flex justify-between items-start">
                           <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-white shadow-xl max-w-[180px]">
                              <div className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Área Monitorada</div>
                              <div className="text-xl font-black text-[#1E293B] italic">12.482,5 ha</div>
                           </div>
                           <div className="bg-[#10B981] p-3 rounded-xl shadow-lg shadow-emerald-500/30 flex items-center gap-2">
                              <Lucide.Radar className="w-4 h-4 text-white animate-spin-slow" />
                              <span className="text-[9px] font-black text-white uppercase tracking-widest">Scanning Local</span>
                           </div>
                        </div>
                     </div>
                     <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#10B981] to-transparent shadow-[0_0_20px_#10B981] z-30 animate-scan"></div>
                  </div>
               </div>
            </div>
          </div>
        </section>

        {/* 3 PILLARS SECTION */}
        <section id="pilares" className="py-24 px-6 bg-white">
          <div className="max-w-7xl mx-auto text-center md:text-left">
            <div className="max-w-3xl mb-20">
               <h2 className="text-sm font-black text-[#10B981] uppercase tracking-[0.4em] mb-4">Eficiência Máxima</h2>
               <h3 className="text-4xl md:text-5xl font-bold text-[#1E293B] leading-tight italic">A infraestrutura definitiva para sua diretoria de crédito.</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <PillarCard icon={Lucide.Search} title="Auditoria Remota" desc="Fiscalização de 100% da carteira sem sair da agência." />
              <PillarCard icon={Lucide.AlertCircle} title="Detecção de Sinistros" desc="Alertas automáticos de estresse térmico ou hídrico." />
              <PillarCard icon={Lucide.Leaf} title="Compliance Ambiental" desc="Verificação automática instantânea de regularidade." />
            </div>
          </div>
        </section>

        {/* IA SENTRY DEMO SECTION */}
        <section id="ia-octa" className="py-24 px-6 bg-[#F8FAFC]">
           <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
              <div className="space-y-8">
                 <h2 className="text-sm font-black text-[#10B981] uppercase tracking-[0.4em]">Deep Intelligence</h2>
                 <h3 className="text-4xl md:text-5xl font-bold text-[#1E293B] italic leading-tight">Laudos que decidem. Automatizados pela IA Octa.</h3>
                 <p className="text-lg text-slate-600 font-medium leading-relaxed">Nossa IA lê o solo e transforma pixels em dados fiscais.</p>
                 <ul className="space-y-4">
                    {["Redução de 72% no tempo", "Eliminação de erros", "Monitoramento retroativo"].map((item, i) => (
                      <li key={i} className="flex items-center gap-3 text-sm font-bold text-[#1E293B] uppercase tracking-tighter">
                         <Lucide.Check className="text-[#10B981] w-5 h-5 bg-[#ECFDF5] rounded-full p-1" /> {item}
                      </li>
                    ))}
                 </ul>
              </div>
              <div className="relative h-[500px]">
                 <div className={`absolute inset-0 transition-opacity duration-1000 ${reportVisible ? 'opacity-0' : 'opacity-100'}`}>
                    <img src="/images/satellite_natural.jpg" className="w-full h-full object-cover rounded-[40px] shadow-3xl" alt="Satellite Natural" />
                 </div>
                 <div className={`absolute inset-0 transition-all duration-1000 ${reportVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                    <div className="w-full h-full bg-white rounded-[40px] shadow-3xl p-12 flex flex-col border border-slate-100">
                       <h4 className="font-black text-[12px] uppercase mb-4">Laudo Técnico IA</h4>
                       <div className="flex-1 bg-slate-50 rounded-2xl p-6 italic mb-4 text-[#1E293B]">"Safra vigorosa. Risco Baixo."</div>
                       <Lucide.ShieldCheck className="text-[#10B981] w-8 h-8 self-end" />
                    </div>
                 </div>
              </div>
           </div>
        </section>

        {/* FINAL CTA */}
        <section id="contato" className="py-32 px-6 text-center bg-white border-t border-slate-100">
           <div className="max-w-4xl mx-auto space-y-12">
              <h2 className="text-4xl md:text-6xl font-bold text-[#1E293B] italic">Proteja sua carteira.</h2>
              <Link to="/cooperativas/auth" className="inline-block px-12 py-5 bg-[#064E3B] text-white font-black text-xl rounded-2xl shadow-2xl hover:bg-[#08634b] transition-all uppercase tracking-widest italic">SOLICITAR PROPOSTA</Link>
           </div>
        </section>
      </main>

      <footer className="bg-[#F8FAFC] border-t border-slate-200 pt-24 pb-12 px-6">
         <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-16">
            <div className="lg:col-span-2 space-y-10">
               <div className="flex items-center gap-3">
                  <div className="font-['Outfit'] leading-none tracking-tight flex items-baseline text-2xl">
                    <span className="font-bold transition-colors text-[#002D1E]" style={{ fontSize: '83.4%' }}>Octa</span>
                    <span className="font-black text-[#00FF33]">.</span>
                  </div>
               </div>
               <p className="text-slate-500 text-sm italic">Monitoramento orbital de ativos agrícolas.</p>
               <div className="flex gap-4">
                  {[
                    { iconName: 'Linkedin', label: 'Linkedin' },
                    { iconName: 'ExternalLink', label: 'White Papers' },
                    { iconName: 'Mail', label: 'Contato' }
                  ].map((item, i) => {
                    const IconComp = Lucide[item.iconName] || Lucide.HelpCircle;
                    return (
                      <a key={i} href="#" className="w-11 h-11 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-[#10B981] transition-all shadow-sm">
                        <IconComp size={18} />
                      </a>
                    );
                  })}
               </div>
            </div>
            {/* Simple Menu Columns */}
            {[
              { title: 'Soluções', links: ['Crédito Rural', 'Seguro Agrícola'] },
              { title: 'Tecnologia', links: ['Infra Orbital', 'IA Octa Pro'] },
              { title: 'Corporativo', links: ['O Grupo', 'Investidores'] },
              { title: 'Suporte', links: ['Docs Técnicos', 'SLA Serviço'] }
            ].map((col, i) => (
              <div key={i}>
                <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-8">{col.title}</h5>
                <ul className="space-y-4 text-[11px] font-black uppercase tracking-widest italic">
                  {col.links.map(link => <li key={link}><a href="#" className="hover:text-[#10B981]">{link}</a></li>)}
                </ul>
              </div>
            ))}
         </div>
         <div className="mt-24 pt-10 border-t border-slate-200 text-center text-[9px] font-black uppercase tracking-widest text-slate-400">
           © 2026 Octa Financial division.
         </div>
      </footer>
    </div>
  );
}
