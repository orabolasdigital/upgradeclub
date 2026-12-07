import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { AdminHeader } from './ui/AdminHeader';

interface PageBannerConfig {
  enabled: boolean;
  title: string;
  text: string;
  icon: string;
  bgImage: string;
  borderColor: string;
  buttonText: string;
  buttonLink: string;
  position: 'top' | 'middle' | 'bottom';
}

const PAGES_LIST = [
  { key: 'inicio', name: 'Início' },
  { key: 'sobre', name: 'Sobre' },
  { key: 'galeria', name: 'Galeria' },
  { key: 'agenda', name: 'Agenda' },
  { key: 'locacao', name: 'Locação' },
  { key: 'guias', name: 'Guias' },
  { key: 'regras', name: 'Regras' },
  { key: 'cardapio', name: 'Cardápio' },
  { key: 'loja', name: 'Loja' },
  { key: 'massagem', name: 'Massagem' },
  { key: 'barbearia', name: 'Barbearia' },
  { key: 'voucher', name: 'Voucher' },
  { key: 'membros', name: 'Membro' },
  { key: 'politicas', name: 'Políticas' },
  { key: 'privacidade', name: 'Privacidade' }
];

const SUGGESTED_LINKS = [
  { label: 'Página Inicial', value: '/' },
  { label: 'Agenda / Eventos', value: '/agenda' },
  { label: 'Locação / Reservas', value: '/locacao' },
  { label: 'Serviço de Massagem', value: '/massagem' },
  { label: 'Serviço de Barbearia', value: '/barbearia' },
  { label: 'Cardápio / Bar', value: '/cardapio' },
  { label: 'Loja Online', value: '/loja' },
  { label: 'Assinatura de Planos', value: '/membros' },
  { label: 'Galeria de Fotos', value: '/galeria' },
  { label: 'Dicas / Blog', value: '/guias' },
  { label: 'Regras da Casa', value: '/regras' },
  { label: 'Sobre o Clube', value: '/sobre' }
];

const DEFAULT_BANNER: PageBannerConfig = {
  enabled: false,
  title: '',
  text: '',
  icon: '🔥',
  bgImage: '',
  borderColor: '#d10a0a',
  buttonText: 'SAIBA MAIS',
  buttonLink: '/',
  position: 'bottom'
};

