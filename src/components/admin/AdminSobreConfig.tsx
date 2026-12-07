import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, storage } from '../../lib/firebase';
import { ref as storageRef, uploadString, getDownloadURL } from 'firebase/storage';
import { ImageInput } from './ImageInput';
import { AdminHeader } from './ui/AdminHeader';
import { UPGRADE_CLUB_COMPANY_INFO, resolveOfficialOpeningDate } from '../../data/companyInfo';

const RODRIGO_CAMILO_IMAGE = 'https://static.wixstatic.com/media/02c8e0_5fcb275076e74ac7ad00f2ec9daa5b66~mv2.png';

export function AdminSobreConfig({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    seoTitle: 'Sobre | Upgrade Club',
    seoDescription: 'Conheça o Upgrade Club: sex club moderno, seguro e higiênico em São Paulo com 400m², labirinto cruising, 4 slings, equipamentos BDSM, Upgrade Boys e festas temáticas.',
    seoKeywords: 'upgrade club, sex club são paulo, cruising bar, fetiche, upgrade boys, clube gay sp',
    seoImage: '',
    ogTitle: '',
    ogDescription: '',
    seoNoindex: false,
    introText1: 'O Upgrade Club é um sex club com ambiente pensado em proporcionar prazer e realizar fetiches. Moderno, seguro e higiênico, é o local ideal para fodas sem compromisso, fazer amizades e quem sabe encontrar o boy sacana que você sempre quis.',
    introText2: 'Eleito o melhor sex club no Guia Gay São Paulo, une estrutura completa de 400m², programação eclética e noites temáticas com foco total em liberdade, discrição e conforto.',
    historyTitle: 'NOSSA HISTÓRIA E CONCEITO',
    historyText: 'Inaugurado em 2009 e eleito o melhor sex club no Guia Gay São Paulo, o Upgrade Club consolidou-se como referência em São Paulo para homens gays e bi maiores de 18 anos que buscam viver seus desejos e fetiches sem tabus, em um espaço moderno, seguro e higiênico.\n\nFomos pioneiros ao introduzir o conceito de Boys Interativos (Upgrade Boys), inspirado nas festas europeias “GUYS GO CRAZY”, onde o elenco de boys do clube faz apresentações e dá aquele esquenta para apimentar as noites.\n\nNossa programação é eclética e pensada para dar espaço a diversos públicos: contamos com noites temáticas fixas durante a semana e festas com temáticas variadas às sextas e sábados, acesse a agenda e fique por dentro da programação.',
    historyImage: 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg',
    discreteTitle: '400M² DE ESTRUTURA, DISCRIÇÃO E PRAZER',
    discreteText: 'São 400m² com ambientes amplos, arejados e climatizados, projetados para oferecer segurança, discrição e conforto do início ao fim da sua visita.\n\nNossa estrutura reúne bar completo, fumódromo, lounge com TVs, vestiário com armários individuais, chuveiros e duchas higiênicas, além de um completo labirinto cruising (darkroom) equipado com camão, pissing zone, 4 slings e equipamentos BDSM para você explorar seus fetiches com total liberdade.',
    discreteImage: 'https://static.wixstatic.com/media/02c8e0_4cf552f4e8f74c7ba14305d9258b8261~mv2.jpg',
    legacyTitle: '',
    legacyText: '',
    impactPhrase: 'Sem Patrulhamento\nViva o Prazer',
    impactSubtitle: '',
    impactBgImage: '',
    impactAnimate: false,
    openingDate: UPGRADE_CLUB_COMPANY_INFO.openingDateISO as string,
    spacesTitle: 'OS ESPAÇOS',
    spaces: [
      { name: 'BAR E FUMÓDROMO', description: 'Bar completo com drinks, cervejas e ambiente climatizado, além de fumódromo amplo e arejado para socializar.', image: 'https://static.wixstatic.com/media/02c8e0_4cf552f4e8f74c7ba14305d9258b8261~mv2.jpg' },
      { name: 'LOUNGE E TVs', description: 'Espaço confortável com TVs, loja e clima convidativo para quebrar o gelo, fazer amizades e entrar no clima da noite.', image: 'https://static.wixstatic.com/media/02c8e0_b492c3b4949345cc86a7195f6092d712~mv2.jpg' },
      { name: 'LABIRINTO CRUISING (4 SLINGS & BDSM)', description: 'Darkroom completo com labirinto cruising, camão, pissing zone, 4 slings e equipamentos BDSM.', image: 'https://static.wixstatic.com/media/02c8e0_b4dc28b2a5c44268b8099fa9708a3363~mv2.jpg' },
      { name: 'VESTIÁRIO E DUCHAS', description: 'Vestiário equipado com armários individuais com chave, chuveiros e duchas higiênicas para seu conforto.', image: 'https://static.wixstatic.com/media/02c8e0_71a3f0104a9c44cabd0ef65fe5d4114c~mv2.jpg' },
    ],
    teamTitle: 'QUEM FAZ A UPGRADE CLUB',
    teamSubtitle: 'Conheça quem lidera o clube e cuida do seu atendimento digital antes mesmo de você cruzar a porta.',
    team: [
      { name: 'RODRIGO CAMILO', role: 'PROPRIETÁRIO', description: 'À frente da direção do Upgrade Club, conduzindo a evolução da casa como o melhor sex club de São Paulo com foco em estrutura, liberdade e experiências fetichistas.', image: RODRIGO_CAMILO_IMAGE },
      { name: 'UEL GAMA', role: 'ASSISTENTE VIRTUAL', description: 'Responsável pelo atendimento digital do clube, tirando dúvidas sobre festas, ingressos antecipados, promoções e orientações para sua visita.', image: 'https://static.wixstatic.com/media/02c8e0_e9877defceb0441da3b0ed92ba454b59~mv2.png' }
    ]
  });

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const docRef = doc(db, 'settings', 'sobre_config');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const loaded = docSnap.data() as any;
        const normalizedTeam = Array.isArray(loaded.team)
          ? loaded.team.map((m: any) =>
              m?.name?.toUpperCase().includes('RODRIGO CAMILO') && !m.image
                ? { ...m, image: RODRIGO_CAMILO_IMAGE }
                : m
            )
          : undefined;
        setFormData(prev => ({
          ...prev,
          ...loaded,
          openingDate: resolveOfficialOpeningDate(loaded.openingDate),
          ...(normalizedTeam ? { team: normalizedTeam } : {}),
        }));
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const payload = JSON.parse(JSON.stringify(formData));
      await Promise.all([
        setDoc(doc(db, 'settings', 'sobre_config'), payload),
        setDoc(doc(db, 'settings', 'company_info'), { ...UPGRADE_CLUB_COMPANY_INFO, updatedAt: Date.now() }, { merge: true }),
      ]);
      alert('Informações da Página Sobre salvas com sucesso!');
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar configurações.');
    }
    setSaving(false);
  };

  const updateSpace = (index: number, field: string, value: string) => {
    const newSpaces = [...formData.spaces];
    newSpaces[index] = { ...newSpaces[index], [field]: value };
    setFormData({ ...formData, spaces: newSpaces });
  };

  const addSpace = () => {
    setFormData({ ...formData, spaces: [...formData.spaces, { name: '', description: '', image: '' }] });
  };

  const removeSpace = (index: number) => {
    const newSpaces = formData.spaces.filter((_, i) => i !== index);
    setFormData({ ...formData, spaces: newSpaces });
  };

  const updateTeam = (index: number, field: string, value: string) => {
    const newTeam = [...formData.team];
    newTeam[index] = { ...newTeam[index], [field]: value };
    setFormData({ ...formData, team: newTeam });
  };

  const addTeam = () => {
    setFormData({ ...formData, team: [...formData.team, { name: '', role: '', description: '', image: '' }] });
  };

  const removeTeam = (index: number) => {
    const newTeam = formData.team.filter((_, i) => i !== index);
    setFormData({ ...formData, team: newTeam });
  };

  const convertToWebP = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const MAX_SIZE = 1920;
          if (width > MAX_SIZE || height > MAX_SIZE) {
              if (width > height) {
                  height = Math.round((height * MAX_SIZE) / width);
                  width = MAX_SIZE;
              } else {
                  width = Math.round((width * MAX_SIZE) / height);
                  height = MAX_SIZE;
              }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject(new Error('Erro no Canvas'));
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/webp', 0.8));
        };
        img.onerror = () => reject(new Error('Erro ao carregar imagem'));
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>, fieldName: string, index?: number, arrayName?: 'spaces' | 'team') => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingImage(fieldName);
    try {
      const webpBase64 = await convertToWebP(file);
      const storagePath = `media/${Date.now()}_${fieldName}.webp`;
      const sRef = storageRef(storage, storagePath);
      await uploadString(sRef, webpBase64, 'data_url');
      const downloadUrl = await getDownloadURL(sRef);
      
      if (arrayName && index !== undefined) {
          if (arrayName === 'spaces') {
              updateSpace(index, 'image', downloadUrl);
          } else if (arrayName === 'team') {
              updateTeam(index, 'image', downloadUrl);
          }
      } else {
          setFormData(prev => ({ ...prev, [fieldName]: downloadUrl }));
      }
    } catch (e) {
      console.error(e);
      alert("Erro ao fazer upload da imagem.");
    } finally {
      setUploadingImage(null);
      if (event.target) event.target.value = '';
    }
  };

  if (loading) return <div className="text-[#d10a0a] font-oswald uppercase tracking-widest text-center py-10">Carregando...</div>;

  return (
    <div className="bg-[#050505] min-h-screen">
      <AdminHeader title="Sobre" onBack={onBack} onSave={() => handleSave()} saving={saving} />

      <div className="p-6 md:p-10">
        <form onSubmit={handleSave} className="space-y-10">
         
         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">Configurações Gerais</h3>
            <div className="space-y-4">
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Data de Abertura (Para cálculo do Título UPGRADE CLUB X ANOS)</label>
                  <input type="date" value={formData.openingDate} onChange={e => setFormData({...formData, openingDate: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" />
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Frase de Impacto (use Enter para quebrar de linha, o que estiver na 2ª linha terá a animação)</label>
                  <textarea value={formData.impactPhrase} onChange={e => setFormData({...formData, impactPhrase: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Subtítulo do Banner de Destaque (Opcional)</label>
                  <input type="text" value={formData.impactSubtitle || ''} onChange={e => setFormData({...formData, impactSubtitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm" />
               </div>
               <div>
                  <ImageInput value={formData.impactBgImage || ''} onChange={url => setFormData({...formData, impactBgImage: url})} folder="Sobre" label="Imagem de Fundo do Banner de Destaque (WebP)" />
               </div>
               <div className="flex items-center gap-3">
                  <input type="checkbox" id="impactAnimate" checked={formData.impactAnimate !== false} onChange={e => setFormData({...formData, impactAnimate: e.target.checked})} className="w-5 h-5 bg-black border border-white/20 text-[#d10a0a] focus:ring-[#d10a0a]" />
                  <label htmlFor="impactAnimate" className="font-oswald text-gray-400 uppercase tracking-widest text-sm cursor-pointer select-none">Ativar Animação no Banner de Destaque</label>
               </div>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">Dados Cadastrais Oficiais (CNPJ)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm font-barlow text-gray-300">
               <div><strong className="text-white">CNPJ:</strong> {UPGRADE_CLUB_COMPANY_INFO.cnpj} ({UPGRADE_CLUB_COMPANY_INFO.cnpjTipo})</div>
               <div><strong className="text-white">Razão Social:</strong> {UPGRADE_CLUB_COMPANY_INFO.razaoSocial}</div>
               <div><strong className="text-white">Nome Fantasia:</strong> {UPGRADE_CLUB_COMPANY_INFO.nomeFantasia}</div>
               <div><strong className="text-white">Situação Cadastral:</strong> {UPGRADE_CLUB_COMPANY_INFO.situacaoCadastral}</div>
               <div><strong className="text-white">Data de Abertura:</strong> {UPGRADE_CLUB_COMPANY_INFO.dataAbertura}</div>
               <div><strong className="text-white">Porte / Natureza:</strong> {UPGRADE_CLUB_COMPANY_INFO.porteNaturezaJuridica}</div>
               <div><strong className="text-white">Capital Social:</strong> {UPGRADE_CLUB_COMPANY_INFO.capitalSocial}</div>
               <div><strong className="text-white">CNAE Principal:</strong> {UPGRADE_CLUB_COMPANY_INFO.cnaePrincipal}</div>
               <div className="md:col-span-2"><strong className="text-white">Endereço:</strong> {UPGRADE_CLUB_COMPANY_INFO.enderecoMatriz}</div>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">Introdução</h3>
            <div className="space-y-4">
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Texto de Introdução 1</label>
                  <textarea value={formData.introText1} onChange={e => setFormData({...formData, introText1: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Texto de Introdução 2</label>
                  <textarea value={formData.introText2} onChange={e => setFormData({...formData, introText2: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
               </div>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">Nossa História</h3>
            <div className="space-y-4">
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título História</label>
                  <input type="text" value={formData.historyTitle} onChange={e => setFormData({...formData, historyTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" />
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Texto História</label>
                  <textarea value={formData.historyText} onChange={e => setFormData({...formData, historyText: e.target.value})} className="w-full h-48 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
               </div>
               <div>
                  <ImageInput value={formData.historyImage} onChange={url => setFormData({...formData, historyImage: url})} folder="Sobre" label="Imagem: Nossa História (WebP)" />
               </div>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">Discreto por Fora</h3>
            <div className="space-y-4">
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título</label>
                  <input type="text" value={formData.discreteTitle} onChange={e => setFormData({...formData, discreteTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" />
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Texto</label>
                  <textarea value={formData.discreteText} onChange={e => setFormData({...formData, discreteText: e.target.value})} className="w-full h-48 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
               </div>
               <div>
                  <ImageInput value={Array.isArray(formData.discreteImage) ? formData.discreteImage[0] : formData.discreteImage} onChange={url => setFormData({...formData, discreteImage: url})} folder="Sobre" label="Imagem (WebP)" />
               </div>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald md:font-alfa font-bold text-xl uppercase tracking-widest text-[#d10a0a] mb-4">Comunidade e Legado</h3>
            <div className="space-y-4">
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título</label>
                  <input type="text" value={formData.legacyTitle} onChange={e => setFormData({...formData, legacyTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" />
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Texto</label>
                  <textarea value={formData.legacyText} onChange={e => setFormData({...formData, legacyText: e.target.value})} className="w-full h-48 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
               </div>
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-oswald md:font-alfa font-bold text-xl uppercase tracking-widest text-[#d10a0a]">Equipe</h3>
                <button type="button" onClick={addTeam} className="bg-[#d10a0a] text-white font-oswald uppercase text-xs px-4 py-2 hover:bg-[#b00808] transition-colors">
                    + Add Membro
                </button>
            </div>
            <div className="mb-4 space-y-4">
                <div>
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Seção</label>
                    <input type="text" value={formData.teamTitle} onChange={e => setFormData({...formData, teamTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" />
                </div>
                <div>
                    <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Subtítulo da Seção</label>
                    <textarea value={formData.teamSubtitle} onChange={e => setFormData({...formData, teamSubtitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" />
                </div>
            </div>
            <div className="space-y-6">
               {formData.team.map((member, idx) => (
                 <div key={idx} className="bg-[#0A0A0A] border border-white/5 p-4 relative">
                   <button type="button" onClick={() => removeTeam(idx)} className="absolute top-2 right-2 text-red-500 hover:text-red-400"><i className="ph ph-trash"></i></button>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div>
                         <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Nome</label>
                         <input type="text" value={member.name} onChange={e => updateTeam(idx, 'name', e.target.value)} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none text-sm" />
                      </div>
                      <div>
                         <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Função / Cargo</label>
                         <input type="text" value={member.role} onChange={e => updateTeam(idx, 'role', e.target.value)} className="w-full bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none text-sm" />
                      </div>
                      <div className="md:col-span-2">
                         <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs mb-2">Descrição Curta</label>
                         <textarea value={member.description} onChange={e => updateTeam(idx, 'description', e.target.value)} className="w-full h-20 bg-black border border-white/20 p-3 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
                      </div>
                      <div className="md:col-span-2">
                         <ImageInput value={member.image} onChange={url => updateTeam(idx, 'image', url)} folder="Sobre" label="Imagem do Membro" />
                      </div>
                   </div>
                 </div>
               ))}
            </div>
         </section>

         <section className="border border-white/10 p-6 bg-black">
            <h3 className="font-oswald text-xl uppercase tracking-widest text-[#d10a0a] mb-4">SEO e Compartilhamento Social</h3>
            <div className="space-y-4">
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título da Página (SEO)</label>
                  <input type="text" value={formData.seoTitle || ''} onChange={e => setFormData({...formData, seoTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Sobre | Upgrade Club" />
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição da Página (SEO)</label>
                  <textarea value={formData.seoDescription || ''} onChange={e => setFormData({...formData, seoDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm"></textarea>
               </div>
               <div>
                  <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Palavras-chave (SEO)</label>
                  <input type="text" value={formData.seoKeywords || ''} onChange={e => setFormData({...formData, seoKeywords: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" />
               </div>
               <div>
                  <label className="flex items-center space-x-3 cursor-pointer mt-4">
                     <input type="checkbox" checked={formData.seoNoindex || false} onChange={e => setFormData({...formData, seoNoindex: e.target.checked})} className="form-checkbox h-5 w-5 text-[#d10a0a] bg-black border-white/20" />
                     <span className="font-oswald text-gray-400 uppercase tracking-widest text-sm">Ocultar dos motores de busca (NoIndex)</span>
                  </label>
               </div>
               <div className="pt-4 border-t border-white/10">
                  <h4 className="font-oswald text-lg text-white mb-4">Open Graph (Facebook, WhatsApp, Twitter)</h4>
                  <div className="space-y-4">
                     <div>
                        <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Título de Compartilhamento (OG Title)</label>
                        <input type="text" value={formData.ogTitle || ''} onChange={e => setFormData({...formData, ogTitle: e.target.value})} className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none" placeholder="Opcional. Se vazio, usará o título SEO." />
                     </div>
                     <div>
                        <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2">Descrição de Compartilhamento (OG Description)</label>
                        <textarea value={formData.ogDescription || ''} onChange={e => setFormData({...formData, ogDescription: e.target.value})} className="w-full h-24 bg-black border border-white/20 p-4 text-white focus:border-[#d10a0a] outline-none font-barlow text-sm" placeholder="Opcional. Se vazio, usará a descrição SEO."></textarea>
                     </div>
                     <div>
                        <ImageInput value={formData.seoImage || ''} onChange={url => setFormData({...formData, seoImage: url})} folder="SEO" label="Thumbnail de Compartilhamento (OG Image - 1200x630px)" />
                     </div>
                  </div>
               </div>
            </div>
         </section>

         <button type="submit" disabled={saving} className="hidden">

         </button>
      </form>
      </div>
    </div>
  );
}
