import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { AdminHeader } from './ui/AdminHeader';
import { Pencil, Copy, Trash, Plus, Code, Globe, ShieldCheck, CheckCircle, WarningCircle } from '@phosphor-icons/react';

interface CustomScript {
  id: string;
  name: string;
  code: string;
  enabled: boolean;
}

interface ValidationResult {
  active: boolean;
  message: string;
}

// Códigos padrão reais já existentes e embutidos no projeto para fallback seguro
const DEFAULT_PROJECT_CODES = {
  googleAnalytics: 'G-HHK9D0PYE0',
  googleTagManager: 'GTM-5XGCVR5D',
  googleSearchConsole: 'iu9macmo79ey1pvsu2sw9zdzm9oscl',
  googleAds: 'AW-7257682201',
  googleMaps: '',
  googleBusiness: 'upgradeclub',
  metaPixel: '1398750418829354',
  metaVerification: 'iu9macmo79ey1pvsu2sw9zdzm9oscl',
  metaConversionsApi: '',
  metaInstagram: '@rgbarclub',
  metaThreads: '@rgbarclub',
  metaWhatsappBusiness: '+5511980295452',
  twitterPixel: '',
  twitterConversionTracking: '',
  tiktokPixel: '',
  tiktokEvents: '',
  customHeadCode: '',
  customBodyCode: '',
  customHeadScripts: [] as CustomScript[],
  customBodyScripts: [] as CustomScript[]
};

export function validateVinculacao(field: string, value: string): ValidationResult {
  const val = (value || '').trim();
  if (!val) {
    return { active: false, message: 'Inativo (não configurado)' };
  }

  switch (field) {
    case 'googleAnalytics':
      if (/^(G-[A-Z0-9]+|UA-\d+-\d+|GT-[A-Z0-9]+)$/i.test(val)) {
        return { active: true, message: 'Ativo e Válido' };
      }
      return { active: false, message: 'Formato inválido (esperado: G-XXXXXXXXXX)' };

    case 'googleTagManager':
      if (/^GTM-[A-Z0-9]+$/i.test(val)) {
        return { active: true, message: 'Ativo e Válido' };
      }
      return { active: false, message: 'Formato inválido (esperado: GTM-ABCDEFG)' };

    case 'googleAds':
      if (/^AW-[A-Z0-9]+$/i.test(val)) {
        return { active: true, message: 'Ativo e Válido' };
      }
      return { active: false, message: 'Formato inválido (esperado: AW-123456789)' };

    case 'googleMaps':
      if (/^AIza[0-9A-Za-z-_]{30,}$/.test(val)) {
        return { active: true, message: 'Ativo e Válido' };
      }
      return { active: false, message: 'Chave Google Maps inválida (esperado: AIzaSy...)' };

    case 'googleSearchConsole':
      if (val.length >= 8) {
        return { active: true, message: 'Ativo' };
      }
      return { active: false, message: 'Código de verificação muito curto' };

    case 'googleBusiness':
      if (val.length >= 3) {
        return { active: true, message: 'Ativo' };
      }
      return { active: false, message: 'Identificador muito curto' };

    case 'metaPixel':
      if (/^\d{10,20}$/.test(val)) {
        return { active: true, message: 'Ativo e Válido' };
      }
      return { active: false, message: 'Pixel deve conter apenas números (10 a 20 dígitos)' };

    case 'metaConversionsApi':
      if (val.length >= 20) {
        return { active: true, message: 'Ativo' };
      }
      return { active: false, message: 'Token de Conversions API incompleto' };

    case 'metaInstagram':
    case 'metaThreads':
      if (val.length >= 2) {
        return { active: true, message: 'Ativo' };
      }
      return { active: false, message: 'Identificador inválido' };

    case 'metaWhatsappBusiness':
      if (val.replace(/\D/g, '').length >= 10 || val.includes('wa.me')) {
        return { active: true, message: 'Ativo' };
      }
      return { active: false, message: 'Número de WhatsApp inválido' };

    case 'twitterPixel':
    case 'twitterConversionTracking':
      if (val.length >= 4) {
        return { active: true, message: 'Ativo' };
      }
      return { active: false, message: 'Código muito curto' };

    case 'tiktokPixel':
    case 'tiktokEvents':
      if (val.length >= 6) {
        return { active: true, message: 'Ativo' };
      }
      return { active: false, message: 'Código do TikTok muito curto' };

    default:
      return val.length > 0
        ? { active: true, message: 'Ativo' }
        : { active: false, message: 'Inativo' };
  }
}

