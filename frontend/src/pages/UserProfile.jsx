import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { User, Phone, CheckCircle, ArrowRight } from 'lucide-react';

export default function UserProfile() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({ whatsapp_number: '', subscription_plan: 'basic' });
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      if (!session) navigate('/auth');
      setLoading(false);
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
    });
  }, [navigate]);

  async function fetchProfile(userId) {
    const { data, error } = await supabase
      .from('profiles')
      .select('whatsapp_number, subscription_plan')
      .eq('id', userId)
      .single();
    if (data) setProfile(data);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.from('profiles').update({
      whatsapp_number: profile.whatsapp_number,
      subscription_plan: profile.subscription_plan,
    }).eq('id', session.user.id);
    
    setSaving(false);
    if (!error) {
      alert("Perfil atualizado! Você receberá seus relatórios no WhatsApp fornecido.");
      navigate('/farm');
    } else {
      alert("Erro ao salvar: " + error.message);
    }
  }

  if (loading) return <div className="p-8 text-center text-texto-sec">Carregando...</div>;

  return (
    <div className="min-h-screen bg-fundo p-6">
      <div className="max-w-2xl mx-auto bg-fundo rounded-xl border border-texto-sec overflow-hidden mt-10 shadow-sm">
        <header className="px-6 py-4 bg-fundo border-b border-texto-sec flex items-center gap-3">
          <User className="text-octa" />
          <h1 className="text-xl font-bold text-texto-main">Completar Perfil</h1>
        </header>

        <form onSubmit={handleSave} className="p-6 space-y-6">
          <div className="bg-texto-sec/10 p-4 border border-texto-sec rounded-md text-sm text-texto-sec">
            Para que nossa IA funcione como seu <strong>Agrônomo de Bolso</strong> proativo, precisamos do seu WhatsApp.
            Nós enviaremos periodicamente alertas e diagnósticos, e você poderá conversar com o robô pelo chat.
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-texto-main mb-2">
              <Phone className="w-4 h-4 text-octa" />
              WhatsApp (com DDD)
            </label>
            <input
              type="text"
              required
              value={profile.whatsapp_number || ''}
              onChange={(e) => setProfile({ ...profile, whatsapp_number: e.target.value })}
              className="w-full p-3 bg-fundo border border-texto-sec rounded focus:outline-none focus:border-octa focus:ring-1 focus:ring-octa transition-all text-texto-main"
              placeholder="Ex: 11999999999"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-texto-main mb-4">
              Escolha seu Plano de Consultoria IA
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Plano Basico */}
              <label className={`cursor-pointer border rounded-lg p-4 transition-all ${profile.subscription_plan === 'basic' ? 'border-octa bg-octa/5' : 'border-texto-sec bg-fundo hover:bg-texto-sec/5'}`}>
                <div className="flex justify-between items-center mb-2">
                  <input 
                    type="radio" 
                    name="plan" 
                    value="basic" 
                    checked={profile.subscription_plan === 'basic'} 
                    onChange={() => setProfile({ ...profile, subscription_plan: 'basic' })}
                    className="hidden"
                  />
                  <h3 className="font-bold text-texto-main">Básico</h3>
                  {profile.subscription_plan === 'basic' && <CheckCircle className="text-octa w-5 h-5" />}
                </div>
                <ul className="text-sm text-texto-sec space-y-1">
                  <li>• Dados do Sentinel-2 (a cada 5 dias)</li>
                  <li>• NASA POWER Clima Diário</li>
                  <li>• Resumo Semanal no WhatsApp</li>
                </ul>
              </label>
              
              {/* Plano Premium */}
              <label className={`cursor-pointer border rounded-lg p-4 transition-all ${profile.subscription_plan === 'premium' ? 'border-octa bg-octa/5' : 'border-texto-sec bg-fundo hover:bg-texto-sec/5'}`}>
                <div className="flex justify-between items-center mb-2">
                  <input 
                    type="radio" 
                    name="plan" 
                    value="premium" 
                    checked={profile.subscription_plan === 'premium'} 
                    onChange={() => setProfile({ ...profile, subscription_plan: 'premium' })}
                    className="hidden"
                  />
                  <h3 className="font-bold text-texto-main">Premium</h3>
                  {profile.subscription_plan === 'premium' && <CheckCircle className="text-octa w-5 h-5" />}
                </div>
                <ul className="text-sm text-texto-sec space-y-1">
                  <li>• Imagens Planet (Diárias/Alta Res)</li>
                  <li>• Relatórios proativos guiados</li>
                  <li>• Chat avançado IA 24/7 (Gemini)</li>
                </ul>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-texto-sec flex justify-end">
            <button 
              type="submit" 
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 bg-cta text-gelo font-bold rounded shadow-sm hover:bg-octa transition-colors disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Salvar e Mapear Fazenda'} 
              {!saving && <ArrowRight className="w-5 h-5" />}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
