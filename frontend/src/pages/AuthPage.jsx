import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Sprout, ArrowLeft, Mail, Lock, Loader2 } from 'lucide-react';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(searchParams.get('mode') !== 'register');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    setIsLogin(searchParams.get('mode') !== 'register');
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate('/profile'); 
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        alert('Cadastro realizado! Se o e-mail de confirmação estiver ativo, verifique sua caixa de entrada.');
        navigate('/profile');
      }
    } catch (err) {
      setError(err.message === 'Invalid login credentials' ? 'Credenciais inválidas. Tente novamente.' : err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#020617] p-6 relative overflow-hidden selection:bg-emerald-500/30">
      {/* Background Decor */}
      <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-500/10 blur-[120px] rounded-full"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/5 blur-[120px] rounded-full"></div>

      <div className="w-full max-w-md relative z-10 transition-all duration-500 animate-in fade-in zoom-in slide-in-from-bottom-10">
        <Link to="/" className="inline-flex items-center gap-2 text-slate-500 hover:text-white mb-10 text-sm font-bold tracking-widest uppercase transition-all group">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Voltar ao Início
        </Link>

        <div className="glass-dark border border-white/10 rounded-[40px] p-10 lg:p-14 shadow-2xl relative overflow-hidden overflow-visible">
          <div className="flex flex-col items-center mb-12">
            <div className="font-['Outfit'] leading-none tracking-tight flex items-baseline text-6xl mb-6 mt-4">
              <span className="font-bold transition-colors text-white" style={{ fontSize: '83.4%' }}>Octa</span>
              <span className="font-black text-[#00FF33]">.</span>
            </div>
            <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter">
              {isLogin ? 'Bem-vindo' : 'Criar Conta'}
            </h1>
            <p className="text-slate-400 text-sm mt-3 font-medium text-center">
              {isLogin ? 'Retorne ao cockpit da sua fazenda.' : 'Inicie sua jornada no monitoramento orbital.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-100 text-xs rounded-xl text-center">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">E-mail Corporativo</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 group-focus-within:text-emerald-500 transition-colors">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:border-emerald-500/50 focus:bg-white/[0.07] transition-all text-white font-medium"
                  placeholder="seu@octa.com"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Código de Acesso</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 group-focus-within:text-emerald-500 transition-colors">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:border-emerald-500/50 focus:bg-white/[0.07] transition-all text-white font-medium shadow-inner"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-5 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-lg rounded-2xl shadow-xl shadow-emerald-500/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50 active:scale-95 group uppercase italic tracking-wider"
            >
              {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : (isLogin ? 'ACESSAR OCTA' : 'CRIAR MINHA CONTA')}
            </button>
          </form>

          <p className="mt-10 text-center text-slate-500 text-sm font-medium uppercase tracking-tight">
            {isLogin ? 'Novo por aqui?' : 'Já possui conta?'} 
            <button
              onClick={() => navigate(isLogin ? '?mode=register' : '?mode=login')}
              className="ml-2 text-emerald-500 hover:text-emerald-400 font-black transition-colors"
            >
              {isLogin ? 'REGISTRE-SE' : 'FAÇA LOGIN'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
