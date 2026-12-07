import React, { useState, useEffect } from 'react';
import { Button } from '../components/ui/Button';
import { 
  Scissors, Star, CheckCircle, Info, X, Clock, CalendarBlank, WarningCircle
} from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { doc, getDoc, collection, addDoc } from 'firebase/firestore';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { SuccessDialog } from '../components/SuccessDialog';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { SEO } from '../components/seo/SEO';
import { isValidName, isValidEmail, isValidWhatsApp, formatWhatsApp, formatName, validateName, validateSobrenome, validateEmail, validatePhone } from '../utils/formValidation';

const ICON_MAP: Record<string, any> = {
  Scissors, Star, CheckCircle, Clock
};

const DEFAULT_CATEGORIES = [
  {
    id: 'barbearia-clube',
    name: 'Barbearia do Clube',
    items: [
      {
        id: 'corte-cabelo',
        name: 'Corte de Cabelo',
        icon: 'Scissors',
        valor: 'R$ 60,00',
        duracao: '40 minutos',
        capacidade: 'Atendimento Individual',
        incluso: [
          'Lavagem completa com shampoo especial',
          'Styling profissional no final',
          'Uma cerveja ou drink especial cortesia durante o corte'
        ],
        regras: [
          'Agendamento através do site com antecedência mínima de 1 hora.',
          'Sujeito a confirmação do profissional responsável.'
        ]
      },
      {
        id: 'barba-completa',
        name: 'Barba Completa',
        icon: 'Star',
        valor: 'R$ 40,00',
        duracao: '30 minutos',
        capacidade: 'Atendimento Individual',
        incluso: [
          'Procedimento clássico com toalha quente e espuma de barbear premium',
          'Aplicação de óleo pós-barba hidratante',
          'Uma cerveja ou drink especial cortesia em nosso bar'
        ],
        regras: [
          'Sujeito a confirmação imediata ou disponibilidade do profissional.'
        ]
      }
    ]
  }
];