export function AdminPageBanners({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banners, setBanners] = useState<Record<string, PageBannerConfig>>({});
  const [selectedPageKey, setSelectedPageKey] = useState<string>('inicio');

  useEffect(() => {
    async function fetchBanners() {
      setLoading(true);
      try {
        const docRef = doc(db, 'settings', 'page_banners');
        const snap = await getDoc(docRef);
        const data = snap.exists() ? snap.data() : {};
        
        const merged: Record<string, PageBannerConfig> = {};
        PAGES_LIST.forEach(p => {
          merged[p.key] = {
            ...DEFAULT_BANNER,
            ...(p.key === 'galeria' && !data[p.key] ? {
              enabled: true,
              title: 'Locação para produções e conteúdos.',
              text: 'O cenário perfeito para criadores de conteúdo. Atmosfera underground autêntica, liberdade total e privacidade para as suas gravações.',
              icon: '📹',
              bgImage: 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg',
              borderColor: '#d10a0a',
              buttonText: 'FAÇA SUA RESERVA',
              buttonLink: '/locacao',
              position: 'bottom'
            } : {}),
            ...(p.key === 'massagem' && !data[p.key] ? {
              enabled: false,
              title: 'MASSAGEM EXCLUSIVA NO CLUBE',
              text: 'Relaxe com os melhores massoterapeutas em salas climatizadas, com óleos essenciais e privacidade absoluta.',
              icon: '💆‍♂️',
              bgImage: '',
              borderColor: '#f22288',
              buttonText: 'VER MODALIDADES',
              buttonLink: '/massagem',
              position: 'top'
            } : {}),
            ...(p.key === 'barbearia' && !data[p.key] ? {
              enabled: false,
              title: 'CORTA O CABELO E TOMA UMA GELADA',
              text: 'Corte de cabelo e barba clássicos com toalha quente, produtos premium e a melhor cerveja cortesia.',
              icon: '💈',
              bgImage: '',
              borderColor: '#594aa1',
              buttonText: 'CONHECER BARBEARIA',
              buttonLink: '/barbearia',
              position: 'top'
            } : {}),
            ...(p.key === 'cardapio' && !data[p.key] ? {
              enabled: false,
              title: 'DRINKS AUTORAIS E BAR',
              text: 'Experimente as exclusividades da nossa carta e coquetéis autorais criados pelo Mestre do Bar.',
              icon: '🍸',
              bgImage: 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg',
              borderColor: '#1c1a8f',
              buttonText: 'VER CARDÁPIO',
              buttonLink: '/cardapio',
              position: 'top'
            } : {}),
            ...(data[p.key] || {})
          };
          // Forçar 'inicio' a ficar sempre na posição inferior (requisito do usuário: "inicio apenas na posição inferior")
          if (p.key === 'inicio') {
            merged[p.key].position = 'bottom';
          }
        });
        setBanners(merged);
      } catch (e) {
        console.error('Erro ao ler banners', e);
      } finally {
        setLoading(false);
      }
    }
    fetchBanners();
  }, []);

  const handleFieldChange = (key: string, field: keyof PageBannerConfig, value: any) => {
    setBanners(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value
      }
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Garantir integridade da posição do início
      const finalBanners = { ...banners };
      if (finalBanners['inicio']) {
        finalBanners['inicio'].position = 'bottom';
      }

      const payload = JSON.parse(JSON.stringify(finalBanners));
      await setDoc(doc(db, 'settings', 'page_banners'), payload);
      alert('Configuração de banners salva com sucesso!');
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar configurações de banners.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-[#d10a0a] animate-pulse font-oswald text-xl uppercase tracking-wider">
        Carregando Banners...
      </div>
    );
  }

  const currentBanner = banners[selectedPageKey] || DEFAULT_BANNER;

  return (
    <div className="bg-[#050505] min-h-screen">
      <AdminHeader title="Banners" onBack={onBack} onSave={handleSave} saving={saving} />

      <div className="p-6 md:p-10">
        
        {/* Upper Tabs Selector */}
        <div className="mb-8 border-b border-white/10 pb-2 overflow-x-auto scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
          <div className="flex gap-2 min-w-max pb-1">
            {PAGES_LIST.map(p => {
              const isSelected = selectedPageKey === p.key;
              const isEnabled = banners[p.key]?.enabled;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setSelectedPageKey(p.key)}
                  className={`px-4 py-2.5 font-oswald text-xs uppercase tracking-widest transition-all duration-200 border-b-2 flex items-center gap-1.5 cursor-pointer ${
                    isSelected 
                      ? 'border-[#d10a0a] text-[#d10a0a] font-medium bg-[#d10a0a]/5' 
                      : 'border-transparent text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span className="truncate">{p.name}</span>
                  {isEnabled && (
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full" title="Banner Ativo"></span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Form Body */}
        <div className="space-y-6 max-w-4xl mx-auto">
          <h3 className="font-oswald text-lg font-bold text-white uppercase border-b border-white/5 pb-2">
            Ajustar Banner: {selectedPageKey.toUpperCase()}
          </h3>

          <div className="flex items-center justify-between bg-zinc-900 p-4 border border-white/5 rounded">
            <div>
              <p className="text-sm font-oswald uppercase text-white tracking-widest">Exibir banner nesta página?</p>
              <p className="text-xs text-gray-500 font-barlow mt-0.5">Ativar ou ocultar totalmente a exibição.</p>
            </div>
            <button
              type="button"
              onClick={() => handleFieldChange(selectedPageKey, 'enabled', !currentBanner.enabled)}
              className={`px-6 py-2 rounded-full font-oswald text-xs uppercase tracking-widest font-bold transition-all ${
                currentBanner.enabled 
                  ? 'bg-green-600 text-white shadow-[0_0_15px_rgba(22,163,74,0.4)]' 
                  : 'bg-zinc-800 text-gray-400 border border-white/10'
              }`}
            >
              {currentBanner.enabled ? 'Ativo' : 'Oculto'}
            </button>
          </div>

          {currentBanner.enabled && (
            <div className="space-y-6">
              {/* Title, Icon */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-xs uppercase tracking-widest text-gray-400 font-oswald mb-2">
                    Título do Banner
                  </label>
                  <input
                    type="text"
                    value={currentBanner.title}
                    onChange={e => handleFieldChange(selectedPageKey, 'title', e.target.value)}
                    className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"
                    placeholder="Ex: Bazar Leather no próximo sábado!"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-widest text-gray-400 font-oswald mb-2">
                    Ícone / Emoji 3D
                  </label>
                  <input
                    type="text"
                    value={currentBanner.icon}
                    onChange={e => handleFieldChange(selectedPageKey, 'icon', e.target.value)}
                    className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow text-center text-sm"
                    placeholder="Ex: 📦 ou 🎥 ou ⚡"
                  />
                </div>
              </div>

              {/* Description / Text */}
              <div>
                <label className="block text-xs uppercase tracking-widest text-gray-400 font-oswald mb-2">
                  Texto de Descrição
                </label>
                <textarea
                  value={currentBanner.text}
                  onChange={e => handleFieldChange(selectedPageKey, 'text', e.target.value)}
                  className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm h-20 resize-none"
                  placeholder="Ex: O cenário autêntico do clube com as melhores peças em couro com até 50% de desconto."
                />
              </div>

              {/* URL background picture */}
              <div>
                <label className="block text-xs uppercase tracking-widest text-gray-400 font-oswald mb-2">
                  URL da Imagem de Fundo (Opcional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={currentBanner.bgImage}
                    onChange={e => handleFieldChange(selectedPageKey, 'bgImage', e.target.value)}
                    className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"
                    placeholder="https://static.wixstatic.com/... /ou envie direto no Drive"
                  />
                </div>
              </div>

              {/* Border Color */}
              <div>
                <label className="block text-xs uppercase tracking-widest text-gray-400 font-oswald mb-3">
                  Cor da Borda do Banner
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="color"
                    value={currentBanner.borderColor || '#d10a0a'}
                    onChange={e => handleFieldChange(selectedPageKey, 'borderColor', e.target.value)}
                    className="w-12 h-10 border-0 bg-transparent cursor-pointer rounded"
                  />
                  <input
                    type="text"
                    value={currentBanner.borderColor || '#d10a0a'}
                    onChange={e => handleFieldChange(selectedPageKey, 'borderColor', e.target.value)}
                    className="bg-black border border-white/25 p-2 font-mono text-xs w-40 text-center uppercase tracking-wide rounded text-white"
                  />
                  <span className="text-gray-500 font-barlow text-xs">Ajuste o brilho e contraste da borda com os fundos do site.</span>
                </div>
              </div>

              {/* Button text & URL link */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs uppercase tracking-widest text-gray-400 font-oswald mb-2">
                    Texto do Botão (CTA)
                  </label>
                  <input
                    type="text"
                    value={currentBanner.buttonText}
                    onChange={e => handleFieldChange(selectedPageKey, 'buttonText', e.target.value)}
                    className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"
                    placeholder="Ex: ACESSAR LOJA"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-widest text-gray-400 font-oswald mb-2">
                    Link de Destino do Botão
                  </label>
                  <div className="flex flex-col gap-2">
                    <input
                      type="text"
                      value={currentBanner.buttonLink}
                      onChange={e => handleFieldChange(selectedPageKey, 'buttonLink', e.target.value)}
                      className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"
                      placeholder="Ex: /agenda"
                    />
                    <select
                      onChange={e => {
                        if (e.target.value) {
                          handleFieldChange(selectedPageKey, 'buttonLink', e.target.value);
                        }
                      }}
                      className="bg-zinc-900 border border-white/10 p-2 text-xs text-gray-400 font-barlow outline-none"
                    >
                      <option value="">-- Sugestões de Links Internos --</option>
                      {SUGGESTED_LINKS.map(link => (
                        <option key={link.value} value={link.value}>
                          {link.label} ({link.value})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Placement config */}
              {selectedPageKey !== 'inicio' ? (
                <div>
                  <label className="block text-xs uppercase tracking-widest text-gray-400 font-oswald mb-2">
                    Posição de Exibição na Página
                  </label>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => handleFieldChange(selectedPageKey, 'position', 'top')}
                      className={`flex-1 py-3 font-oswald text-xs uppercase tracking-widest font-bold border transition-colors ${
                        currentBanner.position === 'top'
                          ? 'bg-[#d10a0a]/10 border-[#d10a0a] text-[#d10a0a]'
                          : 'border-white/10 text-gray-400 hover:text-white'
                      }`}
                    >
                      Topo (Antes de tudo)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFieldChange(selectedPageKey, 'position', 'middle')}
                      className={`flex-1 py-3 font-oswald text-xs uppercase tracking-widest font-bold border transition-colors ${
                        currentBanner.position === 'middle'
                          ? 'bg-[#d10a0a]/10 border-[#d10a0a] text-[#d10a0a]'
                          : 'border-white/10 text-gray-400 hover:text-white'
                      }`}
                    >
                      Meio da Página
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFieldChange(selectedPageKey, 'position', 'bottom')}
                      className={`flex-1 py-3 font-oswald text-xs uppercase tracking-widest font-bold border transition-colors ${
                        currentBanner.position === 'bottom'
                          ? 'bg-[#d10a0a]/10 border-[#d10a0a] text-[#d10a0a]'
                          : 'border-white/10 text-gray-400 hover:text-white'
                      }`}
                    >
                      Final (Antes do Footer)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-zinc-900 border border-amber-500/20 p-3 rounded">
                  <p className="text-xs text-amber-500 font-barlow uppercase tracking-widest flex items-center gap-1.5">
                    <span className="text-sm">⚠️</span> Requisito Oficial: Na página inicial (Início), o banner é sempre fixado exclusivamente no final/inferior da tela.
                  </p>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
