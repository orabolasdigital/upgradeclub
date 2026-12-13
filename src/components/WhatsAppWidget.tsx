import React, { useState, useEffect } from 'react';
import { WhatsappLogo, X, PaperPlaneRight } from '@phosphor-icons/react';
import { motion, AnimatePresence } from 'motion/react';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { validatePhone, formatPhone, isValidName, formatName } from '../utils/formValidation';
import { BRAND_LOGOS } from '../data/assets';

const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycby3c2-S6G68Mv7kO07MIf4yA_eEItGz33V2cEOfn3F33tBv3wT1L-Y51gC5aTjQ22F6qA/exec";
const WHATSAPP_ATTENDANT_IMAGE = "https://static.wixstatic.com/media/02c8e0_e9877defceb0441da3b0ed92ba454b59~mv2.png";

function RickAvatar({ size = "sm" }: { size?: "sm" | "md" }) {
  const dim = size === "md" ? "w-10 h-10 border-2 border-[#25D366]" : "w-8 h-8 border border-white/10";
  const [imgSrc, setImgSrc] = useState<string>(WHATSAPP_ATTENDANT_IMAGE);

  return (
    <div className={`${dim} rounded-full overflow-hidden bg-black shrink-0 relative flex items-center justify-center`}>
      <img
        src={imgSrc}
        referrerPolicy="no-referrer"
        onError={() => {
          if (imgSrc !== BRAND_LOGOS.squareColor) {
            setImgSrc(BRAND_LOGOS.squareColor);
          }
        }}
        alt="Uel Gama"
        className="w-full h-full object-cover object-top"
      />
    </div>
  );
}