export default function Barbearia() {
  const { config: wppConfig } = useWhatsApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('');
  const [modalItemVal, setModalItemVal] = useState('');
  const [cooldown, setCooldown] = useState(false);
  const [loadingConfig, setLoadingConfig] = useState(true);
  
  // Advanced availability integration
  const [selectedItem, setSelectedItem] = useState<any>(null);

  // Success Dialog States
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [whatsappText, setWhatsappText] = useState('');

  const [config, setConfig] = useState<any>({
    active: false,
    whatsapp: '',
    categories: []
  });

  const [emailError, setEmailError] = useState('');

  const [formData, setFormData] = useState({
    nome: '',
    sobrenome: '',
    whatsapp: '',
    email: '',
    data: '',
    hora: '15:00'
  });

  useEffect(() => {
    async function fetchConfig() {
      try {
        const d = await getDoc(doc(db, 'site-content', 'barber'));
        if (d.exists()) {
           const data = d.data();
           if (!data.categories || data.categories.length === 0) {
              data.categories = DEFAULT_CATEGORIES;
           }
           setConfig({
             active: data.active ?? false,
             categories: data.categories
           });
        } else {
           setConfig({ active: false, categories: DEFAULT_CATEGORIES });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingConfig(false);
      }
    }
    fetchConfig();
  }, []);

  const openModal = (item: any) => {
    const lastSubmission = localStorage.getItem('rg_barbearia_lock');
    const now = Date.now();

    if (lastSubmission && (now - parseInt(lastSubmission)) < 4 * 60 * 60 * 1000) {
       setCooldown(true);
       setModalOpen(true);
       return;
    }

    setSelectedItem(item);
    setModalType(item.name);
    setModalItemVal(item.valor || '');
    setCooldown(false);

    // Set default time from available times
    const defaultTime = item.horariosDisponiveis && item.horariosDisponiveis.length > 0
       ? item.horariosDisponiveis[0]
       : '15:00';

    setFormData(prev => ({ ...prev, hora: defaultTime }));
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'nome' || name === 'sobrenome') {
      setFormData({ ...formData, [name]: formatName(value) });
      return;
    }
    if (name === 'whatsapp') {
      setFormData({ ...formData, [name]: formatWhatsApp(value) });
      return;
    }
    if (name === 'email') {
      setFormData({ ...formData, [name]: value });
      if (emailError) setEmailError('');
      return;
    }
    setFormData({ ...formData, [name]: value });
  };

  // Helper to validate day of week
  const isDateAvailable = (dateStr: string) => {
    if (!dateStr || !selectedItem) return true;
    const dias = selectedItem.diasDisponiveis ?? [0, 1, 2, 3, 4, 5, 6];
    if (dias.length === 7) return true; // all days allowed
    const dateObj = new Date(dateStr + 'T00:00:00');
    const dayOfWeek = dateObj.getDay();
    return dias.includes(dayOfWeek);
  };

  const getAvailableTimes = () => {
     if (selectedItem && selectedItem.horariosDisponiveis && selectedItem.horariosDisponiveis.length > 0) {
        return selectedItem.horariosDisponiveis;
     }
     return ["15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00"];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const vNome = validateName(formData.nome, 'Nome');
    if (!vNome.isValid) {
      alert(`⚠️ ${vNome.message}`);
      return;
    }

    const vSobrenome = validateSobrenome(formData.sobrenome);
    if (!vSobrenome.isValid) {
      alert(`⚠️ ${vSobrenome.message}`);
      return;
    }

    const vEmail = validateEmail(formData.email);
    if (!vEmail.isValid) {
      setEmailError(vEmail.message);
      alert(`⚠️ ${vEmail.message}`);
      return;
    }

    const vWhats = validatePhone(formData.whatsapp);
    if (!vWhats.isValid) {
      alert(`⚠️ ${vWhats.message}`);
      return;
    }

    // Enforce weekday restriction
    if (!isDateAvailable(formData.data)) {
        const diaNomes = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
        const diasDispo = selectedItem?.diasDisponiveis || [0,1,2,3,4,5,6];
        const readableDays = diasDispo.map((d: number) => diaNomes[d]).join(', ');
        alert(`O CÓDIGO 08 APARECEU NO SISTEMA: Este parceiro/modalidade está disponível apenas em: ${readableDays}. Por favor, escolha outra data.`);
        return;
    }

    const nomeF = formatName(formData.nome);
    const sobrenomeF = formatName(formData.sobrenome);
    const emailF = formData.email.toLowerCase();

    setFormData(prev => ({...prev, nome: nomeF, sobrenome: sobrenomeF, email: emailF}));

    localStorage.setItem('rg_barbearia_lock', Date.now().toString());

    const dtH = new Date();
    const yy = dtH.getFullYear().toString().substring(2);
    const mm = String(dtH.getMonth() + 1).padStart(2, '0');
    const dd = String(dtH.getDate()).padStart(2, '0');
    const userCPF = String((formData as any)?.cpf || "").replace(/\D/g, "");
    const first3 = userCPF.length >= 3 ? userCPF.substring(0, 3) : Math.floor(100 + Math.random() * 900).toString();
    const code = `RG${yy}${mm}${dd}-${first3}B`;

     // Save lead to CRM
     try {
       await addDoc(collection(db, 'leads'), {
         name: `${nomeF} ${sobrenomeF}`,
         email: emailF,
         phone: formData.whatsapp,
         origin: `Barbearia Form: ${modalType} (Código: ${code})`,
         reservationDate: formData.data,
         reservationTime: formData.hora,
         createdAt: new Date().toISOString()
       });

       try {
         const { addOrUpdateCRMContact } = await import('../utils/crm');
         await addOrUpdateCRMContact(
           {
             nome: nomeF,
             sobrenome: sobrenomeF,
             whatsapp: formData.whatsapp,
             email: emailF,
             tags: ['RES_BARBEARIA'],
             dataAgendamento: formData.data,
             horaAgendamento: formData.hora,
             profissional: selectedItem?.profissional || '',
             comissao: Number(selectedItem?.comissao) || 0,
             valorNumerico: Number(selectedItem?.valorNumerico) || 0
           },
           'Barbearia',
           `Agendamento de barbearia para ${modalType} (Código: ${code}) agendada para ${formData.data} às ${formData.hora}.`
         );
       } catch (err) {
         console.error("Erro ao salvar no CRM", err);
       }

       // Disparar automação de e-mail ao cliente (age_solicita) e equipe (n_agendamento)
       if (emailF) {
         fetch('/api/admin/automations/trigger-flow', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({
             flowId: 'age_solicita',
             recipient: emailF.toLowerCase(),
             data: {
               nome: nomeF,
               tipo: `Barbearia (${modalType})`,
               data: formData.data,
               horario: formData.hora
             },
             idempotencyKey: `age_solicita_${code}`
           })
         }).catch(err => console.error("Erro ao disparar fluxo age_solicita:", err));
       }

       fetch('/api/admin/automations/trigger-flow', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({
           flowId: 'n_agendamento',
           recipient: 'rgbarclubleather@gmail.com',
           data: {
             nome: `${nomeF} ${sobrenomeF}`,
             telefone: formData.whatsapp,
             tipo: `Barbearia (${modalType}) - ${formData.data} ${formData.hora}`
           },
           idempotencyKey: `n_agendamento_${code}`
         })
       }).catch(err => console.error("Erro ao disparar fluxo n_agendamento:", err));

     } catch (e) {
       console.error('Error saving lead', e);
     }

    // WhatsApp Redirect text template
    let text = wppConfig?.msgBarbearia || "Oi Rick,\nFiz uma solicitação de agendamento de barbearia pelo site, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Tipo: {tipo}\n- Valor: {valor}\n- Agendamento: {data}\n- Horário: {horario}\n- Voucher: *{codigo}*";
    text = text.replace(/{nome}/gi, `${nomeF} ${sobrenomeF}`);
    text = text.replace(/{whatsapp}/gi, formData.whatsapp);
    text = text.replace(/{email}/gi, emailF);
    text = text.replace(/{tipo}/gi, modalType);
    text = text.replace(/{data}/gi, formData.data);
    text = text.replace(/{horario}/gi, formData.hora);
    text = text.replace(/{valor}/gi, modalItemVal);
    text = text.replace(/{codigo}/gi, code);
    
    setGeneratedCode(code);
    setWhatsappText(text);
    closeModal();
    setIsSuccessOpen(true);
  };

  const getTodayStr = () => new Date().toISOString().split('T')[0];

  if (loadingConfig) {
    return <div className="min-h-screen flex items-center justify-center text-[#d10a0a] bg-[#0a0a0a]"><Scissors className="animate-spin text-4xl" /></div>;
  }

  // Handle case where service page is disabled/inactive
  if (!config.active) {
    return (
      <div className="w-full flex-grow flex flex-col items-center justify-center bg-[#0a0a0a] min-h-[70vh] px-4 py-20">
        <div className="max-w-md w-full text-center border border-white/10 bg-black/40 p-8 md:p-10 flex flex-col items-center gap-6">
          <div className="w-16 h-16 rounded-full bg-[#d10a0a]/10 flex items-center justify-center text-[#d10a0a]">
             <Scissors size={36} />
          </div>
          <h2 className="font-oswald text-3xl md:text-4xl uppercase text-white tracking-widest leading-tight">Em Breve</h2>
          <p className="font-barlow text-gray-400 text-sm md:text-base leading-relaxed">
            Estamos estruturando o melhor espaço de corte clássico e barba com profissionais de primeira linha, garantindo estilo e resenha autênticos. Fique ligado, abertura em breve!
          </p>
          <div className="w-full h-px bg-white/10 my-1"></div>
           <a 
             href={`https://wa.me/${wppConfig?.centralNumber || '5511963517102'}?text=${encodeURIComponent(
               'Olá! Gostaria de saber mais informações sobre o serviço de Barbearia do clube.'
             )}`}
             target="_blank" 
             rel="noreferrer"
             className="w-full py-3 bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald text-sm uppercase tracking-widest text-center transition-all inline-block font-semibold"
           >
             Falar no WhatsApp
           </a>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex-grow flex flex-col items-center bg-[#0a0a0a]">
      <SEO 
         title={config?.seoTitle || "Barbearia & Estilo"} 
         description={config?.seoDescription || "Conheça nossos serviços de barbearia, reserve seu horário e aproveite o estilo do RG Bar Club."} 
         keywords={config?.seoKeywords}
         image={config?.seoImage}
         ogTitle={config?.ogTitle}
         noindex={config?.seoNoindex || false}
         ogDescription={config?.ogDescription}
      />
      <header className="mb-6 md:mb-10 mt-16 md:mt-20 flex flex-col items-center text-center px-4 w-full pt-6">
        <h1 className="font-alfa text-[#d10a0a] uppercase text-3xl md:text-5xl lg:text-[56px] tracking-wide text-glow leading-tight mb-3">
          Barbearia & Estilo
        </h1>
        <p className="font-oswald text-gray-400 text-xs md:text-sm uppercase tracking-[0.2em]">
          CORTE DE CABELO, BARBA E CUIDADOS PESSOAIS
        </p>
      </header>

      <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 pb-16 flex flex-col items-center gap-12 md:gap-16">
         <PromoBannerRenderer page="barbearia" position="top" />
        
        {config.categories?.map((cat: any) => (
          <section key={cat.id || cat.name} className="w-full">
            <div className="flex items-center justify-start gap-3 border-b border-white/10 pb-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-[#d10a0a]/10 flex items-center justify-center shrink-0 text-[#d10a0a]">
                <Scissors size={24} weight="duotone" />
              </div>
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase tracking-wider">{cat.name}</h2>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
                {cat.items?.map((item: any) => {
                  const ItemIcon = ICON_MAP[item.icon] || Scissors;
                  return (
                    <div key={item.id || item.name} className="bg-[#0a0a0a] border border-white/10 p-6 md:p-8 flex flex-col hover:border-[#d10a0a]/50 rounded-xl transition-all duration-300 group shadow-lg">
                      <div className="flex flex-col items-start gap-3 mb-4">
                          <div className="flex items-center gap-3">
                            <ItemIcon size={28} className="text-[#d10a0a] shrink-0" />
                            <h3 className="font-oswald text-xl md:text-2xl font-bold uppercase text-white group-hover:text-[#d10a0a] transition-colors">{item.name}</h3>
                          </div>
                      </div>
                      
                      <div className="bg-black/60 p-4 mb-6 border border-white/5 rounded-lg shadow-inner">
                          <ul className="font-barlow space-y-2.5 text-sm md:text-base text-gray-300">
                            {item.valor && <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-[#d10a0a] mt-2 shrink-0"></div><span><strong className="text-[#d10a0a] font-oswald uppercase font-normal tracking-wide">Valor:</strong> <span className="font-oswald uppercase tracking-wide text-gray-300">{item.valor}</span></span></li>}
                            {item.duracao && <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-[#d10a0a] mt-2 shrink-0"></div><span><strong className="text-[#d10a0a] font-oswald uppercase font-normal tracking-wide">Duração:</strong> <span className="font-oswald uppercase tracking-wide text-gray-300">{item.duracao}</span></span></li>}
                            {item.capacidade && <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-[#d10a0a] mt-2 shrink-0"></div><span><strong className="text-[#d10a0a] font-oswald uppercase font-normal tracking-wide">Atendimento:</strong> <span className="font-oswald uppercase tracking-wide text-gray-300">{item.capacidade}</span></span></li>}
                          </ul>
                      </div>

                      <div className="flex flex-col gap-6 mb-8 font-barlow text-sm md:text-base text-gray-300">
                          {item.incluso && item.incluso.length > 0 && (
                            <div>
                              <h4 className="font-oswald text-[#d10a0a] uppercase tracking-widest mb-3 border-b border-white/10 pb-1 text-xs">Incluso:</h4>
                              <ul className="space-y-2.5">
                                {item.incluso.map((text: string, i: number) => (
                                  <li key={i} className="flex items-start gap-3"><CheckCircle size={18} className="text-[#39b54a] shrink-0 mt-0.5" /><span className="leading-snug">{text}</span></li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {item.regras && item.regras.length > 0 && (
                            <div>
                              <h4 className="font-oswald text-[#d10a0a] uppercase tracking-widest mb-3 border-b border-white/10 pb-1 text-xs">Regras Gerais:</h4>
                              <ul className="space-y-2.5">
                                {item.regras.map((text: string, i: number) => (
                                  <li key={i} className="flex items-start gap-3"><Info size={18} className="text-gray-400 shrink-0 mt-0.5" /><span className="leading-snug">{text}</span></li>
                                ))}
                              </ul>
                            </div>
                          )}
                      </div>

                      <div className="mt-auto">
                          <Button onClick={() => openModal(item)} className="w-full !bg-[#d10a0a] !text-white hover:!bg-[#b00808] hover:!text-white transition-colors font-oswald tracking-widest font-bold min-h-[46px] rounded-lg no-neon">RESERVAR HORÁRIO</Button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>
        ))}
        {(!config.categories || config.categories.length === 0) && (
          <p className="text-gray-400 font-barlow py-20 text-center w-full">Nenhuma opção de barbearia configurada no momento.</p>
        )}
        <PromoBannerRenderer page="barbearia" position="bottom" />
      </div>

      {/* OVERLAY E MODAL FORMULARIO */}
      {modalOpen && (
        <div className="fixed inset-0 z-[110000] flex items-center justify-center p-4">
           {/* Backdrop blurred */}
           <div 
             className="absolute inset-0 bg-black/80 backdrop-blur-md"
             onClick={closeModal}
           ></div>
           
           <div className="relative w-full max-w-2xl bg-[#0a0a0a] border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden z-[101] global-responsive-modal">
              <div className="flex items-center justify-between bg-[#111] p-4 border-b border-white/10">
                 <h2 className="font-oswald text-white tracking-widest uppercase">Reserva / Agendamento de Barbearia</h2>
                 <button onClick={closeModal} className="text-white hover:text-[#d10a0a] transition-colors"><X size={24} weight="bold" /></button>
              </div>

              <div className="p-6 md:p-8 max-h-[75vh] md:max-h-[85vh] overflow-y-auto custom-scrollbar">
                 {cooldown ? (
                    <div className="flex flex-col items-center text-center gap-6 py-8">
                       <Clock size={64} className="text-[#d10a0a]" weight="duotone" />
                       <h3 className="font-oswald text-3xl uppercase tracking-widest text-[#d10a0a]">Aguarde um momento</h3>
                       <p className="font-barlow text-gray-300 text-lg max-w-md">Para evitar spam e duplicidade, aguarde algumas horas para enviar uma nova solicitação de agendamento.</p>
                       <Button onClick={closeModal} className="mt-4">Entendi</Button>
                    </div>
                 ) : (
                    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                       <p className="font-barlow text-gray-300 text-sm md:text-base mb-2">Preencha os dados abaixo para reservar seu horário de atendimento. Você será redirecionado para o WhatsApp do Clube.</p>
                       
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="flex flex-col gap-2">
                             <label className="font-oswald uppercase text-xs tracking-wide text-gray-400">Nome *</label>
                             <input type="text" name="nome" value={formData.nome} onChange={handleInputChange} required autoComplete="given-name" className="bg-[#0a0a0a] border border-white/20 p-3 w-full text-white font-barlow focus:border-[#d10a0a] outline-none transition-colors" placeholder="Nome" />
                          </div>
                          <div className="flex flex-col gap-2">
                             <label className="font-oswald uppercase text-xs tracking-wide text-gray-400">Sobrenome *</label>
                             <input type="text" name="sobrenome" value={formData.sobrenome} onChange={handleInputChange} required autoComplete="family-name" className="bg-[#0a0a0a] border border-white/20 p-3 w-full text-white font-barlow focus:border-[#d10a0a] outline-none transition-colors" placeholder="Sobrenome" />
                          </div>
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="flex flex-col gap-2">
                             <label className="font-oswald uppercase text-xs tracking-wide text-gray-400">WhatsApp (com DDD) *</label>
                             <input type="tel" name="whatsapp" value={formData.whatsapp} onChange={handleInputChange} required autoComplete="tel" className="bg-[#0a0a0a] border border-white/20 p-3 w-full text-white font-barlow focus:border-[#d10a0a] outline-none transition-colors" placeholder="(11) 98029-5452" />
                          </div>
                          <div className="flex flex-col gap-2">
                             <label className="font-oswald uppercase text-xs tracking-wide text-gray-400">E-mail *</label>
                             <input 
                               type="email" 
                               name="email" 
                               value={formData.email} 
                               onChange={handleInputChange} 
                               onBlur={() => {
                                 if (formData.email.trim()) {
                                   const v = validateEmail(formData.email);
                                   if (!v.isValid) setEmailError(v.message);
                                 }
                               }}
                               required 
                               autoComplete="email" 
                               className={`bg-[#0a0a0a] border ${emailError ? 'border-red-500 bg-red-500/5' : 'border-white/20'} p-3 w-full text-white font-barlow focus:border-[#d10a0a] outline-none transition-colors`} 
                               placeholder="seu@gmail.com" 
                             />
                             {emailError && (
                               <span className="font-barlow text-xs text-red-500 font-medium">
                                 {emailError}
                               </span>
                             )}
                          </div>
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
                          <div className="flex flex-col gap-2">
                             <label className="font-oswald uppercase text-xs tracking-wide text-gray-400">Data Desejada</label>
                             <input type="date" name="data" value={formData.data} onChange={handleInputChange} required min={getTodayStr()} className="bg-[#0a0a0a] border border-white/20 p-3 w-full text-white font-barlow focus:border-[#d10a0a] outline-none transition-colors [color-scheme:dark]" />
                          </div>
                          <div className="flex flex-col gap-2">
                             <label className="font-oswald uppercase text-xs tracking-wide text-gray-400">Horário Principal</label>
                             <select name="hora" value={formData.hora} onChange={handleInputChange} required className="bg-[#0a0a0a] border border-white/20 p-3 w-full text-white font-barlow focus:border-[#d10a0a] outline-none transition-colors">
                                  {getAvailableTimes().map((time) => (
                                     <option key={time} value={time}>{time}</option>
                                  ))}
                               </select>
                          </div>
                       </div>
                       
                       <Button type="submit" className="w-full mt-4 !font-oswald text-lg py-4 border-2">Prosseguir para WhatsApp</Button>
                    </form>
                 )}
              </div>
           </div>
        </div>
      )}

      <SuccessDialog
        isOpen={isSuccessOpen}
        onClose={() => setIsSuccessOpen(false)}
        title="Agendamento Solicitado com Sucesso!"
        message="Sua proposta de agendamento na barbearia do clube foi registrada. Para confirmar seu horário, envie os detalhes e o código gerado para o nosso WhatsApp."
        code={generatedCode}
        whatsappMessage={whatsappText}
      />
    </div>
  );
}

export const BarberPage = Barbearia;
