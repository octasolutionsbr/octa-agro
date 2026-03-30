import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { 
  Building, ArrowRight, ShieldCheck, Lock, Mail, Eye, EyeOff, 
  ChevronLeft, BarChart2, CheckCircle2, FileText, UserPlus, Fingerprint, Loader2, AlertCircle
} from 'lucide-react';

export default function CooperativeAuth() {
  const [showPassword, setShowPassword] = useState(false);
  const [view, setView] = useState('login'); // 'login' | 'register'
  const [loading, setLoading] = useState(false);
  const [errorStatus, setErrorStatus] = useState(null);
  const [successStatus, setSuccessStatus] = useState(null);
  
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
     email: '',
     password: '',
     orgName: '',
     cnpj: '',
     adminName: ''
  });

  const handleInputChange = (e) => setFormData({...formData, [e.target.name]: e.target.value});

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorStatus(null);
    try {
      if(!import.meta.env.VITE_SUPABASE_URL) {
         setErrorStatus("Configure a URL do Supabase no env local para efetuar o login.");
         setLoading(false);
         return;
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });

      if (error) throw error;
      navigate('/cooperativas/dashboard');
    } catch (error) {
       setErrorStatus(error.message);
    } finally {
       setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorStatus(null);
    try {
      if(!import.meta.env.VITE_SUPABASE_URL) {
         setErrorStatus("API Desconectada. O sistema precisa do Supabase para injetar a Organização.");
         setLoading(false);
         return;
      }
      const { data, error } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
             full_name: formData.adminName,
             org_name: formData.orgName,
             cnpj: formData.cnpj,
             role: 'admin'
          }
        }
      });

      if (error) throw error;
      setSuccessStatus("Instituição homologada! Verifique o e-mail se a confirmação estiver ativa.");
      setTimeout(() => setView('login'), 3000);
    } catch (error) {
       setErrorStatus(error.message);
    } finally {
       setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-800 font-sans selection:bg-emerald-700/10 flex">
      
      {/* Visual Side - Institutional & Austere */}
      <div className="hidden lg:flex w-1/3 relative flex-col justify-between p-12 overflow-hidden bg-slate-50 border-r border-slate-200">
         <div className="absolute inset-0 z-0 opacity-40">
            {/* Grid pattern for bank-style feel */}
            <div className="w-full h-full bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:32px_32px]"></div>
         </div>

         <div className="relative z-20 flex items-center gap-2 cursor-pointer group" onClick={() => navigate('/cooperativas')}>
            <div className="w-8 h-8 rounded-lg bg-slate-900 group-hover:bg-emerald-700 transition-colors flex items-center justify-center shadow-lg">
               <Building className="w-5 h-5 text-white" />
            </div>
            <div className="font-['Outfit'] leading-none tracking-tight flex items-baseline text-2xl">
              <span className="font-bold transition-colors text-[#002D1E]" style={{ fontSize: '83.4%' }}>Octa</span>
              <span className="font-black text-[#00FF33]">.</span>
              <span className="text-slate-400 font-light lowercase tracking-normal pl-2 font-sans italic">finance</span>
            </div>
         </div>

         <div className="relative z-20">
            <h2 className="text-3xl font-black text-slate-900 italic uppercase leading-none mb-8 tracking-tighter">
              Governança e <br/> <span className="text-emerald-700">Auditabilidade.</span>
            </h2>
            <div className="space-y-6">
               {[
                 { icon: ShieldCheck, title: "Compliance Bancário", desc: "Segurança multicamadas e auditoria plena." },
                 { icon: BarChart2, title: "Monitoramento de Risco", desc: "Visão consolidada da carteira em tempo real." },
                 { icon: FileText, title: "Provas Jurídicas", desc: "Documentação baseada em evidência orbital." }
               ].map((item, i) => (
                  <div key={i} className="flex gap-4">
                     <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-sm shrink-0">
                        <item.icon className="w-5 h-5 text-emerald-700" />
                     </div>
                     <div>
                        <p className="text-xs font-black text-slate-900 uppercase tracking-widest">{item.title}</p>
                        <p className="text-[10px] text-slate-500 font-medium">{item.desc}</p>
                     </div>
                  </div>
               ))}
            </div>
         </div>

         <div className="relative z-20 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] flex flex-col gap-1">
            <span>Security Core v4.2.0</span>
            <span>Instituição Financeira Certificada</span>
         </div>
      </div>

      {/* Form Side */}
      <div className="w-full lg:w-2/3 flex items-center justify-center p-6 sm:p-12 bg-white relative">
         <div className="absolute top-10 right-10 flex items-center gap-6">
            <Link to="/cooperativas" className="text-[10px] font-black text-slate-400 hover:text-slate-900 uppercase tracking-widest flex items-center gap-2 transition-colors">
               <ChevronLeft className="w-4 h-4" /> Voltar
            </Link>
            <div className="w-px h-4 bg-slate-200"></div>
            {view === 'login' ? (
               <button onClick={() => setView('register')} className="text-[10px] font-black text-emerald-700 hover:text-emerald-900 uppercase tracking-[0.2em] transition-colors flex items-center gap-2">
                  Criar Instância ISO <ArrowRight className="w-4 h-4" />
               </button>
            ) : (
               <button onClick={() => setView('login')} className="text-[10px] font-black text-slate-500 hover:text-slate-900 uppercase tracking-[0.2em] transition-colors flex items-center gap-2">
                  Acesso Restrito <Lock className="w-4 h-4" />
               </button>
            )}
         </div>

         <div className={`w-full ${view === 'login' ? 'max-w-sm' : 'max-w-2xl'} transition-all duration-500 animate-in fade-in`}>
            
            <div className="mb-10 text-center">
               <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-slate-200 shadow-inner">
                  {view === 'login' ? <Lock className="w-8 h-8 text-slate-400" /> : <Building className="w-8 h-8 text-slate-400" />}
               </div>
               <h1 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter mb-2">
                  {view === 'login' ? 'Acesso Institucional' : 'Homologação B2B'}
               </h1>
               <p className="text-sm text-slate-500 font-medium">
                  {view === 'login' ? 'Utilize suas credenciais de analista de risco ou gestor.' : 'Crie uma infraestrutura de monitoramento exclusiva para sua Instituição.'}
               </p>
            </div>

            {errorStatus && (
               <div className="mb-6 px-6 py-4 rounded-xl bg-red-50 border border-red-100 text-red-600 text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-3 animate-in fade-in">
                  <AlertCircle className="w-5 h-5 shrink-0" /> {errorStatus}
               </div>
            )}
            
            {successStatus && (
               <div className="mb-6 px-6 py-4 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-3 animate-in fade-in">
                  <CheckCircle2 className="w-5 h-5 shrink-0" /> {successStatus}
               </div>
            )}

            {view === 'login' ? (
               <form onSubmit={handleLogin} className="space-y-6">
                  <div className="space-y-2">
                     <label className="text-[10px] legend text-slate-500 uppercase tracking-widest pl-1">Identificação Funcional (E-mail)</label>
                     <div className="relative group">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-emerald-700 transition-colors" />
                        <input name="email" value={formData.email} onChange={handleInputChange} type="email" placeholder="analista@instituicao.coop" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-4 pl-12 pr-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/5 transition-all font-medium text-sm" required />
                     </div>
                  </div>

                  <div className="space-y-2">
                     <label className="text-[10px] legend text-slate-500 uppercase tracking-widest pl-1">Chave de Segurança</label>
                     <div className="relative group">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-emerald-700 transition-colors" />
                        <input name="password" value={formData.password} onChange={handleInputChange} type={showPassword ? "text" : "password"} placeholder="••••••••" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-4 pl-12 pr-12 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/5 transition-all font-medium text-sm" required />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 transition-colors">
                           {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                     </div>
                  </div>

                  <button disabled={loading} type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black py-4 rounded-xl transition-all shadow-xl shadow-slate-900/10 flex items-center justify-center gap-3 active:scale-[0.98] uppercase tracking-widest text-sm disabled:opacity-50">
                     {loading ? <Loader2 className="w-5 h-5 animate-spin text-emerald-500" /> : <Fingerprint className="w-5 h-5" />}
                     {loading ? 'Consultando Base...' : 'Verificar Identidade'}
                  </button>
               </form>
            ) : (
               <form onSubmit={handleRegister} className="bg-slate-50 p-8 rounded-3xl border border-slate-200 shadow-sm space-y-8 animate-in slide-in-from-bottom-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     {/* Células da Instituição */}
                     <div className="space-y-6">
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 border-b border-slate-200 pb-2 mb-4">Dados da Organização</h3>
                        
                        <div className="space-y-2">
                           <label className="text-[10px] legend text-slate-500 uppercase tracking-widest pl-1">Nome Fantasia (Cooperativa / Banco)</label>
                           <input name="orgName" value={formData.orgName} onChange={handleInputChange} type="text" placeholder="Ex: Octa Agronegócios S.A." className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/10 transition-all font-medium text-sm" required />
                        </div>
                        <div className="space-y-2">
                           <label className="text-[10px] legend text-slate-500 uppercase tracking-widest pl-1">CNPJ Institucional</label>
                           <input name="cnpj" value={formData.cnpj} onChange={handleInputChange} type="text" placeholder="00.000.000/0001-00" className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/10 transition-all font-medium text-sm font-mono" required />
                        </div>
                     </div>

                     {/* Células do Master Admin */}
                     <div className="space-y-6">
                        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 border-b border-slate-200 pb-2 mb-4">Credenciais Root (Administrador)</h3>
                        
                        <div className="space-y-2">
                           <label className="text-[10px] legend text-slate-500 uppercase tracking-widest pl-1">Nome do Responsável Legal</label>
                           <input name="adminName" value={formData.adminName} onChange={handleInputChange} type="text" placeholder="Eng. Chefe ou Diretor" className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/10 transition-all font-medium text-sm" required />
                        </div>
                        <div className="space-y-2">
                           <label className="text-[10px] legend text-slate-500 uppercase tracking-widest pl-1">E-mail Corporativo</label>
                           <input name="email" value={formData.email} onChange={handleInputChange} type="email" placeholder="diretoria@instituicao.coop" className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/10 transition-all font-medium text-sm" required />
                        </div>
                        <div className="space-y-2">
                           <label className="text-[10px] legend text-slate-500 uppercase tracking-widest pl-1">Senha Mestra de Acesso</label>
                           <input name="password" value={formData.password} onChange={handleInputChange} type="password" placeholder="•••••••••" className="w-full bg-white border border-slate-200 rounded-xl py-3 px-4 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/10 transition-all font-medium text-sm" required />
                        </div>
                     </div>
                  </div>

                  <button disabled={loading} type="submit" className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-black py-5 rounded-2xl transition-all shadow-xl shadow-emerald-700/20 flex items-center justify-center gap-3 active:scale-[0.98] uppercase tracking-[0.2em] text-sm disabled:opacity-50 mt-4">
                     {loading ? <Loader2 className="w-5 h-5 animate-spin text-emerald-200" /> : <UserPlus className="w-5 h-5" />}
                     {loading ? 'Estabelecendo Organização...' : 'Homologar Organização na Rede Octa'}
                  </button>
               </form>
            )}

            <div className="mt-10 text-center flex flex-col items-center gap-4">
               <div className="flex items-center gap-2 text-emerald-700 bg-emerald-700/5 px-4 py-2 rounded-full border border-emerald-700/10">
                  <ShieldCheck className="w-4 h-4" />
                  <span className="text-[9px] font-black uppercase tracking-widest">Protocolo de Confiança Institucional (AES-256)</span>
               </div>
            </div>

         </div>
      </div>
    </div>
  );
}
