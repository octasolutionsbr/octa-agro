import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as Lucide from 'lucide-react';

function ComparisonSlider({ natural, ndvi }) {
  const [sliderPos, setSliderPos] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef(null);

  const handleInteract = (clientX) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setSliderPos(x);
  };

  useEffect(() => {
    const onMouseMove = (e) => handleInteract(e.clientX);
    const onTouchMove = (e) => handleInteract(e.touches[0].clientX);
    const onMouseUp = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('mousemove', onMouseMove, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: true });
      window.addEventListener('mouseup', onMouseUp);
      window.addEventListener('touchend', onMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchend', onMouseUp);
    };
  }, [isDragging]);

  return (
    <div className="flex flex-col gap-4 w-full max-w-5xl mx-auto px-4 md:px-0">
      <div
        ref={containerRef}
        className="relative w-full aspect-video h-[350px] md:h-[450px] lg:h-[550px] overflow-hidden rounded-[40px] border border-texto-sec/20 bg-slate-900 shadow-3xl select-none"
      >
        <img src={natural} className="absolute inset-0 w-full h-full object-cover" alt="Vista Natural" loading="lazy" />
        <div
          className="absolute inset-0 z-10 w-full h-full pointer-events-none"
          style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
        >
          <img src={ndvi} className="w-full h-full object-cover" alt="Vista NDVI" loading="lazy" />
        </div>

        <div
          className="absolute inset-y-0 z-20 w-1 bg-white shadow-[0_0_30px_rgba(255,255,255,1)] cursor-ew-resize flex items-center justify-center"
          style={{ left: `${sliderPos}%` }}
          onMouseDown={(e) => { e.preventDefault(); setIsDragging(true); }}
          onTouchStart={() => setIsDragging(true)}
        >
          <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-2xl border-4 border-emerald-500 hover:scale-110 active:scale-90 transition-transform ring-8 ring-white/10">
            <Lucide.GripVertical className="w-5 h-5 text-gelo" />
          </div>
        </div>
      </div>
    </div>
  );
}

