import React, { useState, useEffect } from 'react';
import { db } from '../../lib/pdvDb';
import { doc, setDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';
import { useThemeConfig, DEFAULT_THEME, UPGRADE_CLUB_OFFICIAL_PRESET, ThemeConfig } from '../../contexts/ThemeContext';
import { adminDelete, adminSave, isAdminDemoReadOnly } from '../../utils/adminApi';

const DESIGN_SYSTEM_EXPORT_JSON = {
  id: UPGRADE_CLUB_OFFICIAL_PRESET.id,
  name: UPGRADE_CLUB_OFFICIAL_PRESET.name,
  version: '2.0',
  description: UPGRADE_CLUB_OFFICIAL_PRESET.description,
  theme: DEFAULT_THEME,
  tokens: {
    brand: {
      primaryCrimson: '#d10a0a',
      primaryCrimsonHover: '#b00808',
      accentCrimson: '#e61919',
      royalBlue: '#1c1a8f',
      brightBlue: '#3b4cff',
      magentaMid: '#9b1240',
    },
    surfaces: {
      pageBg: '#000000',
      boxBg: '#02040a',
      adminCardBg: '#090c14',
      adminCardHover: '#0d1220',
      textPrimary: '#ffffff',
      textSecondary: '#c8d2ec',
      lines: 'rgba(59, 76, 255, 0.35)',
    },
    gradients: {
      border: 'linear-gradient(135deg, #1c1a8f 0%, #3b4cff 30%, #9b1240 64%, #d10a0a 84%, #e61919 100%)',
      fill: 'linear-gradient(135deg, #1c1a8f 0%, #d10a0a 100%)',
      surface: 'linear-gradient(160deg, #03060e 0%, #000000 100%)',
      header: 'linear-gradient(95deg, #070b1d 0%, #0b0b16 52%, #1a070c 100%)',
      event: 'linear-gradient(135deg, #d10a0a 0%, #9b1240 38%, #3b4cff 78%, #1c1a8f 100%)',
    },
    typography: {
      display: "'VarsityRegular', serif (400, uppercase, tracking 0.04em)",
      heading: 'Arial, "DM Sans", Helvetica, sans-serif (700)',
      body: 'Arial, "DM Sans", Helvetica, sans-serif (400)',
    },
    radius: {
      box: '14px',
      button: '10px',
      adminCard: '12px',
    },
    icons: '@phosphor-icons/react',
  },
};

function buildDesignSystemMarkdownReport(activeTheme: ThemeConfig): string {
  const payload = {
    ...DESIGN_SYSTEM_EXPORT_JSON,
    theme: activeTheme,
  };
  return [
    '# Relatório Completo do Design System — Upgrade Club',
    '',
    'Modelo oficial pronto para importação em outros projetos React + Tailwind CSS v4 + Vite.',
    '',
    '## 1. Paleta Oficial',
    `- Primária (Vermelho Carmesim): ${activeTheme.colors.primary}`,
    `- Secundária (Azul Royal): ${activeTheme.colors.secondary}`,
    `- Destaque Azul Títulos: #3b4cff`,
    `- Fundo Principal: ${activeTheme.colors.backgroundPrimary}`,
    `- Fundo Secundário / Boxes: ${activeTheme.colors.backgroundSecondary}`,
    `- Cards Painel Admin: #090c14 (Hover: #0d1220)`,
    `- Texto Principal: ${activeTheme.colors.textPrimary}`,
    `- Texto Secundário: ${activeTheme.colors.textSecondary}`,
    `- Linhas e Divisórias: ${activeTheme.colors.lines}`,
    `- CTA WhatsApp: #25D366`,
    '',
    '## 2. Gradientes Oficiais',
    '- Borda Diagonal (1.5px): linear-gradient(135deg, #1c1a8f 0%, #3b4cff 30%, #9b1240 64%, #d10a0a 84%, #e61919 100%)',
    '- Preenchimento Hover: linear-gradient(135deg, #1c1a8f 0%, #d10a0a 100%)',
    '- Superfície Box: linear-gradient(160deg, #03060e 0%, #000000 100%)',
    '- Header / Footer: linear-gradient(95deg, #070b1d 0%, #0b0b16 52%, #1a070c 100%)',
    '',
    '## 3. Tipografia',
    `- H1 / H2 (Display): ${activeTheme.fonts.h1.family} (weight ${activeTheme.fonts.h1.weight}, uppercase, tracking 0.04em)`,
    `- H3 / Títulos UI: ${activeTheme.fonts.h3.family} (weight ${activeTheme.fonts.h3.weight})`,
    `- Corpo: ${activeTheme.fonts.body.family} (weight ${activeTheme.fonts.body.weight})`,
    '',
    '## 4. Botões e Superfícies',
    `- Botão Primário Sólido: radius ${activeTheme.buttons.primary.radius}, bg ${activeTheme.buttons.primary.bg}, hover ${activeTheme.buttons.primary.hoverBg}, texto ${activeTheme.buttons.primary.text}`,
    `- Botão Secundário Vazado: radius ${activeTheme.buttons.secondary.radius}, borda ${activeTheme.buttons.secondary.outlineThickness} degradê diagonal, texto ${activeTheme.buttons.secondary.text}`,
    `- Boxes e Modais: radius ${activeTheme.boxes?.radius || '14px'}, preenchimento ${activeTheme.boxes?.fillColor || '#02040a'}, borda ${activeTheme.boxes?.borderThickness || '1.5px'} degradê, sem sombra`,
    `- Ícones: @phosphor-icons/react (${activeTheme.icons?.style || 'outline'})`,
    `- Painéis: modo ${activeTheme.panels?.theme || 'dark'}`,
    '',
    '## 5. JSON Importável do Design System',
    '```json',
    JSON.stringify(payload, null, 2),
    '```',
    '',
  ].join('\n');
}

export default function AdminLayoutConfig({ onBack, activeTabId }: { onBack: () => void, activeTabId?: string }) {
  const { theme: currentTheme } = useThemeConfig();
  const [activeTab, setActiveTab] = useState(activeTabId || 'colors');
  const [theme, setTheme] = useState<ThemeConfig>(currentTheme || DEFAULT_THEME);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  useEffect(() => {
    const syncOfficialPresetOnly = async () => {
      if (isAdminDemoReadOnly()) return;
      try {
        const officialDocData = {
          name: UPGRADE_CLUB_OFFICIAL_PRESET.name,
          description: UPGRADE_CLUB_OFFICIAL_PRESET.description,
          theme: UPGRADE_CLUB_OFFICIAL_PRESET.theme,
          updatedAt: new Date().toISOString(),
        };

        try {
          await setDoc(doc(db, 'layout_presets', UPGRADE_CLUB_OFFICIAL_PRESET.id), officialDocData, { merge: true });
        } catch {
          await adminSave('layout_presets', UPGRADE_CLUB_OFFICIAL_PRESET.id, officialDocData);
        }

        // Remove quaisquer outros Design Systems / presets antigos da coleção layout_presets
        const snap = await getDocs(collection(db, 'layout_presets')).catch(() => null);
        if (snap) {
          for (const d of snap.docs) {
            if (d.id !== UPGRADE_CLUB_OFFICIAL_PRESET.id) {
              try {
                await deleteDoc(doc(db, 'layout_presets', d.id));
              } catch {
                await adminDelete('layout_presets', d.id).catch(() => {});
              }
            }
          }
        }
      } catch (e) {
        console.error("Erro ao sincronizar Design System oficial:", e);
      }
    };
    syncOfficialPresetOnly();
  }, []);

  const handleCopyDesignSystemJson = () => {
    const payload = JSON.stringify({ ...DESIGN_SYSTEM_EXPORT_JSON, theme }, null, 2);
    navigator.clipboard.writeText(payload).catch(() => {});
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2200);
  };

  const handleDownloadDesignSystemReport = () => {
    const md = buildDesignSystemMarkdownReport(theme);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'UPGRADE_CLUB_DESIGN_SYSTEM_MODELO.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (activeTabId) {
      setActiveTab(activeTabId);
    }
  }, [activeTabId]);

  useEffect(() => {
    if (currentTheme) {
      setTheme(currentTheme);
    }
  }, [currentTheme]);

  const handleSave = async () => {
    if (isAdminDemoReadOnly()) {
      window.dispatchEvent(new CustomEvent('admin-demo-blocked', {
        detail: { message: 'Modo Degustação (somente leitura): contrate com o Suporte para salvar alterações de personalização.' }
      }));
      return;
    }
    setSaving(true);
    setSuccess(false);
    setErrorMsg(null);
    try {
      try {
        await setDoc(doc(db, 'settings', 'layout_config'), theme);
      } catch {
        const res = await adminSave('settings', 'layout_config', theme);
        if (!res.success) throw new Error(res.error || 'Erro ao gravar layout');
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (e: any) {
      console.error(e);
      setErrorMsg(e?.message || 'Erro ao salvar as configurações.');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'colors', label: 'Paleta de Cores', icon: 'palette' },
    { id: 'fonts', label: 'Fontes e Títulos', icon: 'text-aa' },
    { id: 'buttons', label: 'Estilo de Botões', icon: 'rectangle' },
    { id: 'icons', label: 'Estilo de Ícones', icon: 'star' },
    { id: 'boxes', label: 'Estilo de Boxes', icon: 'bounding-box' },
    { id: 'bg', label: 'Estilo de Fundo', icon: 'image-square' },
    { id: 'anim', label: 'Estilo de Animações', icon: 'film-strip' },
    { id: 'panels', label: 'Layout Painéis', icon: 'layout' },
    { id: 'preset', label: 'Banco de Layouts', icon: 'swatches' },
  ];

  const updateColor = (key: keyof ThemeConfig['colors'], value: string) => {
    setTheme({ ...theme, colors: { ...theme.colors, [key]: value } });
  };

  const updateFont = (type: 'h1' | 'h2' | 'h3' | 'body', key: 'family' | 'weight' | 'style', value: string) => {
    setTheme({ ...theme, fonts: { ...theme.fonts, [type]: { ...theme.fonts[type], [key]: value } } });
  };

  const fontOptions = [
    { name: 'Varsity Regular (Contorno)', value: "'VarsityRegular', serif" },
    { name: 'Arial / DM Sans (Padrão)', value: 'Arial, "DM Sans", Helvetica, sans-serif' },
    { name: 'Inter', value: 'Inter, sans-serif' },
    { name: 'Oswald', value: 'Oswald, sans-serif' },
    { name: 'Barlow Condensed', value: 'Barlow Condensed, sans-serif' },
    { name: 'Space Grotesk', value: 'Space Grotesk, sans-serif' },
    { name: 'Playfair Display', value: 'Playfair Display, serif' }
  ];

  return (
    <div className="bg-[#0A0A0A] border border-white/10 rounded-xl overflow-hidden flex flex-col min-h-[600px]">
      {/* Header */}
      <div className="w-full flex-col">
        <div className="bg-black/50 p-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="text-gray-400 hover:text-white transition-colors flex items-center gap-2">
              <i className="ph ph-arrow-left text-xl"></i>
              <span className="font-barlow text-sm uppercase tracking-wider">Voltar</span>
            </button>
            <h3 className="font-oswald text-xl text-white tracking-widest uppercase">
              {tabs.find(t => t.id === activeTab)?.label || 'Configuração'}
            </h3>
          </div>
          <div className="flex items-center gap-4">
            {success && <span className="text-green-500 text-xs font-barlow">Salvo com sucesso!</span>}
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-[#d10a0a] text-white font-oswald uppercase tracking-widest font-bold px-6 py-2 hover:bg-[#b00808] transition-colors flex items-center justify-center gap-2"
            >
              {saving ? <i className="ph ph-spinner animate-spin"></i> : <i className="ph ph-check"></i>}
              {saving ? 'SALVANDO...' : 'SALVAR LAYOUT'}
            </button>
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 p-6 overflow-y-auto bg-[#0A0A0A]">
        
        {activeTab === 'colors' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Defina as cores principais do sistema.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Cor Principal</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={theme.colors.primary} onChange={(e) => updateColor('primary', e.target.value)} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                  <input type="text" value={theme.colors.primary} onChange={(e) => updateColor('primary', e.target.value)} className="flex-1 bg-black/50 border border-white/10 p-2 text-white font-mono text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Cor Secundária</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={theme.colors.secondary} onChange={(e) => updateColor('secondary', e.target.value)} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                  <input type="text" value={theme.colors.secondary} onChange={(e) => updateColor('secondary', e.target.value)} className="flex-1 bg-black/50 border border-white/10 p-2 text-white font-mono text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Fundo Principal (Escura)</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={theme.colors.backgroundPrimary} onChange={(e) => updateColor('backgroundPrimary', e.target.value)} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                  <input type="text" value={theme.colors.backgroundPrimary} onChange={(e) => updateColor('backgroundPrimary', e.target.value)} className="flex-1 bg-black/50 border border-white/10 p-2 text-white font-mono text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Fundo Secundário (Apoio)</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={theme.colors.backgroundSecondary} onChange={(e) => updateColor('backgroundSecondary', e.target.value)} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                  <input type="text" value={theme.colors.backgroundSecondary} onChange={(e) => updateColor('backgroundSecondary', e.target.value)} className="flex-1 bg-black/50 border border-white/10 p-2 text-white font-mono text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Texto Principal (Clara)</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={theme.colors.textPrimary} onChange={(e) => updateColor('textPrimary', e.target.value)} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                  <input type="text" value={theme.colors.textPrimary} onChange={(e) => updateColor('textPrimary', e.target.value)} className="flex-1 bg-black/50 border border-white/10 p-2 text-white font-mono text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Linhas / Bordas</label>
                <div className="flex items-center gap-3">
                  <input type="color" value={theme.colors.lines} onChange={(e) => updateColor('lines', e.target.value)} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                  <input type="text" value={theme.colors.lines} onChange={(e) => updateColor('lines', e.target.value)} className="flex-1 bg-black/50 border border-white/10 p-2 text-white font-mono text-sm" />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'fonts' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Selecione e edite os estilos de fontes e títulos.</p>
            {['h1', 'h2', 'h3', 'body'].map((type) => (
              <div key={type} className="border border-white/10 p-4 rounded-lg bg-black/30">
                <h4 className="text-white font-oswald tracking-widest uppercase mb-4">
                  {type === 'body' ? 'Fonte de Texto Geral' : `Título ${type.toUpperCase()}`}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Família da Fonte</label>
                    <select 
                      value={(theme.fonts[type as keyof ThemeConfig['fonts']] as any)?.family} 
                      onChange={(e) => updateFont(type as any, 'family', e.target.value)}
                      className="w-full bg-black/50 border border-white/10 p-2 text-white"
                    >
                      {fontOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Peso (Negrito)</label>
                    <select 
                      value={(theme.fonts[type as keyof ThemeConfig['fonts']] as any)?.weight} 
                      onChange={(e) => updateFont(type as any, 'weight', e.target.value)}
                      className="w-full bg-black/50 border border-white/10 p-2 text-white"
                    >
                      <option value="300">Light</option>
                      <option value="400">Regular</option>
                      <option value="500">Medium</option>
                      <option value="600">Semibold</option>
                      <option value="700">Bold</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">Estilo (Itálico)</label>
                    <select 
                      value={(theme.fonts[type as keyof ThemeConfig['fonts']] as any)?.style} 
                      onChange={(e) => updateFont(type as any, 'style', e.target.value)}
                      className="w-full bg-black/50 border border-white/10 p-2 text-white"
                    >
                      <option value="normal">Normal</option>
                      <option value="italic">Itálico</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'buttons' && (
          <div className="space-y-6">
             <p className="text-gray-400 text-sm mb-6">Estilize o formato e cores dos botões.</p>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="border border-white/10 p-4 rounded-lg bg-black/30">
                   <h4 className="text-white font-oswald tracking-widest uppercase mb-4">Botão Principal</h4>
                   
                   <label className="block text-xs text-gray-500 mb-2">Formato (Bordas)</label>
                   <select 
                     value={theme.buttons.primary.shape} 
                     onChange={(e) => {
                       const shape = e.target.value;
                       let radius = '0px';
                       if (shape === 'rounded') radius = '8px';
                       if (shape === 'pill') radius = '9999px';
                       setTheme({...theme, buttons: {...theme.buttons, primary: {...theme.buttons.primary, shape, radius}}});
                     }}
                     className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                   >
                     <option value="straight">Reto (0px)</option>
                     <option value="rounded">Arredondado (8px)</option>
                     <option value="pill">Curvado / Pílula</option>
                   </select>

                   <label className="block text-xs text-gray-500 mb-2">Preenchimento</label>
                   <select 
                     value={theme.buttons.primary.fill} 
                     onChange={(e) => setTheme({...theme, buttons: {...theme.buttons, primary: {...theme.buttons.primary, fill: e.target.value}}})}
                     className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                   >
                     <option value="solid">Cor Sólida</option>
                     <option value="translucent">Translúcido</option>
                     <option value="gradient">Degradê</option>
                   </select>

                   <label className="block text-xs text-gray-500 mb-2">Contorno / Borda (Espessura)</label>
                   <select 
                     value={theme.buttons.primary.outlineThickness} 
                     onChange={(e) => {
                       const thick = e.target.value;
                       const border = thick === '0px' ? 'none' : `${thick} solid ${theme.buttons.primary.outlineColor}`;
                       setTheme({...theme, buttons: {...theme.buttons, primary: {...theme.buttons.primary, outlineThickness: thick, border}}});
                     }}
                     className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                   >
                     <option value="0px">Sem Contorno</option>
                     <option value="1px">Fino (1px)</option>
                     <option value="2px">Médio (2px)</option>
                     <option value="4px">Grosso (4px)</option>
                   </select>

                   <label className="block text-xs text-gray-500 mb-2">Cor do Contorno</label>
                   <div className="flex items-center gap-3">
                    <input type="color" value={theme.buttons.primary.outlineColor} 
                      onChange={(e) => {
                        const col = e.target.value;
                        const border = theme.buttons.primary.outlineThickness === '0px' ? 'none' : `${theme.buttons.primary.outlineThickness} solid ${col}`;
                        setTheme({...theme, buttons: {...theme.buttons, primary: {...theme.buttons.primary, outlineColor: col, border}}});
                      }} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                   </div>
                </div>

                <div className="border border-white/10 p-4 rounded-lg bg-black/30">
                   <h4 className="text-white font-oswald tracking-widest uppercase mb-4">Botão Secundário</h4>
                   
                   <label className="block text-xs text-gray-500 mb-2">Formato (Bordas)</label>
                   <select 
                     value={theme.buttons.secondary.shape} 
                     onChange={(e) => {
                       const shape = e.target.value;
                       let radius = '0px';
                       if (shape === 'rounded') radius = '8px';
                       if (shape === 'pill') radius = '9999px';
                       setTheme({...theme, buttons: {...theme.buttons, secondary: {...theme.buttons.secondary, shape, radius}}});
                     }}
                     className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                   >
                     <option value="straight">Reto (0px)</option>
                     <option value="rounded">Arredondado (8px)</option>
                     <option value="pill">Curvado / Pílula</option>
                   </select>

                   <label className="block text-xs text-gray-500 mb-2">Preenchimento</label>
                   <select 
                     value={theme.buttons.secondary.fill} 
                     onChange={(e) => setTheme({...theme, buttons: {...theme.buttons, secondary: {...theme.buttons.secondary, fill: e.target.value}}})}
                     className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                   >
                     <option value="solid">Cor Sólida</option>
                     <option value="translucent">Translúcido</option>
                     <option value="gradient">Degradê</option>
                   </select>

                   <label className="block text-xs text-gray-500 mb-2">Contorno / Borda (Espessura)</label>
                   <select 
                     value={theme.buttons.secondary.outlineThickness} 
                     onChange={(e) => {
                       const thick = e.target.value;
                       const border = thick === '0px' ? 'none' : `${thick} solid ${theme.buttons.secondary.outlineColor}`;
                       setTheme({...theme, buttons: {...theme.buttons, secondary: {...theme.buttons.secondary, outlineThickness: thick, border}}});
                     }}
                     className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                   >
                     <option value="0px">Sem Contorno</option>
                     <option value="1px">Fino (1px)</option>
                     <option value="2px">Médio (2px)</option>
                     <option value="4px">Grosso (4px)</option>
                   </select>

                   <label className="block text-xs text-gray-500 mb-2">Cor do Contorno</label>
                   <div className="flex items-center gap-3">
                    <input type="color" value={theme.buttons.secondary.outlineColor} 
                      onChange={(e) => {
                        const col = e.target.value;
                        const border = theme.buttons.secondary.outlineThickness === '0px' ? 'none' : `${theme.buttons.secondary.outlineThickness} solid ${col}`;
                        setTheme({...theme, buttons: {...theme.buttons, secondary: {...theme.buttons.secondary, outlineColor: col, border}}});
                      }} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                   </div>
                </div>
             </div>
          </div>
        )}

        {activeTab === 'icons' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Defina o estilo padrão de ícones em todo o sistema.</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
               {['outline', 'solid', '3d', 'emoji'].map((style) => (
                 <div 
                   key={style}
                   onClick={() => setTheme({...theme, icons: { style: style as any }})}
                   className={`border rounded-lg p-6 flex flex-col items-center gap-4 cursor-pointer transition-colors ${theme.icons?.style === style ? 'border-[#3b4cff] bg-[#1c1a8f]/15' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
                 >
                   <div className="text-4xl text-white">
                     {style === 'outline' && <i className="ph ph-star"></i>}
                     {style === 'solid' && <i className="ph-fill ph-star"></i>}
                     {style === '3d' && <span className="drop-shadow-lg">⭐</span>}
                     {style === 'emoji' && <span>⭐</span>}
                   </div>
                   <span className="font-oswald uppercase tracking-widest text-sm text-white">
                     {style === 'outline' ? 'Outline' : style === 'solid' ? 'Sólido' : style === '3d' ? '3D' : 'Emoji'}
                   </span>
                 </div>
               ))}
            </div>
          </div>
        )}

        {activeTab === 'boxes' && (
          <div className="space-y-6">
             <p className="text-gray-400 text-sm mb-6">Configure o estilo visual dos cartões (boxes).</p>
             <div className="border border-white/10 p-6 rounded-lg bg-black/30 max-w-xl">
                 <label className="block text-xs text-gray-500 mb-2">Formato (Bordas Arredondadas)</label>
                 <select 
                   value={theme.boxes?.radius} 
                   onChange={(e) => setTheme({...theme, boxes: {...theme.boxes, radius: e.target.value}})}
                   className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                 >
                   <option value="0px">Retos (0px)</option>
                   <option value="8px">Levemente Arredondados (8px)</option>
                   <option value="16px">Arredondados (16px)</option>
                   <option value="24px">Super Curvos (24px)</option>
                 </select>

                 <label className="block text-xs text-gray-500 mb-2">Preenchimento</label>
                 <select 
                   value={theme.boxes?.fillType} 
                   onChange={(e) => setTheme({...theme, boxes: {...theme.boxes, fillType: e.target.value as any}})}
                   className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                 >
                   <option value="solid">Cor Sólida</option>
                   <option value="translucent">Translúcido (com blur)</option>
                   <option value="gradient">Gradiente sutil</option>
                 </select>
                 
                 <label className="block text-xs text-gray-500 mb-2">Cor do Preenchimento</label>
                 <div className="flex items-center gap-3 mb-4">
                  <input type="color" value={theme.boxes?.fillColor} onChange={(e) => setTheme({...theme, boxes: {...theme.boxes, fillColor: e.target.value}})} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                 </div>

                 <label className="block text-xs text-gray-500 mb-2">Espessura da Borda</label>
                 <select 
                   value={theme.boxes?.borderThickness} 
                   onChange={(e) => setTheme({...theme, boxes: {...theme.boxes, borderThickness: e.target.value}})}
                   className="w-full bg-black/50 border border-white/10 p-2 text-white mb-4"
                 >
                   <option value="0px">Sem Borda</option>
                   <option value="1px">Fina (1px)</option>
                   <option value="2px">Média (2px)</option>
                 </select>

                 <label className="block text-xs text-gray-500 mb-2">Cor da Borda</label>
                 <div className="flex items-center gap-3">
                  <input type="color" value={theme.boxes?.borderColor} onChange={(e) => setTheme({...theme, boxes: {...theme.boxes, borderColor: e.target.value}})} className="w-12 h-12 bg-transparent border-0 cursor-pointer" />
                 </div>
             </div>
          </div>
        )}

        {activeTab === 'bg' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Escolha o fundo global das páginas.</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div 
                onClick={() => setTheme({...theme, background: { type: 'dark', value: '#000000' }})}
                className={`border rounded-lg p-6 flex flex-col items-center gap-4 cursor-pointer transition-colors ${theme.background.type === 'dark' ? 'border-[#3b4cff] bg-[#1c1a8f]/15' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
              >
                <div className="w-full h-12 bg-black rounded border border-white/20"></div>
                <span className="font-oswald uppercase text-white">Escuro</span>
              </div>
              <div 
                onClick={() => setTheme({...theme, background: { type: 'light', value: '#ffffff' }})}
                className={`border rounded-lg p-6 flex flex-col items-center gap-4 cursor-pointer transition-colors ${theme.background.type === 'light' ? 'border-[#3b4cff] bg-[#1c1a8f]/15' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
              >
                <div className="w-full h-12 bg-white rounded border border-gray-300"></div>
                <span className="font-oswald uppercase text-white">Claro</span>
              </div>
              <div 
                onClick={() => setTheme({...theme, background: { ...theme.background, type: 'image' }})}
                className={`border rounded-lg p-6 flex flex-col items-center gap-4 cursor-pointer transition-colors ${theme.background.type === 'image' ? 'border-[#3b4cff] bg-[#1c1a8f]/15' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
              >
                <div className="w-full h-12 bg-gray-800 rounded flex items-center justify-center">
                  <i className="ph ph-image text-xl text-white"></i>
                </div>
                <span className="font-oswald uppercase text-white">Imagem</span>
              </div>
              <div 
                onClick={() => setTheme({...theme, background: { ...theme.background, type: 'video' }})}
                className={`border rounded-lg p-6 flex flex-col items-center gap-4 cursor-pointer transition-colors ${theme.background.type === 'video' ? 'border-[#3b4cff] bg-[#1c1a8f]/15' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
              >
                <div className="w-full h-12 bg-gray-800 rounded flex items-center justify-center">
                  <i className="ph ph-video text-xl text-white"></i>
                </div>
                <span className="font-oswald uppercase text-white">Vídeo</span>
              </div>
            </div>

            {(theme.background.type === 'image' || theme.background.type === 'video') && (
              <div className="mt-6 border border-white/10 p-4 bg-black/30 rounded-lg">
                <label className="block text-xs text-gray-500 font-barlow uppercase tracking-wider mb-2">
                  URL {theme.background.type === 'image' ? 'da Imagem' : 'do Vídeo'}
                </label>
                <input 
                  type="text" 
                  value={theme.background.value} 
                  onChange={(e) => setTheme({...theme, background: { ...theme.background, value: e.target.value }})}
                  className="w-full bg-black/50 border border-white/10 p-3 text-white"
                  placeholder="https://..."
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'anim' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Configurar transições e animações entre as páginas.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {['none', 'horizontal', 'vertical', 'crossfade', 'out-in'].map((anim) => (
                  <div 
                    key={anim}
                    onClick={() => setTheme({...theme, animations: { transition: anim as any }})}
                    className={`border rounded-lg p-4 cursor-pointer transition-colors ${theme.animations.transition === anim ? 'border-[#3b4cff] bg-[#1c1a8f]/15' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h5 className="text-white font-oswald font-bold tracking-widest uppercase">
                        {anim === 'none' ? 'Sem Animação' : 
                         anim === 'horizontal' ? 'Deslizamento Horizontal' :
                         anim === 'vertical' ? 'Deslizamento Vertical' :
                         anim === 'crossfade' ? 'Fade (Esmaecimento)' : 'Out-In (Fade sequencial)'}
                      </h5>
                      {theme.animations.transition === anim && <i className="ph-fill ph-check-circle"></i>}
                    </div>
                  </div>
               ))}
            </div>
          </div>
        )}

        {activeTab === 'panels' && (
          <div className="space-y-6">
            <p className="text-gray-400 text-sm mb-6">Configure o estilo base (claro ou escuro) dos painéis de controle e cliente.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-xl">
               <div 
                 onClick={() => setTheme({...theme, panels: { theme: 'dark' }})}
                 className={`border rounded-lg p-6 flex items-center justify-between cursor-pointer transition-colors ${theme.panels?.theme === 'dark' ? 'border-[#3b4cff] bg-[#1c1a8f]/15' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
               >
                 <div className="flex items-center gap-4">
                   <div className="w-12 h-12 bg-black border border-white/20 rounded"></div>
                   <span className="font-oswald uppercase text-white tracking-widest">Escuro (Dark Mode)</span>
                 </div>
                 {theme.panels?.theme === 'dark' && <i className="ph-fill ph-check-circle text-xl"></i>}
               </div>
               <div 
                 onClick={() => setTheme({...theme, panels: { theme: 'light' }})}
                 className={`border rounded-lg p-6 flex items-center justify-between cursor-pointer transition-colors ${theme.panels?.theme === 'light' ? 'border-[#3b4cff] bg-[#1c1a8f]/15' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
               >
                 <div className="flex items-center gap-4">
                   <div className="w-12 h-12 bg-white border border-gray-300 rounded"></div>
                   <span className="font-oswald uppercase text-white tracking-widest">Claro (Light Mode)</span>
                 </div>
                 {theme.panels?.theme === 'light' && <i className="ph-fill ph-check-circle text-xl"></i>}
               </div>
            </div>
          </div>
        )}

        {activeTab === 'preset' && (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-white/10 pb-6 gap-4">
              <div>
                <h4 className="font-oswald text-2xl text-white uppercase tracking-widest mb-2">
                  Design System Oficial Atual
                </h4>
                <p className="text-gray-400 text-sm">
                  Todos os outros Design Systems legados foram removidos. Apenas o modelo oficial atual do Upgrade Club está ativo e pronto para exportação.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyDesignSystemJson}
                  className="px-4 py-2.5 rounded-lg border border-[#3b4cff]/50 bg-[#1c1a8f]/25 hover:bg-[#1c1a8f]/45 text-white font-oswald text-xs uppercase tracking-widest transition-colors cursor-pointer inline-flex items-center gap-2"
                >
                  <i className={`ph ${copiedJson ? 'ph-check' : 'ph-copy'} text-base`}></i>
                  {copiedJson ? 'JSON Copiado!' : 'Copiar JSON do Modelo'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadDesignSystemReport}
                  className="px-4 py-2.5 rounded-lg bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald text-xs uppercase tracking-widest transition-colors cursor-pointer inline-flex items-center gap-2"
                >
                  <i className="ph ph-download-simple text-base"></i>
                  Baixar Relatório (.md)
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg border border-red-500/40 bg-red-950/50 text-red-200 text-xs">
                {errorMsg}
              </div>
            )}

            {/* Card Único do Design System Oficial */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div
                className="border border-[#3b4cff] bg-[#1c1a8f]/15 rounded-xl p-6 cursor-pointer transition-all"
                onClick={() => setTheme(UPGRADE_CLUB_OFFICIAL_PRESET.theme)}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-oswald uppercase tracking-widest px-2.5 py-1 rounded bg-[#1c1a8f] text-white">
                    Único Design System Ativo
                  </span>
                  <i className="ph-fill ph-check-circle text-xl text-[#3b4cff]"></i>
                </div>
                <h5 className="text-white font-oswald font-bold text-lg tracking-widest uppercase mb-2">
                  {UPGRADE_CLUB_OFFICIAL_PRESET.name}
                </h5>
                <p className="text-gray-300 text-xs leading-relaxed mb-5">
                  {UPGRADE_CLUB_OFFICIAL_PRESET.description}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-300 font-mono">
                    <span className="w-6 h-6 rounded bg-[#000000] border border-white/20 inline-block"></span>
                    #000000
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-300 font-mono">
                    <span className="w-6 h-6 rounded bg-[#02040a] border border-white/20 inline-block"></span>
                    #02040a
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-300 font-mono">
                    <span className="w-6 h-6 rounded bg-[#1c1a8f] inline-block"></span>
                    #1c1a8f
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-300 font-mono">
                    <span className="w-6 h-6 rounded bg-[#3b4cff] inline-block"></span>
                    #3b4cff
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-300 font-mono">
                    <span className="w-6 h-6 rounded bg-[#d10a0a] inline-block"></span>
                    #d10a0a
                  </div>
                </div>
              </div>

              {/* Resumo Estrutural do Relatório para Importação */}
              <div className="border border-white/10 bg-black/40 rounded-xl p-6 space-y-3 text-xs text-gray-300">
                <h5 className="text-white font-oswald font-bold text-sm uppercase tracking-widest border-b border-white/10 pb-2">
                  Resumo dos Tokens Exportáveis
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-gray-500 uppercase text-[10px] block">Tipografia Display (H1/H2)</span>
                    <span className="text-white font-semibold">VarsityRegular (400, uppercase)</span>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase text-[10px] block">Tipografia UI / Corpo</span>
                    <span className="text-white font-semibold">Arial / DM Sans (400–800)</span>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase text-[10px] block">Boxes e Modais</span>
                    <span className="text-white font-semibold">Radius 14px • Borda 1.5px degradê • Sem sombra</span>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase text-[10px] block">Botões Primário / Vazado</span>
                    <span className="text-white font-semibold">Radius 10px • #d10a0a sólido / Neon outline</span>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase text-[10px] block">Biblioteca de Ícones</span>
                    <span className="text-white font-semibold">Phosphor Icons (@phosphor-icons/react)</span>
                  </div>
                  <div>
                    <span className="text-gray-500 uppercase text-[10px] block">Relatório Completo no Repo</span>
                    <span className="text-[#3b4cff] font-mono">docs/DESIGN_SYSTEM_MODELO.md</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
