import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useEffect } from 'react';
import { 
  Sprout, ArrowRight, Lock, Mail, Eye, EyeOff, LayoutDashboard, 
  ChevronLeft, ShieldCheck, Zap, Loader2, AlertCircle, CheckCircle2, User, Save, MapPin, CreditCard, Check
} from 'lucide-react';

export default function ProducerAuth() {
  const [showPassword, setShowPassword] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorStatus, setErrorStatus] = useState(null);
  const [successStatus, setSuccessStatus] = useState(null);
  
  // Multi-step Registration State
  const [step, setStep] = useState(1);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('register') === 'true') {
      setIsRegister(true);
    }
  }, [location]);

  const [formData, setFormData] = useState({
     email: '',
     password: '',
     fullName: '',
     farmName: '',
     area: '',
     plan: 'pro' // 'starter' | 'pro'
  });

  const handleInputChange = (e) => setFormData({...formData, [e.target.name]: e.target.value});

  const handleNextStep = (e) => {
     e.preventDefault();
     if (step < 3) setStep(step + 1);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorStatus(null);
    setSuccessStatus(null);

    try {
      if(!import.meta.env.VITE_SUPABASE_URL) {
         setErrorStatus("Supabase URL ausente no .env do client.");
         setLoading(false);
         return;
      }

      const { error } = await supabase.auth.signUp({
         email: formData.email,
         password: formData.password,
         options: {
            data: {
               full_name: formData.fullName,
               farm_org_name: formData.farmName,
               farm_area: formData.area,
               plan_tier: formData.plan,
               role: 'producer'
            }
         }
      });
      if (error) throw error;
      
      setSuccessStatus("Assinatura confirmada! Preparando seu Agrônomo Virtual...");
      setTimeout(() => {
         setIsRegister(false);
         setStep(1);
         setSuccessStatus(null);
      }, 3000);
      
    } catch (err) {
       setErrorStatus(err.message);
    } finally {
       setLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorStatus(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({
         email: formData.email,
         password: formData.password
      });
      if (error) throw error;
      navigate('/dashboard');
    } catch (err) {
       setErrorStatus(err.message);
    } finally {
       setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-300 font-sans selection:bg-emerald-500/30 overflow-hidden flex">
      
      {/* Visual Side - Dark Industrial SaaS */}
      <div className="hidden lg:flex w-1/2 relative flex-col justify-between p-12 overflow-hidden border-r border-white/5">
         <div className="absolute inset-0 z-0">
            <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-[#020617]/40 to-transparent z-10"></div>
            <img 
              src="/images/hero_farmer_tablet_v5.png" 
              className="w-full h-full object-cover grayscale-[0.2] opacity-30 scale-105"
              alt="Industrial background"
            />
         </div>

         <div className="relative z-20 flex items-center gap-2 group cursor-pointer" onClick={() => navigate('/')}>
            <div className="font-['Outfit'] leading-none tracking-tight flex items-baseline text-4xl">
              <span className="font-bold transition-colors text-white" style={{ fontSize: '83.4%' }}>Octa</span>
              <span className="font-black text-[#00FF33]">.</span>
              <span className="text-slate-400 font-light tracking-normal pl-2 font-sans italic text-xl">Farmer</span>
            </div>
         </div>

         <div className="relative z-20 max-w-md">
            <h2 className="text-4xl font-black text-white italic uppercase leading-tight mb-6 tracking-tighter">
              A inteligência que <br/> <span className="text-emerald-500">domina a safra.</span>
            </h2>
            <div className="space-y-4">
               {[
                 { icon: LayoutDashboard, text: "Monitoramento por Satélite 24/7" },
                 { icon: Zap, text: "Detecção de anomalias (NDVI/NDWI)" },
                 { icon: ShieldCheck, text: "Auditoria contínua para crédito verde" }
               ].map((item, i) => (
                  <div key={i} className="flex items-center gap-4 bg-[#0f172a]/60 p-4 rounded-2xl border border-white/5 backdrop-blur-md">
                     <item.icon className="w-5 h-5 text-emerald-500 shrink-0" />
                     <span className="text-[11px] font-bold text-slate-300 uppercase tracking-widest leading-relaxed">{item.text}</span>
                  </div>
               ))}
            </div>
         </div>

         <div className="relative z-20 text-[10px] font-black text-slate-500 uppercase tracking-widest flex justify-between">
            <span>Product-Led Onboarding</span>
            <span>Ambiente Seguro</span>
         </div>
      </div>

      {/* Form Side - SaaS Onboarding */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 relative overflow-y-auto">
         <div className="absolute top-10 left-10 lg:hidden">
            <Link to="/" className="text-slate-500 hover:text-white transition-colors">
               <ChevronLeft className="w-8 h-8" />
            </Link>
         </div>

         <div className="w-full max-w-md animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="mb-8">
               <h1 className="text-3xl font-black text-white uppercase italic tracking-tighter mb-2">
                  {isRegister ? 'Assine o Octa' : 'Acesse seu Terminal'}
               </h1>
               <p className="text-sm text-slate-500 font-medium tracking-wide">
                  {isRegister ? 'Crie sua conta, escolha um plano e mapeie sua terra em minutos.' : 'Monitore cada talhão em tempo real.'}
               </p>
            </div>

            {errorStatus && (
               <div className="mb-6 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-3 animate-in slide-in-from-top-2">
                  <AlertCircle className="w-5 h-5 shrink-0" /> {errorStatus}
               </div>
            )}
            {successStatus && (
               <div className="mb-6 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-3 animate-in slide-in-from-top-2">
                  <CheckCircle2 className="w-5 h-5 shrink-0" /> {successStatus}
               </div>
            )}

            {!isRegister ? (
               /* LOGIN FLOW */
               <form onSubmit={handleLoginSubmit} className="space-y-5 animate-in fade-in">
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Email Cadastrado</label>
                     <div className="relative group">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
                        <input name="email" value={formData.email} onChange={handleInputChange} type="email" placeholder="produtor@fazenda.com" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-all font-medium" required />
                     </div>
                  </div>

                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Senha de Acesso</label>
                     <div className="relative group">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
                        <input name="password" value={formData.password} onChange={handleInputChange} type={showPassword ? "text" : "password"} placeholder="••••••••" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-12 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-all font-medium" required />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-white transition-colors">
                           {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                     </div>
                  </div>

                  <div className="flex justify-end mb-2">
                     <button type="button" className="text-[10px] font-bold text-slate-500 hover:text-white transition-colors">Esqueceu sua senha?</button>
                  </div>

                  <button disabled={loading} type="submit" className="w-full bg-emerald-500 hover:bg-emerald-400 text-[#020617] font-black py-4 rounded-2xl transition-all shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-3 active:scale-[0.98] uppercase tracking-widest text-sm disabled:opacity-50">
                     {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Entrar no Sistema'}
                     {!loading && <ArrowRight className="w-5 h-5" />}
                  </button>
               </form>

            ) : (
               /* REGISTRATION FLOW (SaaS 3 Steps) */
               <div className="animate-in slide-in-from-right-4">
                  {/* Stepper HUD */}
                  <div className="flex items-center gap-2 mb-8">
                     {[1,2,3].map((num) => (
                        <div key={num} className="flex-1 h-2 rounded-full bg-white/5 overflow-hidden">
                           <div className={`h-full bg-emerald-500 transition-all duration-500 ${step >= num ? 'w-full' : 'w-0'}`}></div>
                        </div>
                     ))}
                  </div>

                  <form onSubmit={step === 3 ? handleRegisterSubmit : handleNextStep} className="space-y-5">
                     
                     {/* STEP 1: ACCOUNT INFO */}
                     {step === 1 && (
                        <div className="space-y-4 animate-in fade-in">
                           <div className="space-y-2">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Seu Nome Completo</label>
                              <div className="relative group">
                                 <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
                                 <input name="fullName" value={formData.fullName} onChange={handleInputChange} type="text" placeholder="Nome do Responsável" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-all font-medium" required />
                              </div>
                           </div>
                           <div className="space-y-2">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">E-mail de Acesso</label>
                              <div className="relative group">
                                 <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
                                 <input name="email" value={formData.email} onChange={handleInputChange} type="email" placeholder="email@exemplo.com" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-all font-medium" required />
                              </div>
                           </div>
                           <div className="space-y-2">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Crie uma Senha Forte</label>
                              <div className="relative group">
                                 <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
                                 <input name="password" value={formData.password} onChange={handleInputChange} type={showPassword ? "text" : "password"} placeholder="••••••••" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-12 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-all font-medium" required minLength={6} />
                                 <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-white transition-colors">
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                 </button>
                              </div>
                           </div>
                        </div>
                     )}

                     {/* STEP 2: FARM DETAILS */}
                     {step === 2 && (
                        <div className="space-y-4 animate-in slide-in-from-right-4">
                           <div className="space-y-2">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Nome da Propriedade Principal</label>
                              <div className="relative group">
                                 <LayoutDashboard className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
                                 <input name="farmName" value={formData.farmName} onChange={handleInputChange} type="text" placeholder="Ex: Fazenda Horizonte" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-all font-medium" required />
                              </div>
                           </div>
                           <div className="space-y-2">
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Área Total Estimada (Hectares)</label>
                              <div className="relative group">
                                 <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600 group-focus-within:text-emerald-500 transition-colors" />
                                 <input name="area" value={formData.area} onChange={handleInputChange} type="number" placeholder="Ex: 500" className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 transition-all font-medium" required min={1} />
                              </div>
                           </div>
                        </div>
                     )}

                     {/* STEP 3: PLAN SELECTION & BILLING */}
                     {step === 3 && (
                        <div className="space-y-4 animate-in slide-in-from-right-4">
                           <div className="grid grid-cols-2 gap-4 mb-6">
                              <div 
                                 onClick={() => setFormData({...formData, plan: 'starter'})}
                                 className={`cursor-pointer border-2 rounded-2xl p-4 transition-all ${formData.plan === 'starter' ? 'border-emerald-500 bg-emerald-500/5' : 'border-white/5 bg-white/5 hover:border-white/20'}`}
                              >
                                 <div className="flex justify-between items-start mb-2">
                                    <h4 className="text-white font-bold text-sm">Starter</h4>
                                    {formData.plan === 'starter' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                                 </div>
                                 <p className="text-xl font-black text-white mb-1">R$ 299<span className="text-[10px] text-slate-500 uppercase">/mês</span></p>
                                 <p className="text-[9px] text-slate-400">Mapas NDVI limitados</p>
                              </div>
                              
                              <div 
                                 onClick={() => setFormData({...formData, plan: 'pro'})}
                                 className={`cursor-pointer border-2 rounded-2xl p-4 transition-all relative overflow-hidden ${formData.plan === 'pro' ? 'border-emerald-500 bg-emerald-500/5' : 'border-white/5 bg-white/5 hover:border-white/20'}`}
                              >
                                 <div className="absolute top-0 right-0 bg-emerald-500 text-[#020617] text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-bl-lg">Ideal</div>
                                 <div className="flex justify-between items-start mb-2">
                                    <h4 className="text-white font-bold text-sm">Professional</h4>
                                    {formData.plan === 'pro' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                                 </div>
                                 <p className="text-xl font-black text-white mb-1">R$ 599<span className="text-[10px] text-slate-500 uppercase">/mês</span></p>
                                 <p className="text-[9px] text-slate-400">Análises I.A ilimitadas</p>
                              </div>
                           </div>

                           <div className="bg-[#0f172a] p-4 rounded-xl border border-white/5 flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                 <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                                    <CreditCard className="w-4 h-4 text-emerald-500" />
                                 </div>
                                 <div>
                                    <p className="text-[10px] font-black text-white uppercase tracking-widest">Teste Grátis 7 dias</p>
                                    <p className="text-[9px] text-slate-500">Sem cobrança no cadastro</p>
                                 </div>
                              </div>
                           </div>
                        </div>
                     )}

                     <div className="flex gap-3 pt-4">
                        {step > 1 && (
                           <button type="button" onClick={() => setStep(step - 1)} className="px-6 py-4 rounded-2xl border border-white/10 hover:bg-white/5 text-slate-300 font-black text-sm transition-all">
                              Voltar
                           </button>
                        )}
                        <button 
                           disabled={loading}
                           type="submit"
                           className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-[#020617] font-black py-4 rounded-2xl transition-all shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-3 active:scale-[0.98] uppercase tracking-widest text-sm disabled:opacity-50"
                        >
                           {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                           {loading ? 'Processando...' : (step === 3 ? 'Assinar e Iniciar' : 'Continuar')}
                           {!loading && step < 3 && <ArrowRight className="w-5 h-5" />}
                           {!loading && step === 3 && <Check className="w-5 h-5" />}
                        </button>
                     </div>
                  </form>
               </div>
            )}

            <div className="mt-8 pt-8 border-t border-white/5 text-center">
               <p className="text-xs text-slate-500 font-medium">
                  {isRegister ? 'Já possui um terminal?' : 'Quer alavancar sua safra?'}
                  <button 
                     type="button"
                     onClick={() => { setIsRegister(!isRegister); setStep(1); }}
                     className="ml-2 text-white font-black hover:text-emerald-500 transition-colors uppercase tracking-widest text-[10px]"
                  >
                     {isRegister ? 'Login B2C' : 'Assine Agora'}
                  </button>
               </p>
            </div>
         </div>
      </div>
    </div>
  );
}