const FAQItem = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className={`transition-all duration-500 rounded-3xl border ${isOpen ? 'bg-white/[0.07] border-emerald-500/30 shadow-2xl shadow-emerald-500/10' : 'bg-white/[0.03] border-texto-sec/20 hover:border-texto-sec/30'} mb-4 overflow-hidden group`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center text-left p-6 md:p-8"
      >
        <span className="text-base md:text-xl font-black text-texto-main italic transition-colors group-hover:text-octa uppercase tracking-tighter max-w-[85%] leading-tight">{question}</span>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-500 ${isOpen ? 'bg-cta text-black rotate-180' : 'bg-white/5 text-octa'}`}>
          <Lucide.ChevronDown className="w-5 h-5" />
        </div>
      </button>
      <div className={`transition-all duration-700 ease-in-out px-6 md:px-8 overflow-hidden ${isOpen ? 'max-h-80 pb-8 opacity-100' : 'max-h-0 opacity-0'}`}>
        <p className="text-sm md:text-base text-texto-sec font-medium leading-relaxed border-t border-texto-sec/20 pt-6 italic">
          {answer}
        </p>
      </div>
    </div>
  );
};

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const scrollContainerRef = useRef(null);

  useEffect(() => {
    const handleScroll = (e) => {
      setScrolled(e.target.scrollTop > 50);
    };
    const current = scrollContainerRef.current;
    if (current) current.addEventListener('scroll', handleScroll);
    return () => current?.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div
      ref={scrollContainerRef}
      className="h-screen bg-fundo text-texto-main font-sans selection:bg-cta/30 overflow-y-auto overflow-x-hidden  scroll-smooth scroll-pt-20"
    >

      {/* Redesigned Floating Header */}
      <header className={`fixed top-0 w-full z-50 transition-all duration-500 ease-in-out flex justify-center px-6 ${scrolled ? 'py-4' : 'py-4'}`}>
        <div className={`w-full max-w-7xl h-16 flex items-center justify-between px-8 rounded-2xl transition-all duration-700 ${scrolled ? 'bg-imperial/90 backdrop-blur-2xl border border-texto-sec/30 shadow-3xl' : 'bg-transparent border-transparent'}`}>
          <div className="flex items-center gap-3 cursor-pointer group">
            <div className="font-['Outfit'] leading-none tracking-tight flex items-baseline text-4xl">
              <span className={`font-bold transition-all duration-500 ${scrolled ? 'text-gelo' : 'text-gelo drop-shadow-md'}`} style={{ fontSize: '83.4%' }}>Octa</span>
              <span className="font-black text-octa">.</span>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-10">
            {['Início', 'Recursos', 'Fluxo', 'Planos', 'Institucional'].map(item => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                className={`text-[10px] font-black tracking-[0.25em] transition-all duration-500 uppercase hover:text-octa relative group/nav ${scrolled ? 'text-gelo' : 'text-gelo drop-shadow-md'}`}
              >
                {item}
                <span className="absolute -bottom-1 left-0 w-0 h-[2px] bg-cta transition-all duration-300 group-hover/nav:w-full"></span>
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <Link to="/auth" className={`text-[10px] font-black uppercase tracking-widest px-4 py-2 transition-all duration-500 hover:text-octa ${scrolled ? 'text-gelo' : 'text-gelo drop-shadow-md'}`}>
              Entrar
            </Link>
            <Link to="/auth?register=true" className={`px-6 py-3 bg-cta hover:bg-cta-hover text-gelo font-black text-[10px] rounded-xl transition-all uppercase tracking-widest shadow-xl shadow-emerald-500/20 active:scale-95 ${scrolled ? 'scale-100 opacity-100' : 'scale-105 shadow-emerald-500/40'}`}>
              Começar Agora
            </Link>
          </div>
        </div>
      </header>

      <main className="w-full">
        {/* HERO SECTION */}
        <section id="início" className="relative h-screen flex items-center overflow-hidden  px-6 pt-20 pb-12">
          <div className="absolute inset-0 z-0">
            {/* Gradiente que funde com a imagem (Imperial e Verde Escuro) ao invés de Branco */}
            {/* Gradiente refinado: escurece apenas a esquerda para texto, preserva a direita (foco da imagem) */}
            <div className="absolute inset-0 bg-gradient-to-r from-imperial/95 via-imperial/40 to-transparent z-10 w-full md:w-[65%]"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-imperial/30 via-transparent to-transparent z-10 opacity-60"></div>

            {/* Remastered Image Layer com blend mode para profundidade */}
            <div className="absolute inset-0 w-full h-full mix-blend-overlay opacity-30 z-20 pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>

            <img
              src="/images/hero_v6.jpg"
              alt="Background"
              className="absolute inset-0 w-full h-full object-cover object-[right_center] animate-in fade-in duration-1000 brightness-90 contrast-110 saturate-[1.2]"
            />
          </div>

          <div className="relative z-20 max-w-7xl mx-auto w-full flex justify-start h-full items-center">
            <div className="max-w-4xl text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cta/10 border border-emerald-500/20 text-octa text-[9px] font-black tracking-[0.3em] uppercase mb-4 shadow-sm backdrop-blur-sm">
                A Revolução da Agricultura Preditiva
              </div>

              <h1 className="text-3xl md:text-5xl lg:text-[5.5rem] font-black text-gelo leading-[1.05] tracking-tighter mb-4 uppercase italic max-w-5xl drop-shadow-2xl">
                A inteligência que <br className="hidden md:block" />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cta to-octa">
                  antecipa sua colheita.
                </span>
              </h1>

              <p className="text-lg md:text-xl text-gelo/90 lg:max-w-xl mb-6 font-medium leading-relaxed opacity-95">
                Elimine a incerteza e proteja sua margem com monitoramento orbital de ultra-resolução.
                Receba laudos de IA que detectam anomalias no talhão antes que o prejuízo apareça.
                <span className="text-octa font-bold"> Octa: Tecnologia que o solo não consegue esconder.</span>
              </p>

              <div className="flex flex-col sm:flex-row justify-start gap-6">
                <Link to="/auth?register=true" className="px-12 py-5 bg-cta text-gelo font-extrabold text-lg rounded-2xl flex items-center justify-center gap-4 hover:scale-[1.05] transition-all shadow-3xl shadow-emerald-500/40 uppercase italic tracking-tighter">
                  Ativar Octa <Lucide.ArrowRight className="w-6 h-6" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* VALUE PROP SECTION (Bento Grid) */}
        <section id="recursos" className="relative py-24 px-6 bg-fundo overflow-hidden">
          <div className="max-w-7xl mx-auto w-full">
            <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-8">
              <div className="max-w-2xl">
                <h2 className="text-sm font-black text-octa tracking-[0.4em] uppercase mb-4 italic">Capacidades Técnicas</h2>
                <h3 className="text-4xl md:text-6xl font-extrabold text-texto-main tracking-tighter uppercase italic leading-[0.9]">
                  Engenharia de <br /> <span className="text-octa">Alta Precisão.</span>
                </h3>
              </div>
              <p className="text-sm text-texto-sec font-medium max-w-sm border-l-2 border-cta pl-6">
                Fundimos inteligência artificial com varredura orbital multiespectral para entregar o controle total da sua safra.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {/* Feature 1 (Double Width) */}
              <div className="md:col-span-2 bg-imperial/5 p-10 rounded-[48px] border border-texto-sec/10 group hover:border-cta/30 transition-all flex flex-col justify-between h-[380px] relative overflow-hidden">
                <div className="relative z-10">
                  <div className="w-14 h-14 rounded-2xl bg-cta/10 flex items-center justify-center mb-8 border border-cta/20 shadow-inner group-hover:scale-110 transition-transform">
                    <Lucide.CloudSun className="w-7 h-7 text-cta" />
                  </div>
                  <h4 className="text-2xl font-black text-texto-main italic uppercase tracking-tighter mb-4">Visão Atmosférica <br/> Independente</h4>
                  <p className="text-sm text-texto-sec font-medium leading-relaxed max-w-sm">Fusão de sensores SAR e Ópticos que ignoram 100% da cobertura de nuvens e névoa matinal.</p>
                </div>
                <div className="absolute top-10 right-[-30px] opacity-10 group-hover:opacity-20 transition-opacity">
                  <Lucide.CloudMoon size={280} className="text-cta" />
                </div>
              </div>

              {/* Feature 2 */}
              <div className="bg-imperial p-10 rounded-[48px] border border-cta/20 group hover:bg-imperial/90 transition-all flex flex-col h-[380px] text-gelo">
                  <div className="w-14 h-14 rounded-2xl bg-gelo/10 flex items-center justify-center mb-8 border border-gelo/10 shadow-inner">
                    <Lucide.Zap className="w-7 h-7 text-octa" />
                  </div>
                  <h4 className="text-2xl font-black italic uppercase tracking-tighter mb-4">Relatórios <br/> Proativos</h4>
                  <p className="text-sm text-gelo/60 font-medium leading-relaxed">Alertas determinísticos via WhatsApp. Nossa IA avisa o problema antes que você perceba no campo.</p>
              </div>

              {/* Feature 3 */}
              <div className="bg-fundo p-10 rounded-[48px] border border-texto-sec/20 group hover:shadow-2xl transition-all flex flex-col h-[380px]">
                  <div className="w-14 h-14 rounded-2xl bg-cta/10 flex items-center justify-center mb-8 border border-cta/20 shadow-inner">
                    <Lucide.History className="w-7 h-7 text-cta" />
                  </div>
                  <h4 className="text-2xl font-black text-texto-main italic uppercase tracking-tighter mb-4">Memória <br/> da Terra</h4>
                  <p className="text-sm text-texto-sec font-medium leading-relaxed">Histórico biomecânico de até 5 anos. Compare safras e entenda a evolução real do seu solo.</p>
              </div>
            </div>
          </div>
        </section>

        {/* TECH WORKFLOW SECTION (Sleeker Tabs/Steps) */}
        <section id="fluxo" className="relative py-24 px-6 bg-imperial border-y border-cta/10 overflow-hidden">
          <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
            
            <div className="lg:col-span-4 sticky top-32">
              <div className="inline-flex items-center gap-2 mb-8 px-4 py-2 bg-gelo/5 rounded-full border border-gelo/10 text-[9px] font-black text-octa uppercase tracking-[0.2em]">
                <Lucide.Activity className="w-3 h-3" /> Monitoramento em Real-Time
              </div>
              <h3 className="text-4xl lg:text-5xl font-extrabold text-gelo uppercase italic leading-[0.95] tracking-tighter mb-8">
                Do Espaço direto para seu <span className="text-octa">WhatsApp.</span>
              </h3>
              
              <div className="space-y-4">
                {[
                  { id: "01", t: "Varredura Orbital", d: "Sincronização diária com constelações de 3 metros/pixel." },
                  { id: "02", t: "Processamento IA", d: "Modelos determinísticos filtram saúde foliar e estresse." },
                  { id: "03", t: "Actionable Data", d: "Receba o diagnóstico pronto com o que deve ser feito." }
                ].map((s, idx) => (
                  <div key={idx} className="p-6 rounded-2xl bg-gelo/5 border border-gelo/5 flex gap-5 hover:bg-gelo/10 transition-colors">
                    <span className="text-2xl font-black text-octa opacity-30">{s.id}</span>
                    <div className="space-y-1">
                      <h4 className="text-sm font-black text-gelo uppercase tracking-wider italic">{s.t}</h4>
                      <p className="text-[11px] text-gelo/40 font-medium leading-tight">{s.d}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-8 relative">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-3">
                  <div className="relative group rounded-[32px] overflow-hidden border border-gelo/10 aspect-square shadow-inner">
                    <img src="/images/satellite_natural.jpg" className="w-full h-full object-cover scale-110 group-hover:scale-100 transition-transform duration-700" alt="Vista Natural" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-6">
                      <span className="text-[9px] font-black text-gelo uppercase tracking-widest border-l-2 border-cta pl-3">VISÃO NATURAL [RGB]</span>
                    </div>
                  </div>
                  <div className="relative group rounded-[32px] overflow-hidden border border-cta/30 aspect-square shadow-2xl translate-x-4">
                    <img src="/images/satellite_ndvi.jpg" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="NDVI" />
                    <div className="absolute inset-0 bg-cta/20 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-6">
                      <span className="text-[9px] font-black text-gelo uppercase tracking-widest border-l-2 border-octa pl-3 font-['Outfit']">Índice Biomecanico [NDVI]</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-3 pt-12">
                   <div className="relative group rounded-[32px] overflow-hidden border border-gelo/10 aspect-square shadow-inner bg-card p-1 flex items-center justify-center">
                    <img src="/images/satellite_natural.jpg" className="w-full h-full object-cover opacity-50 grayscale contrast-150" alt="Clima" />
                    <div className="absolute flex flex-col items-center text-center p-6">
                       <Lucide.Thermometer className="w-8 h-8 text-octa mb-4 drop-shadow-md" />
                       <span className="text-[10px] font-black text-gelo uppercase tracking-widest italic">+ NASA POWER Integration</span>
                    </div>
                  </div>
                  <div className="bg-cta p-8 rounded-[32px] aspect-square flex flex-col justify-end shadow-3xl shadow-cta/20 group overflow-hidden relative">
                    <div className="absolute top-[-20px] right-[-20px] bg-gelo/10 w-40 h-40 rounded-full blur-3xl group-hover:scale-150 transition-transform"></div>
                    <Lucide.BellRing className="w-10 h-10 text-gelo mb-6 animate-pulse" />
                    <h4 className="text-xl font-black text-gelo uppercase italic tracking-tighter leading-none mb-2 underline decoration-gelo/30">Alerta de <br/> Estresse</h4>
                    <p className="text-[10px] text-gelo/80 font-bold uppercase tracking-widest">Protocolo 048 Ativo</p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* COMPARISON SLIDER SECTION */}
        <section className="relative h-screen flex items-center  px-6 bg-fundo/40">
          <div className="max-w-7xl mx-auto w-full flex flex-col items-center">
            <div className="text-center mb-12">
              <h2 className="text-sm font-black text-octa tracking-[0.4em] uppercase mb-4 italic">Alta Resolução</h2>
              <h3 className="text-4xl font-black text-texto-main uppercase italic tracking-tighter mb-2">Realidade Natural vs. NDVI.</h3>
            </div>
            <ComparisonSlider
              natural="/images/satellite_natural.jpg"
              ndvi="/images/satellite_ndvi.jpg"
            />
          </div>
        </section>

        {/* PLANS SECTION - Industrial Precision Tier */}
        <section id="planos" className="relative h-screen flex items-center  px-6 bg-fundo">
          <div className="max-w-7xl mx-auto w-full">
            <div className="text-center mb-16">
              <h2 className="text-sm font-black text-octa tracking-[0.4em] uppercase mb-4 italic">Investimento em ROI</h2>
              <h3 className="text-4xl md:text-6xl font-black text-texto-main tracking-tighter uppercase italic leading-none mb-4">Planos de Inteligência.</h3>
              <p className="text-sm text-texto-sec font-bold tracking-widest uppercase italic">Otimize sua margem com a maior precisão orbital do mercado.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-6xl mx-auto items-stretch">
              {/* Octa Essencial */}
              <div className="p-8 rounded-[40px] border border-texto-sec/20 bg-white/5 flex flex-col group transition-all hover:bg-white/[0.08]">
                <div className="mb-6">
                  <h3 className="text-xl font-black text-texto-main uppercase italic mb-1">Octa Essencial</h3>
                  <p className="text-[9px] text-texto-sec font-black uppercase tracking-[0.3em]">Monitoramento Base</p>
                </div>

                <div className="flex items-baseline gap-2 mb-8">
                  <span className="text-4xl font-black text-texto-main italic tracking-tighter">R$ 5,00</span>
                  <span className="text-[10px] text-texto-sec font-bold uppercase tracking-widest">/ hectare / mês</span>
                </div>

                <div className="space-y-4 mb-8 flex-1">
                  {[
                    { l: "Resolução Orbital", v: "10 Metros p/ Pixel" },
                    { l: "Frequência de Dados", v: "Atualização Semanal" },
                    { l: "Assistente IA", v: "Chat Técnico Básico" },
                    { l: "Alertas de Risco", v: "Notificação via Chat" },
                    { l: "Relatórios", v: "Básico (PDF Quinzenal)" },
                    { l: "Análise Espectral", v: "Apenas Índice NDVI" }
                  ].map((item, i) => (
                    <div key={i} className="flex justify-between items-center border-b border-texto-sec/20 pb-2">
                      <span className="text-[9px] text-texto-sec font-black uppercase tracking-wider">{item.l}</span>
                      <span className="text-[9px] text-texto-main font-black uppercase tracking-tighter italic">{item.v}</span>
                    </div>
                  ))}
                </div>

                <Link to="/auth?register=true" className="w-full py-4 rounded-xl border border-texto-sec/30 text-texto-main font-black uppercase tracking-widest text-[10px] hover:bg-white/10 text-center transition-all group-hover:border-emerald-500/30">
                  Ativar Monitoramento Base
                </Link>
              </div>

              {/* Octa Performance Pro */}
              <div className="relative group">
                <div className="absolute inset-0 bg-cta/15 rounded-[40px] blur-3xl opacity-50 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative h-full w-full bg-imperial rounded-[40px] p-8 border border-emerald-500/30 shadow-3xl overflow-hidden">
                  <div className="absolute top-0 right-0 bg-cta text-black px-6 py-2 text-[9px] font-black uppercase tracking-widest rounded-bl-3xl shadow-2xl">Recomendado</div>

                  <div className="mb-6">
                    <h3 className="text-xl font-black text-texto-main uppercase italic mb-1">Performance Pro</h3>
                    <p className="text-[9px] text-octa font-black uppercase tracking-[0.3em] flex items-center gap-2">
                      <Lucide.Zap className="w-3 h-3 fill-emerald-400" /> Máxima Precisão
                    </p>
                  </div>

                  <div className="flex items-baseline gap-2 mb-8">
                    <span className="text-4xl font-black text-texto-main italic tracking-tighter">R$ 10,00</span>
                    <span className="text-[10px] text-texto-sec font-bold uppercase tracking-widest">/ hectare / mês</span>
                  </div>

                  <div className="space-y-4 mb-8">
                    {[
                      { l: "Resolução Orbital", v: "3 Metros (High HD)" },
                      { l: "Frequência de Dados", v: "VARREDURA DIÁRIA" },
                      { l: "Co-Piloto IA", v: "ANÁLISE PREDITIVA" },
                      { l: "Alertas Críticos", v: "WHATSAPP / SMS" },
                      { l: "Relatórios Gestão", v: "DINÂMICOS EXPORT." },
                      { l: "Espectro Completo", v: "MULTI-CAMADAS [NDVI+]" }
                    ].map((item, i) => (
                      <div key={i} className="flex justify-between items-center border-b border-texto-sec/30 pb-2">
                        <div className="flex items-center gap-1.5">
                          <Lucide.CheckCircle className="w-3 h-3 text-octa" />
                          <span className="text-[9px] text-texto-sec font-black uppercase tracking-wider">{item.l}</span>
                        </div>
                        <span className="text-[9px] text-octa font-black uppercase tracking-tighter italic">{item.v}</span>
                      </div>
                    ))}
                  </div>

                  <Link to="/auth?register=true" className="w-full py-4 rounded-xl bg-cta text-gelo font-black uppercase tracking-widest text-[10px] hover:scale-[1.02] transition-all text-center block shadow-2xl shadow-emerald-500/40 italic">
                    Assinar Performance Pro
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* INSTITUCIONAL */}
        <section id="institucional" className="relative h-screen flex items-center  px-6 bg-fundo">
          <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-20 items-start">
            <div className="space-y-12">
              <h2 className="text-sm font-black text-octa tracking-[0.4em] uppercase mb-6 italic">Perguntas Frequentes</h2>
              <div className="space-y-4">
                <FAQItem question="Funciona com tempo nublado?" answer="Sim, utilizamos síntese multiespectral que minimiza interrupções por nuvens." />
                <FAQItem question="Qual o prazo de implementação?" answer="O acesso ao monitoramento básico é imediato. Planos Pro levam até 24h para sincronização orbital." />
                <FAQItem question="Os laudos servem para bancos?" answer="Sim, são certificados e aceitos pelas principais cooperativas de crédito." />
              </div>
            </div>

            <div className="bg-white/5 p-12 rounded-[50px] border border-texto-sec/20 text-center flex flex-col items-center">
              <Lucide.Smartphone className="w-12 h-12 text-octa mb-8" />
              <h4 className="text-3xl font-black text-texto-main italic uppercase leading-tight mb-6">O agro exige inteligência.</h4>
              <Link to="/auth?register=true" className="px-12 py-5 bg-cta text-black font-black text-sm rounded-2xl transition-all uppercase italic">
                Join the Elite Now
              </Link>
            </div>
          </div>
        </section>

        {/* FULL FOOTER - Industrial Infrastructure */}
        <footer className="relative bg-fundo border-t border-texto-sec/20 px-6 pt-24 pb-12 overflow-hidden ">
          {/* Subtle Watermark Background */}
          <div className="absolute top-20 right-[-10%] opacity-[0.02] pointer-events-none select-none">
            <Lucide.Sprout size={600} strokeWidth={0.5} className="text-octa" />
          </div>

          <div className="max-w-7xl mx-auto w-full relative z-10">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-12 mb-20">
              {/* Brand Col */}
              <div className="col-span-2 space-y-8">
                <div className="flex items-center gap-3">
                  <div className="font-['Outfit'] leading-none tracking-tight flex items-baseline text-4xl">
              <span className="font-bold transition-colors text-texto-main" style={{ fontSize: '83.4%' }}>Octa</span>
              <span className="font-black text-octa">.</span>
            </div>
                </div>
                <p className="text-texto-sec text-sm font-medium max-w-sm leading-relaxed italic">
                  Infraestrutura orbital para o agronegócio de alta performance.
                  Transformamos dados espaciais em decisões lucrativas no talhão.
                </p>
                <div className="flex gap-4">
                  {[
                    { icon: Lucide.Twitter, name: 'Twitter' },
                    { icon: Lucide.Instagram, name: 'Instagram' },
                    { icon: Lucide.Linkedin || Lucide.LinkedIn, name: 'Linkedin' },
                    { icon: Lucide.Github || Lucide.GitHub, name: 'Github' }
                  ].map((item, i) => (
                    item.icon && (
                      <a key={i} href="#" className="w-10 h-10 rounded-xl bg-white/5 border border-texto-sec/20 flex items-center justify-center text-texto-sec hover:text-octa hover:border-emerald-500/30 transition-all hover:-translate-y-1">
                        <item.icon size={18} />
                      </a>
                    )
                  ))}
                </div>
              </div>

              {/* Menu 1 */}
              <div>
                <h5 className="text-[10px] font-black text-texto-main uppercase tracking-[0.4em] mb-8">Engine</h5>
                <ul className="space-y-4 text-[11px] font-bold text-texto-sec uppercase tracking-widest italic">
                  <li><a href="#recursos" className="hover:text-octa transition-colors">Orbitais</a></li>
                  <li><a href="#fluxo" className="hover:text-octa transition-colors">Multiespectral</a></li>
                  <li><a href="#fluxo" className="hover:text-octa transition-colors">IA Preditiva</a></li>
                  <li><a href="#recursos" className="hover:text-octa transition-colors">Alertas Ativos</a></li>
                </ul>
              </div>

              {/* Menu 2 */}
              <div>
                <h5 className="text-[10px] font-black text-texto-main uppercase tracking-[0.4em] mb-8">Recursos</h5>
                <ul className="space-y-4 text-[11px] font-bold text-texto-sec uppercase tracking-widest italic">
                  <li><a href="#" className="hover:text-octa transition-colors">Documentação</a></li>
                  <li><a href="#" className="hover:text-octa transition-colors">API Docs</a></li>
                  <li><a href="#" className="hover:text-octa transition-colors">Webinars</a></li>
                  <li><a href="#" className="hover:text-octa transition-colors">Status</a></li>
                </ul>
              </div>

              {/* Menu 3 */}
              <div>
                <h5 className="text-[10px] font-black text-texto-main uppercase tracking-[0.4em] mb-8">Corporativo</h5>
                <ul className="space-y-4 text-[11px] font-bold text-texto-sec uppercase tracking-widest italic">
                  <li><a href="#" className="hover:text-octa transition-colors">Sobre Nós</a></li>
                  <li><a href="#" className="hover:text-octa transition-colors">Investidores</a></li>
                  <li><a href="#" className="hover:text-octa transition-colors">Carreiras</a></li>
                  <li><a href="#" className="hover:text-octa transition-colors">Contato</a></li>
                </ul>
              </div>

              {/* Menu 4 */}
              <div>
                <h5 className="text-[10px] font-black text-texto-main uppercase tracking-[0.4em] mb-8">Indústria</h5>
                <ul className="space-y-4 text-[11px] font-bold text-texto-sec uppercase tracking-widest italic">
                  <li><Link to="/cooperativas" className="hover:text-octa transition-colors">Cooperativas</Link></li>
                  <li><a href="#" className="hover:text-octa transition-colors">Bancos</a></li>
                  <li><a href="#" className="hover:text-octa transition-colors">Seguradoras</a></li>
                  <li><a href="#" className="hover:text-octa transition-colors">Trading</a></li>
                </ul>
              </div>
            </div>

            {/* Bottom Bar */}
            <div className="pt-10 border-t border-texto-sec/20 flex flex-col md:flex-row justify-between items-center gap-8">
              <div className="flex items-center gap-6">
                <span className="text-[9px] font-black text-slate-700 uppercase tracking-[0.5em]">© 2026 Octa. Industrial Precision Architecture.</span>
              </div>
              <div className="flex gap-10 text-[9px] font-black uppercase tracking-widest text-texto-sec">
                <a href="#" className="hover:text-octa transition-colors border-b border-transparent hover:border-emerald-500/30 pb-0.5">Privacidade</a>
                <a href="#" className="hover:text-octa transition-colors border-b border-transparent hover:border-emerald-500/30 pb-0.5">Compliance</a>
                <a href="#" className="hover:text-octa transition-colors border-b border-transparent hover:border-emerald-500/30 pb-0.5">LGPD Agro</a>
                <a href="#" className="hover:text-octa transition-colors border-b border-transparent hover:border-emerald-500/30 pb-0.5">Termos</a>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