export function WhatsAppWidget() {
  const { config: wppConfig } = useWhatsApp();
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [step, setStep] = useState(1);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    subject: '',
    visitorType: ''
  });

  const [errors, setErrors] = useState({
    name: '',
    phone: '',
    subject: '',
    visitorType: ''
  });

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    const handleCartToggle = (e: any) => setIsCartOpen(e.detail);
    const handleOpenWidget = () => setIsOpen(true);
    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('cartToggled', handleCartToggle);
    window.addEventListener('openWhatsAppWidget', handleOpenWidget);
    return () => {
       window.removeEventListener('resize', handleResize);
       window.removeEventListener('cartToggled', handleCartToggle);
       window.removeEventListener('openWhatsAppWidget', handleOpenWidget);
    };
  }, []);

  useEffect(() => {
    if (messagesEndRef.current) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [step, isOpen]);

  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhone(e.target.value);
    setFormData(prev => ({ ...prev, phone: formatted }));
    setErrors(prev => ({ ...prev, phone: '' }));
  };

  const handleNextName = () => {
    const nameVal = formData.name.trim();
    if (!nameVal || !isValidName(nameVal)) {
      setErrors(prev => ({ ...prev, name: 'Por favor, informe seu nome completo (apenas letras, mín. 3).' }));
      return;
    }
    setFormData(prev => ({ ...prev, name: formatName(nameVal) }));
    setErrors(prev => ({ ...prev, name: '' }));
    setStep(2);
  };

  const handleNextPhone = () => {
    const phoneVal = formData.phone.trim();
    const vPhone = validatePhone(phoneVal);
    if (!vPhone.isValid) {
      setErrors(prev => ({ ...prev, phone: vPhone.message }));
      return;
    }
    setFormData(prev => ({ ...prev, phone: vPhone.formatted }));
    setErrors(prev => ({ ...prev, phone: '' }));
    setStep(3);
  };

  const handleNextSubject = (val: string) => {
    if (!val) {
      setErrors(prev => ({ ...prev, subject: 'Selecione o assunto.' }));
      return;
    }
    setFormData(prev => ({ ...prev, subject: val }));
    setErrors(prev => ({ ...prev, subject: '' }));
    setStep(4);
  };

  const handleSelectVisitorType = (val: string) => {
    setFormData(prev => ({ ...prev, visitorType: val }));
    setErrors(prev => ({ ...prev, visitorType: '' }));
    setStep(5);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    
    const newErrors = {
      name: '',
      phone: '',
      subject: '',
      visitorType: ''
    };

    let hasError = false;

    if (!formData.name.trim() || !isValidName(formData.name)) {
      setStep(1);
      newErrors.name = 'Por favor, informe seu nome completo.';
      hasError = true;
    } else if (!formData.phone.trim()) {
      setStep(2);
      newErrors.phone = 'WhatsApp é obrigatório.';
      hasError = true;
    } else {
      const vPhone = validatePhone(formData.phone);
      if (!vPhone.isValid) {
        setStep(2);
        newErrors.phone = vPhone.message;
        hasError = true;
      }
    }
    
    if (!hasError && !formData.subject) {
      setStep(3);
      newErrors.subject = 'Selecione o assunto do seu contato.';
      hasError = true;
    } else if (!hasError && !formData.visitorType) {
      setStep(4);
      newErrors.visitorType = 'Selecione o tipo de visitante.';
      hasError = true;
    }

    if (hasError) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);

    try {
      // 1. Sincronizar com a planilha Google Script (preservando integração legada)
      const params = new URLSearchParams();
      params.append("Data de Cadastro", new Date().toLocaleDateString('pt-BR'));
      params.append("Nome", formData.name.trim());
      params.append("Whatsapp", formData.phone.replace(/\D/g, ''));
      params.append("Origem", "Formulário WhatsApp Site");
      params.append("Acao", "LeadWhatsApp"); 
      params.append("Assunto", formData.subject);
      params.append("Status", formData.visitorType === 'Sou cliente' ? 'Cliente' : 'Novo Visitante');

      await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString()
      }).catch(err => console.error("Erro salvando lead planilha", err));

      // 2. Sincronizar com o CRM interno (preservando integração legada)
      const { addOrUpdateCRMContact } = await import('../utils/crm');
      await addOrUpdateCRMContact(
         {
             nome: formData.name.trim(),
             whatsapp: formData.phone.replace(/\D/g, ''),
             assuntoWhatsApp: formData.subject,
             tags: [formData.visitorType]
         },
         'WhatsApp',
         `Contato recebido via Formulário WhatsApp (Assunto: ${formData.subject} | Tipo: ${formData.visitorType})`
      ).catch(err => console.error("Erro salvando lead no CRM", err));

      // 3. Sincronizar com Google Planilhas via backend
      await fetch('/api/sheets/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'WhatsApp',
          data: {
            nome: formData.name.trim(),
            whatsapp: formData.phone.replace(/\D/g, ''),
            email: '',
            assunto: formData.subject,
            classificacao: formData.visitorType === 'Sou cliente' ? 'sou cliente' : 'sou novo',
            origem: 'WhatsApp'
          }
        })
      }).catch(err => console.error("Erro salvando lead no Google Sheets", err));

      // 4. Disparar automação de e-mail de notificação interna (n_whatsapp)
      const cleanPhone = formData.phone.replace(/\D/g, '');
      const timeBucket = Math.floor(Date.now() / (10 * 60 * 1000));
      const idempotencyKey = `n_whatsapp_${cleanPhone}_${timeBucket}`;

      fetch('/api/admin/automations/trigger-flow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          flowId: 'n_whatsapp',
          recipient: 'contato@upgradeclub.com.br',
          data: {
            nome: formData.name.trim(),
            telefone: formData.phone,
            assunto: formData.subject
          },
          idempotencyKey
        })
      }).catch(err => console.error("Erro ao disparar fluxo n_whatsapp:", err));

    } catch (err) {
      console.error("Erro no processamento do lead", err);
    } finally {
      setLoading(false);
      setIsOpen(false);

      // 3. Formatar a mensagem de WhatsApp respeitando a configuração do painel
      let textMessage = (wppConfig as any)?.msgGeral || 'Oi Uel,\nVim pelo site!\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Assunto: {assunto}\n- Tipo: {classificacao}';
      textMessage = textMessage
        .replace(/{nome}/gi, formData.name.trim())
        .replace(/{whatsapp}/gi, formData.phone)
        .replace(/{assunto}/gi, formData.subject)
        .replace(/{classificacao}/gi, formData.visitorType)
        .replace(/{tipo}/gi, formData.visitorType);
      
      const cleanCentralNum = ((wppConfig as any)?.centralNumber || '5511963517102').replace(/\D/g, '');
      window.open(`https://wa.me/${cleanCentralNum}?text=${encodeURIComponent(textMessage)}`, '_blank');
      
      // Limpar formulário
      setFormData({
        name: '',
        phone: '',
        subject: '',
        visitorType: ''
      });
      setStep(1);
    }
  };

  // Obter assuntos cadastrados no painel administrativo (ou usar o fallback original)
  const availableSubjects = (wppConfig as any)?.subjects || [
    'Locação do clube',
    'Gravação de conteúdo',
    'Sobre os eventos',
    'Fazer parceria',
    'Dúvidas gerais'
  ];

  // Mobile fixed bar (always green, no orange, visible when not open)
  if (isMobile) {
    return (
      <>
        {!isOpen && (
          <div id="wpp-mobile-bar" className={`fixed bottom-0 left-0 right-0 z-[999] bg-[#0a0a0a] pb-4 pt-1 flex justify-center transition-transform duration-300 ${isCartOpen ? 'translate-y-full' : 'translate-y-0'}`}>
             <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#25D366] to-transparent"></div>
             <div className="w-full px-4 mt-2">
               <button 
                 id="wpp-btn-open-mobile"
                 onClick={() => setIsOpen(true)}
                 className="w-full bg-[#25D366] hover:bg-[#20bd5c] text-white font-barlow font-bold text-sm uppercase tracking-[0.1em] py-3.5 flex items-center justify-center gap-2 rounded-md shadow-[0_0_15px_rgba(37,211,102,0.3)] transition-all"
               >
                 <WhatsappLogo size={22} weight="fill" />
                 Falar no WhatsApp
               </button>
             </div>
          </div>
        )}

        <AnimatePresence>
          {isOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsOpen(false)}
                className="fixed inset-0 bg-black/60 z-[105] backdrop-blur-[2px]"
              />
              <motion.div
                id="wpp-modal-form"
                initial={{ opacity: 0, y: "100%" }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: "100%" }}
                transition={{ type: "spring", damping: 28, stiffness: 300 }}
                className="fixed z-[110] bg-[#0b141a] border border-white/10 flex flex-col shadow-2xl overflow-hidden bottom-0 left-0 right-0 h-[85vh] max-h-[620px] rounded-t-2xl rounded-b-none border-b-0"
                style={{ bottom: 0 }}
              >
              {/* Cabeçalho */}
              <div className="bg-[#141414] border-b border-white/10 py-4 px-5 flex items-center justify-between shrink-0">
                 <div className="flex items-center gap-3">
                    <RickAvatar size="md" />
                    <div>
                      <h3 className="font-oswald text-sm text-[#25D366] uppercase tracking-wider font-bold">Uel Gama</h3>
                      <p className="text-[10px] flex items-center text-gray-400 font-barlow tracking-wide">
                        <span className="w-2 h-2 bg-[#00e676] rounded-full mr-1 animate-pulse"></span>
                        online • responde rápido
                      </p>
                    </div>
                 </div>
                 <button id="wpp-btn-close" onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-[#25D366] shrink-0 p-1 transition-colors cursor-pointer">
                   <X size={24} />
                 </button>
              </div>

              {/* Corpo da Conversa / Chat */}
              <form onSubmit={handleSubmit} className="flex-1 p-4 overflow-y-auto flex flex-col gap-4 font-barlow bg-[#080d11] custom-scrollbar pb-10">
                {/* Mensagem 1: Rick - Boas Vindas */}
                <div className="flex gap-2 items-end max-w-[85%] self-start">
                  <RickAvatar size="sm" />
                  <div className="bg-[#1f2c34] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-bl-none text-sm relative shadow-md">
                    <p>Oi, me informe seus dados para a gente iniciar a conversa.</p>
                  </div>
                </div>

                {/* Campo Nome (Ativo no Step 1) */}
                {step === 1 && (
                  <div className="flex flex-col gap-2 pl-10">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Digite seu nome aqui"
                        value={formData.name}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, name: formatName(e.target.value) }));
                          setErrors(prev => ({ ...prev, name: '' }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleNextName();
                          }
                        }}
                        className={`flex-1 bg-black/40 border ${errors.name ? 'border-red-500' : 'border-white/10 focus:border-[#25D366]'} text-white px-4 py-3 text-sm outline-none transition-colors rounded-xl`}
                      />
                      <button
                        type="button"
                        onClick={handleNextName}
                        className="w-11 h-11 bg-[#25D366] hover:bg-[#20bd5c] text-white rounded-xl flex items-center justify-center shrink-0 transition-all shadow-[0_2px_8px_rgba(37,211,102,0.2)] cursor-pointer"
                      >
                        <PaperPlaneRight size={18} weight="fill" />
                      </button>
                    </div>
                    {errors.name && <span className="text-[11px] text-red-500">{errors.name}</span>}
                  </div>
                )}

                {/* Mensagem Enviada: Nome */}
                {step > 1 && (
                  <div className="flex justify-end w-full">
                    <div className="bg-[#005c4b] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-br-none text-sm relative shadow-md flex items-center gap-2 max-w-[85%]">
                      <span>{formData.name}</span>
                      <button 
                        type="button" 
                        onClick={() => setStep(1)}
                        className="text-[10px] text-emerald-300 hover:underline cursor-pointer ml-2 shrink-0 font-bold"
                      >
                        (editar)
                      </button>
                    </div>
                  </div>
                )}

                {/* Mensagem 2: Rick - WhatsApp */}
                {step >= 2 && (
                  <div className="flex gap-2 items-end max-w-[85%] self-start">
                    <RickAvatar size="sm" />
                    <div className="bg-[#1f2c34] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-bl-none text-sm relative shadow-md">
                      <p>Me informe seu WhatsApp.</p>
                    </div>
                  </div>
                )}

                {/* Campo WhatsApp (Ativo no Step 2) */}
                {step === 2 && (
                  <div className="flex flex-col gap-2 pl-10">
                    <div className="flex gap-2">
                      <input
                        type="tel"
                        placeholder="(11) 98029-5452"
                        value={formData.phone}
                        onChange={handlePhoneInput}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleNextPhone();
                          }
                        }}
                        className={`flex-1 bg-black/40 border ${errors.phone ? 'border-red-500' : 'border-white/10 focus:border-[#25D366]'} text-white px-4 py-3 text-sm outline-none transition-colors rounded-xl`}
                      />
                      <button
                        type="button"
                        onClick={handleNextPhone}
                        className="w-11 h-11 bg-[#25D366] hover:bg-[#20bd5c] text-white rounded-xl flex items-center justify-center shrink-0 transition-all shadow-[0_2px_8px_rgba(37,211,102,0.2)] cursor-pointer"
                      >
                        <PaperPlaneRight size={18} weight="fill" />
                      </button>
                    </div>
                    {errors.phone && <span className="text-[11px] text-red-500">{errors.phone}</span>}
                  </div>
                )}

                {/* Mensagem Enviada: WhatsApp */}
                {step > 2 && (
                  <div className="flex justify-end w-full">
                    <div className="bg-[#005c4b] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-br-none text-sm relative shadow-md flex items-center gap-2 max-w-[85%]">
                      <span>{formData.phone}</span>
                      <button 
                        type="button" 
                        onClick={() => setStep(2)}
                        className="text-[10px] text-emerald-300 hover:underline cursor-pointer ml-2 shrink-0 font-bold"
                      >
                        (editar)
                      </button>
                    </div>
                  </div>
                )}

                {/* Mensagem 3: Rick - Assunto */}
                {step >= 3 && (
                  <div className="flex gap-2 items-end max-w-[85%] self-start">
                    <RickAvatar size="sm" />
                    <div className="bg-[#1f2c34] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-bl-none text-sm relative shadow-md">
                      <p>Selecione o assunto.</p>
                    </div>
                  </div>
                )}

                {/* Campo Assunto (Ativo no Step 3) */}
                {step === 3 && (
                  <div className="flex flex-col gap-2 pl-10">
                    <div className="flex gap-2">
                      <div className="flex-1 relative">
                        <select
                          value={formData.subject}
                          onChange={(e) => {
                            handleNextSubject(e.target.value);
                          }}
                          className={`w-full bg-[#0b141a] border ${errors.subject ? 'border-red-500' : 'border-white/10 focus:border-[#25D366]'} text-white px-4 py-3 text-sm outline-none transition-colors rounded-xl appearance-none cursor-pointer`}
                        >
                          <option value="" className="bg-[#0b141a] text-gray-500">Selecione o assunto...</option>
                          {availableSubjects.map((subj: string, idx: number) => (
                            <option key={idx} value={subj} className="bg-[#0b141a] text-white">{subj}</option>
                          ))}
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                          ▼
                        </div>
                      </div>
                    </div>
                    {errors.subject && <span className="text-[11px] text-red-500">{errors.subject}</span>}
                  </div>
                )}

                {/* Mensagem Enviada: Assunto */}
                {step > 3 && (
                  <div className="flex justify-end w-full">
                    <div className="bg-[#005c4b] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-br-none text-sm relative shadow-md flex items-center gap-2 max-w-[85%]">
                      <span>{formData.subject}</span>
                      <button 
                        type="button" 
                        onClick={() => setStep(3)}
                        className="text-[10px] text-emerald-300 hover:underline cursor-pointer ml-2 shrink-0 font-bold"
                      >
                        (editar)
                      </button>
                    </div>
                  </div>
                )}

                {/* Mensagem 4: Rick - Conhece o RG */}
                {step >= 4 && (
                  <div className="flex gap-2 items-end max-w-[85%] self-start">
                    <RickAvatar size="sm" />
                    <div className="bg-[#1f2c34] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-bl-none text-sm relative shadow-md">
                      <p>Você já conhece o RG?</p>
                    </div>
                  </div>
                )}

                {/* Campo Tipo de Visitante (Ativo no Step 4) */}
                {step === 4 && (
                  <div className="flex flex-col gap-2 pl-10">
                    <div className="flex flex-col gap-3 w-full">
                      <button
                        type="button"
                        onClick={() => handleSelectVisitorType('Sou novo')}
                        className={`w-full border-2 py-3 px-4 rounded-xl font-oswald uppercase tracking-wider text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer
                          ${formData.visitorType === 'Sou novo' 
                            ? 'bg-[#25D366] border-[#25D366] text-black shadow-[0_2px_8px_rgba(37,211,102,0.3)]' 
                            : 'bg-black/30 border-white/10 text-white hover:border-[#25D366] hover:text-[#25D366]'}`}
                      >
                        <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${formData.visitorType === 'Sou novo' ? 'border-black bg-black' : 'border-white/40'}`}>
                          {formData.visitorType === 'Sou novo' && <span className="w-1.5 h-1.5 rounded-full bg-[#25D366]"></span>}
                        </span>
                        Sou novo
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectVisitorType('Sou cliente')}
                        className={`w-full border-2 py-3 px-4 rounded-xl font-oswald uppercase tracking-wider text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer
                          ${formData.visitorType === 'Sou cliente' 
                            ? 'bg-[#25D366] border-[#25D366] text-black shadow-[0_2px_8px_rgba(37,211,102,0.3)]' 
                            : 'bg-black/30 border-white/10 text-white hover:border-[#25D366] hover:text-[#25D366]'}`}
                      >
                        <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${formData.visitorType === 'Sou cliente' ? 'border-black bg-black' : 'border-white/40'}`}>
                          {formData.visitorType === 'Sou cliente' && <span className="w-1.5 h-1.5 rounded-full bg-[#25D366]"></span>}
                        </span>
                        Sou cliente
                      </button>
                    </div>
                    {errors.visitorType && <span className="text-[11px] text-red-500">{errors.visitorType}</span>}
                  </div>
                )}

                {/* Mensagem Enviada: Tipo de Visitante */}
                {step > 4 && (
                  <div className="flex justify-end w-full">
                    <div className="bg-[#005c4b] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-br-none text-sm relative shadow-md flex items-center gap-2 max-w-[85%]">
                      <span>{formData.visitorType}</span>
                      <button 
                        type="button" 
                        onClick={() => setStep(4)}
                        className="text-[10px] text-emerald-300 hover:underline cursor-pointer ml-2 shrink-0 font-bold"
                      >
                        (editar)
                      </button>
                    </div>
                  </div>
                )}

                {/* Botão Final (Ativo no Step 5) */}
                {step === 5 && (
                  <div className="pl-10 mt-2">
                    <button
                      type="submit"
                      id="wpp-btn-submit"
                      disabled={loading}
                      className="w-full bg-[#25D366] hover:bg-[#20bd5c] text-white font-oswald font-bold uppercase tracking-wider py-4 rounded-xl flex justify-center items-center gap-2 shadow-[0_4px_15px_rgba(37,211,102,0.3)] transition-all cursor-pointer disabled:opacity-50"
                    >
                      {loading ? (
                        <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      ) : (
                        <>
                          <WhatsappLogo size={20} weight="fill" />
                          Iniciar Atendimento
                        </>
                      )}
                    </button>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </form>
            </motion.div>
            </>
          )}
        </AnimatePresence>
      </>
    );
  }

  // Desktop Render
  return (
    <div id="wpp-widget-container" className={`transition-transform duration-300 ${isCartOpen && !isMobile ? '-translate-x-[400px]' : ''}`}>
      <AnimatePresence>
        {!isOpen && !isMobile && (
          <motion.button
            id="wpp-btn-open-desktop"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 z-[999] w-16 h-16 bg-[#25D366] text-white rounded-full flex items-center justify-center shadow-[0_4px_20px_rgba(37,211,102,0.4)] hover:scale-110 transition-transform cursor-pointer"
            title="Falar no WhatsApp"
            aria-label="Abrir atendimento no WhatsApp"
          >
            <WhatsappLogo size={32} weight="fill" className="no-icon-grad text-white" data-icon-keep="true" />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="wpp-modal-form"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed z-[1000] bg-[#0b141a] border border-white/10 flex flex-col shadow-2xl overflow-hidden bottom-0 right-4 md:right-8 w-[380px] h-[560px] max-h-[90vh] rounded-t-2xl rounded-b-none border-b-0"
            style={{ bottom: 0 }}
          >
            {/* Cabeçalho */}
            <div className="bg-[#141414] border-b border-white/10 py-4 px-5 flex items-center justify-between shrink-0">
               <div className="flex items-center gap-3">
                  <RickAvatar size="md" />
                  <div>
                    <h3 className="font-oswald text-sm text-[#25D366] uppercase tracking-wider font-bold">Uel Gama</h3>
                    <p className="text-[10px] flex items-center text-gray-400 font-barlow tracking-wide">
                      <span className="w-2 h-2 bg-[#00e676] rounded-full mr-1 animate-pulse"></span>
                      online • responde rápido
                    </p>
                  </div>
               </div>
               <button id="wpp-btn-close" onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-[#25D366] shrink-0 p-1 transition-colors cursor-pointer">
                 <X size={24} />
               </button>
            </div>

            {/* Corpo da Conversa / Chat */}
            <form onSubmit={handleSubmit} className="flex-1 p-4 overflow-y-auto flex flex-col gap-4 font-barlow bg-[#080d11] custom-scrollbar">
              {/* Mensagem 1: Rick - Boas Vindas */}
              <div className="flex gap-2 items-end max-w-[85%] self-start">
                <RickAvatar size="sm" />
                <div className="bg-[#1f2c34] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-bl-none text-sm relative shadow-md">
                  <p>Oi, me informe seus dados para a gente iniciar a conversa.</p>
                </div>
              </div>

              {/* Campo Nome (Ativo no Step 1) */}
              {step === 1 && (
                <div className="flex flex-col gap-2 pl-10">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Digite seu nome aqui"
                      value={formData.name}
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, name: formatName(e.target.value) }));
                        setErrors(prev => ({ ...prev, name: '' }));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleNextName();
                        }
                      }}
                      className={`flex-1 bg-black/40 border ${errors.name ? 'border-red-500' : 'border-white/10 focus:border-[#25D366]'} text-white px-4 py-3 text-sm outline-none transition-colors rounded-xl`}
                    />
                    <button
                      type="button"
                      onClick={handleNextName}
                      className="w-11 h-11 bg-[#25D366] hover:bg-[#20bd5c] text-white rounded-xl flex items-center justify-center shrink-0 transition-all shadow-[0_2px_8px_rgba(37,211,102,0.2)] cursor-pointer"
                    >
                      <PaperPlaneRight size={18} weight="fill" />
                    </button>
                  </div>
                  {errors.name && <span className="text-[11px] text-red-500">{errors.name}</span>}
                </div>
              )}

              {/* Mensagem Enviada: Nome */}
              {step > 1 && (
                <div className="flex justify-end w-full">
                  <div className="bg-[#005c4b] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-br-none text-sm relative shadow-md flex items-center gap-2 max-w-[85%]">
                    <span>{formData.name}</span>
                    <button 
                      type="button" 
                      onClick={() => setStep(1)}
                      className="text-[10px] text-emerald-300 hover:underline cursor-pointer ml-2 shrink-0 font-bold"
                    >
                      (editar)
                    </button>
                  </div>
                </div>
              )}

              {/* Mensagem 2: Rick - WhatsApp */}
              {step >= 2 && (
                <div className="flex gap-2 items-end max-w-[85%] self-start">
                  <RickAvatar size="sm" />
                  <div className="bg-[#1f2c34] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-bl-none text-sm relative shadow-md">
                    <p>Me informe seu WhatsApp.</p>
                  </div>
                </div>
              )}

              {/* Campo WhatsApp (Ativo no Step 2) */}
              {step === 2 && (
                <div className="flex flex-col gap-2 pl-10">
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      placeholder="(11) 98029-5452"
                      value={formData.phone}
                      onChange={handlePhoneInput}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleNextPhone();
                        }
                      }}
                      className={`flex-1 bg-black/40 border ${errors.phone ? 'border-red-500' : 'border-white/10 focus:border-[#25D366]'} text-white px-4 py-3 text-sm outline-none transition-colors rounded-xl`}
                    />
                    <button
                      type="button"
                      onClick={handleNextPhone}
                      className="w-11 h-11 bg-[#25D366] hover:bg-[#20bd5c] text-white rounded-xl flex items-center justify-center shrink-0 transition-all shadow-[0_2px_8px_rgba(37,211,102,0.2)] cursor-pointer"
                    >
                      <PaperPlaneRight size={18} weight="fill" />
                    </button>
                  </div>
                  {errors.phone && <span className="text-[11px] text-red-500">{errors.phone}</span>}
                </div>
              )}

              {/* Mensagem Enviada: WhatsApp */}
              {step > 2 && (
                <div className="flex justify-end w-full">
                  <div className="bg-[#005c4b] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-br-none text-sm relative shadow-md flex items-center gap-2 max-w-[85%]">
                    <span>{formData.phone}</span>
                    <button 
                      type="button" 
                      onClick={() => setStep(2)}
                      className="text-[10px] text-emerald-300 hover:underline cursor-pointer ml-2 shrink-0 font-bold"
                    >
                      (editar)
                    </button>
                  </div>
                </div>
              )}

              {/* Mensagem 3: Rick - Assunto */}
              {step >= 3 && (
                <div className="flex gap-2 items-end max-w-[85%] self-start">
                  <RickAvatar size="sm" />
                  <div className="bg-[#1f2c34] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-bl-none text-sm relative shadow-md">
                    <p>Selecione o assunto.</p>
                  </div>
                </div>
              )}

              {/* Campo Assunto (Ativo no Step 3) */}
              {step === 3 && (
                <div className="flex flex-col gap-2 pl-10">
                  <div className="flex gap-2">
                    <div className="flex-1 relative">
                      <select
                        value={formData.subject}
                        onChange={(e) => {
                          handleNextSubject(e.target.value);
                        }}
                        className={`w-full bg-[#0b141a] border ${errors.subject ? 'border-red-500' : 'border-white/10 focus:border-[#25D366]'} text-white px-4 py-3 text-sm outline-none transition-colors rounded-xl appearance-none cursor-pointer`}
                      >
                        <option value="" className="bg-[#0b141a] text-gray-500">Selecione o assunto...</option>
                        {availableSubjects.map((subj: string, idx: number) => (
                          <option key={idx} value={subj} className="bg-[#0b141a] text-white">{subj}</option>
                        ))}
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                        ▼
                      </div>
                    </div>
                  </div>
                  {errors.subject && <span className="text-[11px] text-red-500">{errors.subject}</span>}
                </div>
              )}

              {/* Mensagem Enviada: Assunto */}
              {step > 3 && (
                <div className="flex justify-end w-full">
                  <div className="bg-[#005c4b] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-br-none text-sm relative shadow-md flex items-center gap-2 max-w-[85%]">
                    <span>{formData.subject}</span>
                    <button 
                      type="button" 
                      onClick={() => setStep(3)}
                      className="text-[10px] text-emerald-300 hover:underline cursor-pointer ml-2 shrink-0 font-bold"
                    >
                      (editar)
                    </button>
                  </div>
                </div>
              )}

              {/* Mensagem 4: Rick - Conhece o RG */}
              {step >= 4 && (
                <div className="flex gap-2 items-end max-w-[85%] self-start">
                  <RickAvatar size="sm" />
                  <div className="bg-[#1f2c34] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-bl-none text-sm relative shadow-md">
                    <p>Você já conhece o RG?</p>
                  </div>
                </div>
              )}

              {/* Campo Tipo de Visitante (Ativo no Step 4) */}
              {step === 4 && (
                <div className="flex flex-col gap-2 pl-10">
                  <div className="flex flex-row gap-3 w-full">
                    <button
                      type="button"
                      onClick={() => handleSelectVisitorType('Sou novo')}
                      className={`flex-1 border-2 py-3 px-4 rounded-xl font-oswald uppercase tracking-wider text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer
                        ${formData.visitorType === 'Sou novo' 
                          ? 'bg-[#25D366] border-[#25D366] text-black shadow-[0_2px_8px_rgba(37,211,102,0.3)]' 
                          : 'bg-black/30 border-white/10 text-white hover:border-[#25D366] hover:text-[#25D366]'}`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${formData.visitorType === 'Sou novo' ? 'border-black bg-black' : 'border-white/40'}`}>
                        {formData.visitorType === 'Sou novo' && <span className="w-1.5 h-1.5 rounded-full bg-[#25D366]"></span>}
                      </span>
                      Sou novo
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectVisitorType('Sou cliente')}
                      className={`flex-1 border-2 py-3 px-4 rounded-xl font-oswald uppercase tracking-wider text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer
                        ${formData.visitorType === 'Sou cliente' 
                          ? 'bg-[#25D366] border-[#25D366] text-black shadow-[0_2px_8px_rgba(37,211,102,0.3)]' 
                          : 'bg-black/30 border-white/10 text-white hover:border-[#25D366] hover:text-[#25D366]'}`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${formData.visitorType === 'Sou cliente' ? 'border-black bg-black' : 'border-white/40'}`}>
                        {formData.visitorType === 'Sou cliente' && <span className="w-1.5 h-1.5 rounded-full bg-[#25D366]"></span>}
                      </span>
                      Sou cliente
                    </button>
                  </div>
                  {errors.visitorType && <span className="text-[11px] text-red-500">{errors.visitorType}</span>}
                </div>
              )}

              {/* Mensagem Enviada: Tipo de Visitante */}
              {step > 4 && (
                <div className="flex justify-end w-full">
                  <div className="bg-[#005c4b] text-[#e9edef] px-4 py-2.5 rounded-2xl rounded-br-none text-sm relative shadow-md flex items-center gap-2 max-w-[85%]">
                    <span>{formData.visitorType}</span>
                    <button 
                      type="button" 
                      onClick={() => setStep(4)}
                      className="text-[10px] text-emerald-300 hover:underline cursor-pointer ml-2 shrink-0 font-bold"
                    >
                      (editar)
                    </button>
                  </div>
                </div>
              )}

              {/* Botão Final (Ativo no Step 5) */}
              {step === 5 && (
                <div className="pl-10 mt-2">
                  <button
                    type="submit"
                    id="wpp-btn-submit"
                    disabled={loading}
                    className="w-full bg-[#25D366] hover:bg-[#20bd5c] text-white font-oswald font-bold uppercase tracking-wider py-4 rounded-xl flex justify-center items-center gap-2 shadow-[0_4px_15px_rgba(37,211,102,0.3)] transition-all cursor-pointer disabled:opacity-50"
                  >
                    {loading ? (
                      <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    ) : (
                      <>
                        <WhatsappLogo size={20} weight="fill" />
                        Iniciar Atendimento
                      </>
                    )}
                  </button>
                </div>
              )}

              <div ref={messagesEndRef} />
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
