import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, setDoc, collection, getDocs, addDoc } from 'firebase/firestore';
import { useThemeConfig, DEFAULT_THEME, UPGRADE_CLUB_OFFICIAL_PRESET, ThemeConfig } from '../../contexts/ThemeContext';
import { adminSave } from '../../utils/adminApi';

export default function AdminLayoutConfig({ onBack, activeTabId }: { onBack: () => void, activeTabId?: string }) {
  const { theme: currentTheme } = useThemeConfig();
  const [activeTab, setActiveTab] = useState(activeTabId || 'colors');
  const [theme, setTheme] = useState<ThemeConfig>(currentTheme || DEFAULT_THEME);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [presets, setPresets] = useState<{id: string, name: string, theme: any}[]>([]);
  const [newPresetName, setNewPresetName] = useState('');

  useEffect(() => {
    const loadPresets = async () => {
      try {
        const officialDocData = {
          name: UPGRADE_CLUB_OFFICIAL_PRESET.name,
          description: UPGRADE_CLUB_OFFICIAL_PRESET.description,
          theme: UPGRADE_CLUB_OFFICIAL_PRESET.theme,
          updatedAt: new Date().toISOString(),
        };

        const querySnapshot = await getDocs(collection(db, 'layout_presets'));
        const loadedPresets: {id: string, name: string, theme: any}[] = [];
        let hasOfficialInDb = false;

        querySnapshot.forEach((docSnap) => {
          if (docSnap.id === UPGRADE_CLUB_OFFICIAL_PRESET.id) {
            hasOfficialInDb = true;
          }
          if (docSnap.id !== 'orange-black-straight-line' && docSnap.data()?.theme?.preset !== 'orange-black-straight-line') {
            loadedPresets.push({ id: docSnap.id, ...(docSnap.data() as any) });
          }
        });

        // Garante que todo o layout oficial construido esteja gravado no banco de layouts
        if (!hasOfficialInDb) {
          try {
            await setDoc(doc(db, 'layout_presets', UPGRADE_CLUB_OFFICIAL_PRESET.id), officialDocData, { merge: true });
          } catch {
            await adminSave('layout_presets', UPGRADE_CLUB_OFFICIAL_PRESET.id, officialDocData);
          }
          loadedPresets.unshift({
            id: UPGRADE_CLUB_OFFICIAL_PRESET.id,
            ...officialDocData,
          });
        } else {
          try {
            await setDoc(doc(db, 'layout_presets', UPGRADE_CLUB_OFFICIAL_PRESET.id), officialDocData, { merge: true });
          } catch {
            await adminSave('layout_presets', UPGRADE_CLUB_OFFICIAL_PRESET.id, officialDocData);
          }
        }

        setPresets(loadedPresets);
      } catch (e) {
        console.error("Erro ao carregar presets", e);
      }
    };
    loadPresets();
  }, []);

  const handleSavePreset = async () => {
    if (!newPresetName.trim()) return alert("Digite um nome para o layout");
    try {
      const presetData = { name: newPresetName.trim(), theme, updatedAt: new Date().toISOString() };
      const slug = `preset_${Date.now()}`;
      try {
        const docRef = await addDoc(collection(db, 'layout_presets'), presetData);
        setPresets([...presets, { id: docRef.id, ...presetData }]);
      } catch {
        const res = await adminSave('layout_presets', slug, presetData);
        if (!res.success) throw new Error(res.error || 'Falha ao salvar preset');
        setPresets([...presets, { id: slug, ...presetData }]);
      }
      setNewPresetName('');
      alert("Layout salvo com sucesso no Banco de Layouts!");
    } catch (e) {
      console.error(e);
      alert("Erro ao salvar layout.");
    }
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
    setSaving(true);
    setSuccess(false);
    try {
      try {
        await setDoc(doc(db, 'settings', 'layout_config'), theme);
      } catch {
        const res = await adminSave('settings', 'layout_config', theme);
        if (!res.success) throw new Error(res.error || 'Erro ao gravar layout');
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar as configurações.');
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
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 border-b border-white/10 pb-6">
              <div>
                <h4 className="font-oswald text-2xl text-white uppercase tracking-widest mb-2">Banco de Layouts</h4>
                <p className="text-gray-400 text-sm">Escolha uma pré-definição de layout salva ou um dos temas originais.</p>
              </div>
              <div className="mt-4 md:mt-0 flex items-center gap-2">
                <input 
                  type="text" 
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  placeholder="Nome do novo layout..." 
                  className="bg-black/50 border border-white/10 p-2 text-white font-barlow text-sm"
                />
                <button 
                  onClick={handleSavePreset}
                  className="bg-[#d10a0a] text-white font-oswald uppercase tracking-widest px-4 py-2 hover:bg-[#b00808] transition-colors"
                >
                  Salvar Atual
                </button>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Layout Oficial Atual Upgrade Club (sempre gravado no banco de layouts e selecionado por padrão) */}
              <div 
                className={`border rounded-lg p-4 cursor-pointer transition-all ${
                  theme.preset === UPGRADE_CLUB_OFFICIAL_PRESET.theme.preset || theme.preset === UPGRADE_CLUB_OFFICIAL_PRESET.id
                    ? 'border-[#3b4cff] bg-[#1c1a8f]/20'
                    : 'border-white/10 hover:border-white/30 bg-black/30'
                }`}
                onClick={() => setTheme(UPGRADE_CLUB_OFFICIAL_PRESET.theme)}
              >
                <div className="flex items-center justify-between mb-3">
                  <h5 className="text-white font-oswald font-bold tracking-widest uppercase">
                    {UPGRADE_CLUB_OFFICIAL_PRESET.name}
                  </h5>
                  {(theme.preset === UPGRADE_CLUB_OFFICIAL_PRESET.theme.preset || theme.preset === UPGRADE_CLUB_OFFICIAL_PRESET.id) && (
                    <i className="ph-fill ph-check-circle"></i>
                  )}
                </div>
                <p className="text-gray-400 text-xs mb-4">{UPGRADE_CLUB_OFFICIAL_PRESET.description}</p>
                <div className="flex gap-2">
                  <div className="w-8 h-8 bg-[#02040a] border border-white/20 rounded"></div>
                  <div className="w-8 h-8 bg-[#1c1a8f] rounded"></div>
                  <div className="w-8 h-8 bg-[#d10a0a] rounded"></div>
                </div>
              </div>
              
              {/* The Mans */}
              <div 
                className={`border rounded-lg p-4 cursor-pointer transition-all ${theme.preset === 'the-mans' ? 'border-[#3b4cff] bg-[#1c1a8f]/15' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
                onClick={() => setTheme({
                  ...theme, 
                  preset: 'the-mans', 
                  colors: {
                    primary: '#d4af37',
                    secondary: '#8c6239',
                    backgroundPrimary: '#0f0f0e',
                    backgroundSecondary: '#181816',
                    textPrimary: '#f4f4f0',
                    textSecondary: '#a09c95',
                    lines: '#2c2824'
                  },
                  panels: { theme: 'dark' },
                  fonts: {
                    h1: { family: 'Playfair Display, serif', weight: '700', style: 'normal' },
                    h2: { family: 'Playfair Display, serif', weight: '600', style: 'normal' },
                    h3: { family: 'Playfair Display, serif', weight: '500', style: 'normal' },
                    body: { family: 'Inter, sans-serif', weight: '400', style: 'normal' }
                  },
                  buttons: {
                    primary: { shape: 'rounded', radius: '6px', fill: 'solid', outlineThickness: '0px', outlineColor: '#d4af37', border: 'none', bg: '#d4af37', text: '#000000', hoverBg: '#f4f4f0', hoverText: '#000000' },
                    secondary: { shape: 'rounded', radius: '6px', fill: 'solid', outlineThickness: '1px', outlineColor: '#d4af37', border: '1px solid #d4af37', bg: 'transparent', text: '#d4af37', hoverBg: '#d4af37', hoverText: '#000000' }
                  },
                  background: { type: 'dark', value: '#0f0f0e' }
                })}
              >
                <div className="flex items-center justify-between mb-3">
                  <h5 className="text-white font-oswald font-bold tracking-widest uppercase">The Mans</h5>
                  {theme.preset === 'the-mans' && <i className="ph-fill ph-check-circle"></i>}
                </div>
                <p className="text-gray-400 text-xs mb-4">Masculino, sóbrio e sofisticado</p>
                <div className="flex gap-2">
                  <div className="w-8 h-8 bg-[#0f0f0e] border border-white/20"></div>
                  <div className="w-8 h-8 bg-[#d4af37]"></div>
                  <div className="w-8 h-8 bg-[#8c6239]"></div>
                </div>
              </div>

              {/* Champion Blue Red */}
              <div 
                className={`border rounded-lg p-4 cursor-pointer transition-all ${theme.preset === 'champion-blue-red' ? 'border-[#3b4cff] bg-[#1c1a8f]/15' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
                onClick={() => setTheme({
                  ...theme, 
                  preset: 'champion-blue-red', 
                  colors: {
                    primary: '#0052cc',
                    secondary: '#ff003c',
                    backgroundPrimary: '#0a0f1d',
                    backgroundSecondary: '#111827',
                    textPrimary: '#ffffff',
                    textSecondary: '#9ca3af',
                    lines: '#1f2937'
                  },
                  panels: { theme: 'dark' },
                  fonts: {
                    h1: { family: 'Oswald, sans-serif', weight: '700', style: 'normal' },
                    h2: { family: 'Oswald, sans-serif', weight: '600', style: 'normal' },
                    h3: { family: 'Oswald, sans-serif', weight: '500', style: 'normal' },
                    body: { family: 'Inter, sans-serif', weight: '400', style: 'normal' }
                  },
                  buttons: {
                    primary: { shape: 'pill', radius: '9999px', fill: 'solid', outlineThickness: '0px', outlineColor: '#0052cc', border: 'none', bg: '#0052cc', text: '#ffffff', hoverBg: '#ff003c', hoverText: '#ffffff' },
                    secondary: { shape: 'pill', radius: '9999px', fill: 'solid', outlineThickness: '1px', outlineColor: '#0052cc', border: '1px solid #0052cc', bg: 'transparent', text: '#0052cc', hoverBg: '#0052cc', hoverText: '#ffffff' }
                  },
                  background: { type: 'dark', value: '#0a0f1d' }
                })}
              >
                <div className="flex items-center justify-between mb-3">
                  <h5 className="text-white font-oswald font-bold tracking-widest uppercase">Champion Blue Red</h5>
                  {theme.preset === 'champion-blue-red' && <i className="ph-fill ph-check-circle"></i>}
                </div>
                <p className="text-gray-400 text-xs mb-4">Esportivo, dinâmico e de alto impacto</p>
                <div className="flex gap-2">
                  <div className="w-8 h-8 bg-[#0a0f1d] border border-white/20"></div>
                  <div className="w-8 h-8 bg-[#0052cc]"></div>
                  <div className="w-8 h-8 bg-[#ff003c]"></div>
                </div>
              </div>
              
              {/* Rhinos Green Gold */}
              <div 
                className={`border rounded-lg p-4 cursor-pointer transition-all ${theme.preset === 'rhinos-green-gold' ? 'border-[#3b4cff] bg-[#1c1a8f]/15' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
                onClick={() => setTheme({
                  ...theme, 
                  preset: 'rhinos-green-gold', 
                  colors: {
                    primary: '#c5a059',
                    secondary: '#1b4332',
                    backgroundPrimary: '#081c15',
                    backgroundSecondary: '#0f2b20',
                    textPrimary: '#f4f9f4',
                    textSecondary: '#74c69d',
                    lines: '#1b4332'
                  },
                  panels: { theme: 'dark' },
                  fonts: {
                    h1: { family: 'Space Grotesk, sans-serif', weight: '700', style: 'normal' },
                    h2: { family: 'Space Grotesk, sans-serif', weight: '600', style: 'normal' },
                    h3: { family: 'Space Grotesk, sans-serif', weight: '500', style: 'normal' },
                    body: { family: 'Inter, sans-serif', weight: '400', style: 'normal' }
                  },
                  buttons: {
                    primary: { shape: 'rounded', radius: '8px', fill: 'solid', outlineThickness: '0px', outlineColor: '#c5a059', border: 'none', bg: '#c5a059', text: '#081c15', hoverBg: '#1b4332', hoverText: '#f4f9f4' },
                    secondary: { shape: 'rounded', radius: '8px', fill: 'solid', outlineThickness: '1px', outlineColor: '#c5a059', border: '1px solid #c5a059', bg: 'transparent', text: '#c5a059', hoverBg: '#c5a059', hoverText: '#081c15' }
                  },
                  background: { type: 'dark', value: '#081c15' }
                })}
              >
                <div className="flex items-center justify-between mb-3">
                  <h5 className="text-white font-oswald font-bold tracking-widest uppercase">Rhinos Green Gold</h5>
                  {theme.preset === 'rhinos-green-gold' && <i className="ph-fill ph-check-circle"></i>}
                </div>
                <p className="text-gray-400 text-xs mb-4">Poderoso, clássico e marcante</p>
                <div className="flex gap-2">
                  <div className="w-8 h-8 bg-[#081c15] border border-white/20"></div>
                  <div className="w-8 h-8 bg-[#c5a059]"></div>
                  <div className="w-8 h-8 bg-[#1b4332]"></div>
                </div>
              </div>
              {presets
                .filter(p => p.id !== UPGRADE_CLUB_OFFICIAL_PRESET.id && p.theme?.preset !== 'orange-black-straight-line')
                .map(p => (
                <div 
                  key={p.id}
                  className={`border rounded-lg p-4 cursor-pointer transition-all ${theme.preset === p.id ? 'border-[#3b4cff] bg-[#1c1a8f]/15' : 'border-white/10 hover:border-white/30 bg-black/30'}`}
                  onClick={() => setTheme({...p.theme, preset: p.id || 'custom'})}
                >
                  <div className="flex items-center justify-between mb-3">
                    <h5 className="text-white font-oswald font-bold tracking-widest uppercase">{p.name}</h5>
                    {theme.preset === p.id && <i className="ph-fill ph-check-circle"></i>}
                  </div>
                  <p className="text-gray-400 text-xs mb-4">Layout Personalizado</p>
                  <div className="flex gap-2">
                    <div className="w-8 h-8 border border-white/20" style={{backgroundColor: p.theme.colors?.backgroundPrimary || '#000'}}></div>
                    <div className="w-8 h-8 border border-white/20" style={{backgroundColor: p.theme.colors?.primary || '#000'}}></div>
                    <div className="w-8 h-8 border border-white/20" style={{backgroundColor: p.theme.colors?.secondary || '#000'}}></div>
                  </div>
                </div>
              ))}

            </div>
          </div>
        )}
      </div>
    </div>
  );
}