export function AdminTrackingConfig({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState({ ...DEFAULT_PROJECT_CODES });
  const [activeTab, setActiveTab] = useState<'google' | 'meta' | 'twitter' | 'tiktok' | 'scripts'>('google');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const currentDomain = typeof window !== 'undefined' ? window.location.origin : '';

  // Script editing temporary states
  const [showAddForm, setShowAddForm] = useState<{ type: 'head' | 'body'; editingId?: string } | null>(null);
  const [newScriptName, setNewScriptName] = useState('');
  const [newScriptCode, setNewScriptCode] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // 1. Prioridade para a coleção vinculacoes/config
      let loadedData: any = null;
      try {
        const vincSnap = await getDoc(doc(db, 'vinculacoes', 'config'));
        if (vincSnap.exists()) {
          loadedData = vincSnap.data();
        }
      } catch (err) {
        console.warn('Erro ao carregar de vinculacoes/config, tentando settings/tracking:', err);
      }

      // 2. Fallback para settings/tracking
      if (!loadedData) {
        try {
          const trackSnap = await getDoc(doc(db, 'settings', 'tracking'));
          if (trackSnap.exists()) {
            loadedData = trackSnap.data();
          }
        } catch (err) {
          console.warn('Erro ao carregar de settings/tracking:', err);
        }
      }

      // 3. Fallback inteligente com os códigos reais do projeto
      const merged = {
        ...DEFAULT_PROJECT_CODES,
        ...(loadedData || {})
      };

      // Se campos chave estiverem vazios no banco, aplicar códigos reais do projeto
      if (!merged.googleAnalytics) merged.googleAnalytics = DEFAULT_PROJECT_CODES.googleAnalytics;
      if (!merged.googleTagManager) merged.googleTagManager = DEFAULT_PROJECT_CODES.googleTagManager;
      if (!merged.googleAds) merged.googleAds = DEFAULT_PROJECT_CODES.googleAds;
      if (!merged.googleMaps) merged.googleMaps = DEFAULT_PROJECT_CODES.googleMaps;
      if (!merged.metaPixel) merged.metaPixel = DEFAULT_PROJECT_CODES.metaPixel;
      if (!merged.metaInstagram) merged.metaInstagram = DEFAULT_PROJECT_CODES.metaInstagram;
      if (!merged.metaThreads) merged.metaThreads = DEFAULT_PROJECT_CODES.metaThreads;
      if (!merged.metaWhatsappBusiness) merged.metaWhatsappBusiness = DEFAULT_PROJECT_CODES.metaWhatsappBusiness;

      setData(merged);

      // Sincronizar no localStorage para disponibilidade rápida
      try {
        localStorage.setItem('VINCULACOES_CONFIG', JSON.stringify(merged));
      } catch (e) {}

    } catch (e) {
      console.error('Erro ao buscar vinculações:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }
    setSaving(true);
    try {
      const headCompiled = (data.customHeadScripts || [])
        .filter((s) => s.enabled)
        .map((s) => s.code)
        .join('\n');

      const bodyCompiled = (data.customBodyScripts || [])
        .filter((s) => s.enabled)
        .map((s) => s.code)
        .join('\n');

      const payloadObj = {
        ...data,
        customHeadCode: headCompiled,
        customBodyCode: bodyCompiled,
        updatedAt: new Date().toISOString()
      };

      const payload = JSON.parse(JSON.stringify(payloadObj));

      // 1. Gravar na coleção 'vinculacoes' (documento 'config')
      await setDoc(doc(db, 'vinculacoes', 'config'), payload);

      // 2. Espelhar na coleção 'settings' (documento 'tracking') para retrocompatibilidade
      await setDoc(doc(db, 'settings', 'tracking'), payload);

      // 3. Atualizar cache local
      try {
        localStorage.setItem('VINCULACOES_CONFIG', JSON.stringify(payload));
      } catch (e) {}

      alert('Vinculações atualizadas com sucesso no banco de dados e sincronizadas no projeto!');
    } catch (e: any) {
      console.error(e);
      alert('Erro ao salvar as configurações: ' + (e.message || ''));
    } finally {
      setSaving(false);
    }
  };

  // Contagem de itens ativos por aba
  const tabCounts = useMemo(() => {
    const googleFields = ['googleAnalytics', 'googleTagManager', 'googleSearchConsole', 'googleAds', 'googleMaps', 'googleBusiness'];
    const metaFields = ['metaPixel', 'metaConversionsApi', 'metaInstagram', 'metaThreads', 'metaWhatsappBusiness'];
    const twitterFields = ['twitterPixel', 'twitterConversionTracking'];
    const tiktokFields = ['tiktokPixel', 'tiktokEvents'];

    const countActive = (fields: string[]) =>
      fields.filter((f) => validateVinculacao(f, (data as any)[f]).active).length;

    const scriptsActive =
      (data.customHeadScripts || []).filter((s) => s.enabled).length +
      (data.customBodyScripts || []).filter((s) => s.enabled).length;

    return {
      google: { active: countActive(googleFields), total: googleFields.length },
      meta: { active: countActive(metaFields), total: metaFields.length },
      twitter: { active: countActive(twitterFields), total: twitterFields.length },
      tiktok: { active: countActive(tiktokFields), total: tiktokFields.length },
      scripts: { active: scriptsActive, total: (data.customHeadScripts || []).length + (data.customBodyScripts || []).length }
    };
  }, [data]);

  // Funções para scripts customizados
  const handleAddOrEditScript = (type: 'head' | 'body') => {
    if (!newScriptName.trim() || !newScriptCode.trim()) {
      alert('Preencha o nome e o código do script!');
      return;
    }

    const scriptsKey = type === 'head' ? 'customHeadScripts' : 'customBodyScripts';
    const list = [...(data[scriptsKey] || [])];

    if (showAddForm?.editingId) {
      const index = list.findIndex((s) => s.id === showAddForm.editingId);
      if (index !== -1) {
        list[index] = {
          ...list[index],
          name: newScriptName,
          code: newScriptCode
        };
      }
    } else {
      list.push({
        id: Date.now().toString(),
        name: newScriptName,
        code: newScriptCode,
        enabled: true
      });
    }

    setData((prev) => ({ ...prev, [scriptsKey]: list }));
    setShowAddForm(null);
    setNewScriptName('');
    setNewScriptCode('');
  };

  const handleDeleteScript = (type: 'head' | 'body', id: string) => {
    if (!window.confirm('Deseja realmente excluir este script?')) return;
    const scriptsKey = type === 'head' ? 'customHeadScripts' : 'customBodyScripts';
    const list = (data[scriptsKey] || []).filter((s) => s.id !== id);
    setData((prev) => ({ ...prev, [scriptsKey]: list }));
  };

  const handleToggleScript = (type: 'head' | 'body', id: string) => {
    const scriptsKey = type === 'head' ? 'customHeadScripts' : 'customBodyScripts';
    const list = (data[scriptsKey] || []).map((s) => {
      if (s.id === id) {
        return { ...s, enabled: !s.enabled };
      }
      return s;
    });
    setData((prev) => ({ ...prev, [scriptsKey]: list }));
  };

  const startEditScript = (type: 'head' | 'body', script: CustomScript) => {
    setNewScriptName(script.name);
    setNewScriptCode(script.code);
    setShowAddForm({ type, editingId: script.id });
  };

  const renderInputField = (
    fieldKey: string,
    label: string,
    value: string,
    placeholder: string,
    onChange: (val: string) => void
  ) => {
    const validation = validateVinculacao(fieldKey, value);
    const hasValue = Boolean((value || '').trim());

    return (
      <div className="space-y-1.5 flex flex-col">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-oswald text-gray-300 uppercase tracking-widest">{label}</label>

          {/* Indicador Visual de Status (Bolinha Verde / Vermelha) */}
          <div className="flex items-center gap-2">
            {validation.active ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-oswald uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] animate-pulse"></span>
                Ativo
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-oswald uppercase tracking-wider bg-rose-500/10 border border-rose-500/30 text-rose-400">
                <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]"></span>
                Inativo
              </span>
            )}
          </div>
        </div>

        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full bg-black border rounded-sm p-3 text-sm text-white outline-none transition-all placeholder:text-gray-600 block ${
            validation.active
              ? 'border-emerald-500/40 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30'
              : hasValue
              ? 'border-rose-500/50 focus:border-rose-500 focus:ring-1 focus:ring-rose-500/30'
              : 'border-white/10 focus:border-[#d10a0a]'
          }`}
        />

        {/* Mensagem de status ou erro de formato */}
        {hasValue && !validation.active && (
          <span className="text-[11px] font-barlow text-rose-400 flex items-center gap-1">
            <WarningCircle size={14} className="shrink-0" /> {validation.message}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="bg-[#050505] min-h-screen text-white flex flex-col h-full w-full">
      <AdminHeader title="Vinculações" onBack={onBack} onSave={handleSave} saving={saving} />

      <div className="p-4 md:p-6 max-w-7xl mx-auto w-full flex-grow flex flex-col">
        {loading ? (
          <div className="text-center py-20 flex flex-col items-center justify-center flex-grow">
            <div className="w-10 h-10 border-4 border-t-[#d10a0a] border-white/10 rounded-full animate-spin"></div>
            <p className="mt-4 font-barlow text-sm text-gray-400 uppercase tracking-wider">Carregando vinculações...</p>
          </div>
        ) : (
          <div className="space-y-6 flex-grow flex flex-col">
            {/* Tabs Bar com Indicador Visual em cada Aba */}
            <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
              {[
                { id: 'google', label: 'Google', stats: tabCounts.google },
                { id: 'meta', label: 'Meta', stats: tabCounts.meta },
                { id: 'twitter', label: 'Twitter / X', stats: tabCounts.twitter },
                { id: 'tiktok', label: 'TikTok', stats: tabCounts.tiktok },
                { id: 'scripts', label: 'Scripts Customizados', stats: tabCounts.scripts }
              ].map((tab) => {
                const isSelected = activeTab === tab.id;
                const hasActive = tab.stats.active > 0;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id as any);
                      setShowAddForm(null);
                    }}
                    className={`px-4 py-2.5 font-oswald text-xs uppercase tracking-widest transition-all rounded border flex items-center gap-2 ${
                      isSelected
                        ? 'bg-[#d10a0a] text-white border-[#d10a0a] font-bold shadow-[0_0_15px_rgba(209,10,10,0.3)]'
                        : 'bg-transparent text-gray-400 hover:text-white border-white/5 hover:border-white/10'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                        isSelected
                          ? hasActive
                            ? 'bg-black/30 text-white'
                            : 'bg-black/20 text-white/80'
                          : hasActive
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          hasActive ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                      ></span>
                      {hasActive ? `${tab.stats.active} Ativo(s)` : 'Inativo'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* TAB CONTENT: GOOGLE */}
            {activeTab === 'google' && (
              <div className="space-y-6 animate-[fadeIn_0.2s_ease-out]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-oswald text-lg uppercase tracking-widest text-[#d10a0a]">Google Suite</h3>
                    <p className="font-barlow text-sm text-gray-400">
                      Gerencie todos os pixels, tags e integrações oficiais do Google gravados na coleção do banco.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-oswald uppercase tracking-wider text-gray-400 bg-white/5 px-3 py-1.5 rounded border border-white/10 self-start">
                    <span>Status Geral:</span>
                    <span className="text-emerald-400 font-bold">{tabCounts.google.active} de {tabCounts.google.total} ativos</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#0a0a0a] p-6 border border-white/5 rounded shadow-xl">
                  {renderInputField('googleAnalytics', 'Google Analytics (GA4)', data.googleAnalytics, 'Ex: G-123456789', (val) =>
                    setData({ ...data, googleAnalytics: val })
                  )}
                  {renderInputField('googleTagManager', 'Google Tag Manager', data.googleTagManager, 'Ex: GTM-ABCDEFG', (val) =>
                    setData({ ...data, googleTagManager: val })
                  )}
                  {renderInputField('googleSearchConsole', 'Google Search Console', data.googleSearchConsole || '', 'Ex: g_site_verification_codigo', (val) =>
                    setData({ ...data, googleSearchConsole: val })
                  )}
                  {renderInputField('googleAds', 'Google Ads', data.googleAds || '', 'Ex: AW-123456789', (val) =>
                    setData({ ...data, googleAds: val })
                  )}
                  {renderInputField('googleMaps', 'Google Maps API Key', data.googleMaps || '', 'Ex: AIzaSy...', (val) =>
                    setData({ ...data, googleMaps: val })
                  )}
                  {renderInputField('googleBusiness', 'Google Business ID', data.googleBusiness || '', 'Ex: rgbarclub', (val) =>
                    setData({ ...data, googleBusiness: val })
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: META */}
            {activeTab === 'meta' && (
              <div className="space-y-6 animate-[fadeIn_0.2s_ease-out]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-oswald text-lg uppercase tracking-widest text-[#d10a0a]">Meta Suite</h3>
                    <p className="font-barlow text-sm text-gray-400">
                      Controles de pixels, Conversion API e mídias sociais do grupo Meta.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-oswald uppercase tracking-wider text-gray-400 bg-white/5 px-3 py-1.5 rounded border border-white/10 self-start">
                    <span>Status Geral:</span>
                    <span className="text-emerald-400 font-bold">{tabCounts.meta.active} de {tabCounts.meta.total} ativos</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#0a0a0a] p-6 border border-white/5 rounded shadow-xl">
                  {renderInputField('metaPixel', 'Facebook Pixel ID', data.metaPixel, 'Ex: 1398750418829354', (val) =>
                    setData({ ...data, metaPixel: val })
                  )}
                  {renderInputField('metaConversionsApi', 'Conversions API Token', data.metaConversionsApi || '', 'Ex: EAAC...', (val) =>
                    setData({ ...data, metaConversionsApi: val })
                  )}
                  {renderInputField('metaInstagram', 'Instagram Handle / Link', data.metaInstagram || '', 'Ex: @rgbarclub', (val) =>
                    setData({ ...data, metaInstagram: val })
                  )}
                  {renderInputField('metaThreads', 'Threads Username', data.metaThreads || '', 'Ex: @rgbarclub', (val) =>
                    setData({ ...data, metaThreads: val })
                  )}
                  <div className="md:col-span-2">
                    {renderInputField('metaWhatsappBusiness', 'WhatsApp Business Link ou Número', data.metaWhatsappBusiness || '', 'Ex: +5511980295452', (val) =>
                      setData({ ...data, metaWhatsappBusiness: val })
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: TWITTER */}
            {activeTab === 'twitter' && (
              <div className="space-y-6 animate-[fadeIn_0.2s_ease-out]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-oswald text-lg uppercase tracking-widest text-[#d10a0a]">Twitter / X Ads</h3>
                    <p className="font-barlow text-sm text-gray-400">Monitore conversões e tráfego da rede social Twitter/X.</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-oswald uppercase tracking-wider text-gray-400 bg-white/5 px-3 py-1.5 rounded border border-white/10 self-start">
                    <span>Status Geral:</span>
                    <span className={tabCounts.twitter.active > 0 ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                      {tabCounts.twitter.active > 0 ? `${tabCounts.twitter.active} ativo` : 'Nenhum código ativo'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#0a0a0a] p-6 border border-white/5 rounded shadow-xl">
                  {renderInputField('twitterPixel', 'Twitter Pixel ID', data.twitterPixel, 'Ex: a1b2c', (val) =>
                    setData({ ...data, twitterPixel: val })
                  )}
                  {renderInputField('twitterConversionTracking', 'Twitter Conversion Tracking ID', data.twitterConversionTracking || '', 'Ex: 123456', (val) =>
                    setData({ ...data, twitterConversionTracking: val })
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: TIKTOK */}
            {activeTab === 'tiktok' && (
              <div className="space-y-6 animate-[fadeIn_0.2s_ease-out]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-oswald text-lg uppercase tracking-widest text-[#d10a0a]">TikTok Ads</h3>
                    <p className="font-barlow text-sm text-gray-400">Implemente pixels de conversão de campanhas de Ads do TikTok.</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-oswald uppercase tracking-wider text-gray-400 bg-white/5 px-3 py-1.5 rounded border border-white/10 self-start">
                    <span>Status Geral:</span>
                    <span className={tabCounts.tiktok.active > 0 ? "text-emerald-400 font-bold" : "text-rose-400 font-bold"}>
                      {tabCounts.tiktok.active > 0 ? `${tabCounts.tiktok.active} ativo` : 'Nenhum código ativo'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#0a0a0a] p-6 border border-white/5 rounded shadow-xl">
                  {renderInputField('tiktokPixel', 'TikTok Pixel ID', data.tiktokPixel, 'Ex: CD12345ABCD...', (val) =>
                    setData({ ...data, tiktokPixel: val })
                  )}
                  {renderInputField('tiktokEvents', 'TikTok Events Tracking Key', data.tiktokEvents || '', 'Ex: event_key_xyz', (val) =>
                    setData({ ...data, tiktokEvents: val })
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: SCRIPTS CUSTOMIZADOS */}
            {activeTab === 'scripts' && (
              <div className="space-y-6 animate-[fadeIn_0.2s_ease-out]">
                <div>
                  <h3 className="font-oswald text-lg uppercase tracking-widest text-[#d10a0a]">Scripts Customizados</h3>
                  <p className="font-barlow text-sm text-gray-400 font-medium">
                    Insira tags HTML completas (Ex:{' '}
                    <code className="text-[#d10a0a] font-mono font-bold text-xs">&lt;script&gt;...&lt;/script&gt;</code>) no
                    HEAD ou fim do BODY.
                  </p>
                </div>

                {showAddForm ? (
                  <div className="bg-[#111] p-6 border border-white/10 rounded space-y-4 shadow-xl">
                    <h4 className="font-oswald text-sm uppercase tracking-widest text-white">
                      {showAddForm.editingId ? 'Editar Script' : 'Adicionar Novo Script'} ({showAddForm.type === 'head' ? 'HEAD' : 'BODY'})
                    </h4>
                    <div className="space-y-4">
                      <div className="flex flex-col gap-1.5">
                        <label className="block text-xs font-oswald text-gray-400 uppercase tracking-widest">Nome do Script</label>
                        <input
                          type="text"
                          value={newScriptName}
                          onChange={(e) => setNewScriptName(e.target.value)}
                          placeholder="Ex: Chat de Suporte / Pixel do Pinterest"
                          className="w-full bg-black border border-white/10 rounded p-3 text-sm text-white focus:border-[#d10a0a] outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="block text-xs font-oswald text-gray-400 uppercase tracking-widest">Código HTML/JS</label>
                        <textarea
                          rows={8}
                          value={newScriptCode}
                          onChange={(e) => setNewScriptCode(e.target.value)}
                          placeholder="<script> ... </script>"
                          className="w-full bg-black border border-white/10 rounded p-3 font-mono text-xs text-[#d10a0a] focus:border-[#d10a0a] outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleAddOrEditScript(showAddForm.type)}
                        className="px-4 py-2 bg-[#d10a0a] hover:bg-[#b00808] text-white font-bold uppercase font-oswald text-xs tracking-widest rounded"
                      >
                        {showAddForm.editingId ? 'Salvar Script' : 'Inserir Script'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddForm(null);
                          setNewScriptName('');
                          setNewScriptCode('');
                        }}
                        className="px-4 py-2 border border-white/10 text-white hover:bg-white/5 rounded font-oswald text-xs uppercase tracking-widest transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* BLOCO HEAD */}
                    <div className="bg-[#0a0a0a] p-6 border border-white/5 rounded space-y-4 shadow-xl">
                      <div className="flex justify-between items-center border-b border-white/10 pb-2">
                        <div className="flex items-center gap-2">
                          <h4 className="font-oswald text-sm uppercase tracking-widest text-[#d10a0a]">Scripts HEAD</h4>
                          <span className="text-[10px] font-oswald uppercase px-2 py-0.5 rounded bg-white/5 text-gray-400">
                            {(data.customHeadScripts || []).filter((s) => s.enabled).length} ativos
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAddForm({ type: 'head' })}
                          className="px-3 py-1 border border-[#d10a0a]/30 hover:border-[#d10a0a] hover:bg-[#d10a0a]/5 text-[#d10a0a] rounded font-oswald text-[10px] uppercase tracking-widest transition-all"
                        >
                          + Adicionar HEAD
                        </button>
                      </div>

                      <div className="space-y-3 min-h-[100px]">
                        {(data.customHeadScripts || []).length === 0 ? (
                          <p className="text-xs text-gray-600 italic py-4">Nenhum script HEAD cadastrado.</p>
                        ) : (
                          (data.customHeadScripts || []).map((script) => (
                            <div key={script.id} className="flex items-center justify-between p-3 bg-black/60 rounded border border-white/5">
                              <div className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  checked={script.enabled}
                                  onChange={() => handleToggleScript('head', script.id)}
                                  className="accent-[#d10a0a] h-4 w-4 shrink-0 cursor-pointer"
                                />
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="text-sm font-medium text-white">{script.name}</p>
                                    <span
                                      className={`w-2 h-2 rounded-full ${
                                        script.enabled ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-rose-500'
                                      }`}
                                    ></span>
                                  </div>
                                  <span className="text-[10px] font-mono text-gray-500">HEAD Script • ID: {script.id}</span>
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEditScript('head', script)}
                                  className="text-gray-400 hover:text-white p-1"
                                  title="Editar"
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteScript('head', script.id)}
                                  className="text-red-500 hover:text-red-400 p-1"
                                  title="Excluir"
                                >
                                  <Trash size={15} />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* BLOCO BODY */}
                    <div className="bg-[#0a0a0a] p-6 border border-white/5 rounded space-y-4 shadow-xl">
                      <div className="flex justify-between items-center border-b border-white/10 pb-2">
                        <div className="flex items-center gap-2">
                          <h4 className="font-oswald text-sm uppercase tracking-widest text-[#d10a0a]">Scripts BODY</h4>
                          <span className="text-[10px] font-oswald uppercase px-2 py-0.5 rounded bg-white/5 text-gray-400">
                            {(data.customBodyScripts || []).filter((s) => s.enabled).length} ativos
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAddForm({ type: 'body' })}
                          className="px-3 py-1 border border-[#d10a0a]/30 hover:border-[#d10a0a] hover:bg-[#d10a0a]/5 text-[#d10a0a] rounded font-oswald text-[10px] uppercase tracking-widest transition-all"
                        >
                          + Adicionar BODY
                        </button>
                      </div>

                      <div className="space-y-3 min-h-[100px]">
                        {(data.customBodyScripts || []).length === 0 ? (
                          <p className="text-xs text-gray-600 italic py-4">Nenhum script BODY cadastrado.</p>
                        ) : (
                          (data.customBodyScripts || []).map((script) => (
                            <div key={script.id} className="flex items-center justify-between p-3 bg-black/60 rounded border border-white/5">
                              <div className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  checked={script.enabled}
                                  onChange={() => handleToggleScript('body', script.id)}
                                  className="accent-[#d10a0a] h-4 w-4 shrink-0 cursor-pointer"
                                />
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="text-sm font-medium text-white">{script.name}</p>
                                    <span
                                      className={`w-2 h-2 rounded-full ${
                                        script.enabled ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-rose-500'
                                      }`}
                                    ></span>
                                  </div>
                                  <span className="text-[10px] font-mono text-gray-500">BODY Script • ID: {script.id}</span>
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEditScript('body', script)}
                                  className="text-gray-400 hover:text-white p-1"
                                  title="Editar"
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteScript('body', script.id)}
                                  className="text-red-500 hover:text-red-400 p-1"
                                  title="Excluir"
                                >
                                  <Trash size={15} />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Catálogo Feed Info Section */}
            <div className="mt-8 p-6 bg-[#0a0a0a] border border-white/5 rounded shadow-xl">
              <h4 className="font-oswald text-[#d10a0a] uppercase tracking-widest mb-2 flex items-center gap-2">
                <Code size={18} /> XML Feed URL para Anúncios & Catálogo
              </h4>
              <p className="text-sm font-barlow text-gray-400 mb-4">
                Use este link para sincronizar seus produtos com ferramentas de anúncios e catálogos (Meta Ads, Google
                Commerce Manager, TikTok Shop).
              </p>
              <div className="flex bg-black border border-white/10 p-3 items-center justify-between rounded">
                <code className="text-xs text-gray-300 break-all">{currentDomain}/api/feed/products.xml</code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`${currentDomain}/api/feed/products.xml`);
                    alert('URL do Feed Copiada!');
                  }}
                  className="ml-4 text-white hover:text-[#d10a0a] shrink-0 transition-all font-oswald text-xs flex items-center gap-2 cursor-pointer font-bold uppercase tracking-wider"
                >
                  <Copy size={16} /> Copiar URL
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
