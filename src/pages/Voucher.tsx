import React, { useState, useEffect } from 'react';
import { Button } from '../components/ui/Button';
import { Lightning, Ticket } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { SuccessDialog } from '../components/SuccessDialog';
import { PromoBannerRenderer } from '../components/PromoBannerRenderer';
import { isValidName, isValidEmail, isValidWhatsApp, formatWhatsApp, formatCPF, formatName, validateName, validateSobrenome, validateCPF, isBlockedEmail, validateEmail, validatePhone } from '../utils/formValidation';
import { SEO } from '../components/seo/SEO';

const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbziRcEDD6_eQUasaT4Aaq7KKz8d9XVsNRisGB3HXLlyz3TYNeQe53WB21b7jMFkageg/exec';

export function Voucher() {
  const [formData, setFormData] = useState({
    nome: '',
    sobrenome: '',
    whatsapp: '',
    email: '',
    document: ''
  });
  const [docType, setDocType] = useState('CPF');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [emailError, setEmailError] = useState('');
  const { config: wppConfig } = useWhatsApp();

  // Success Dialog States
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [successCreationDate, setSuccessCreationDate] = useState('');
  const [successValidityDate, setSuccessValidityDate] = useState('');
  const [isSafadinhoOpen, setIsSafadinhoOpen] = useState(false);
  const [duplicateUser, setDuplicateUser] = useState<any>(null);
  const [countdownDays, setCountdownDays] = useState<number>(0);
  const [countdownTime, setCountdownTime] = useState<string>('');
  const [isCountdownFinished, setIsCountdownFinished] = useState<boolean>(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [whatsappText, setWhatsappText] = useState('');

  const getJsDate = (val: any): Date => {
    if (!val) return new Date();
    if (typeof val.toDate === 'function') return val.toDate();
    if (val && typeof val === 'object' && typeof val.seconds === 'number') {
      return new Date(val.seconds * 1000);
    }
    const d = new Date(val);
    if (isNaN(d.getTime())) {
      return new Date();
    }
    return d;
  };
  
  useEffect(() => {
    let interval: any;
    if (isSafadinhoOpen && duplicateUser && duplicateUser.voucherStatus !== 'Utilizado') {
       const regDate = getJsDate(duplicateUser.dataUltimoVoucher || duplicateUser.createdAt || duplicateUser.dataCadastro);
       const emitDate = new Date(regDate.getTime() + 90 * 24 * 60 * 60 * 1000); // 90 days (3 months)

       interval = setInterval(() => {
          const now = new Date().getTime();
          const distance = emitDate.getTime() - now;
          if (distance <= 0) {
             setIsCountdownFinished(true);
             clearInterval(interval);
             return;
          }
          const days = Math.floor(distance / (1000 * 60 * 60 * 24));
          const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
          const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((distance % (1000 * 60)) / 1000);
          setCountdownDays(days);
          setCountdownTime(`${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`);
          setIsCountdownFinished(false);
       }, 1000);
    }
    return () => {
       if (interval) clearInterval(interval);
    }
  }, [isSafadinhoOpen, duplicateUser]);
  
  const [config, setConfig] = useState({
    title: 'Resgate seu Voucher',
    description: 'É a sua primeira vez por aqui?',
    valueText: 'R$ 30 DE CONSUMAÇÃO',
    introText: 'Olha, se for a sua primeira vez aqui no clube, você pode resgatar um voucher de 30 reais de consumação para usar no nosso bar. Basta preencher as informações abaixo, clicar para gerar o voucher e enviar para o nosso WhatsApp. E esperar a equipe confirmar. Lembrando que esse voucher tem validade de sete dias após a emissão. É válido para um CPF válido. E pode ser usado nas quintas, sextas e domingos.',
    whatsappMsg: 'Olá!\nSou *cliente novo* e vou conhecer o clube essa semana\nEmiti meu *voucher de R$30 de consumação*, podem confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Emissão: {geracao}\n- Validade: *{validade}*\n- Voucher: *{codigo}*\n- CPF: {cpf}'
  });

  useEffect(() => {
    getDoc(doc(db, 'system_settings', 'voucher_config')).then(snap => {
       if (snap.exists()) setConfig({ ...config, ...snap.data() });
    });
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'nome' || name === 'sobrenome') {
      setFormData({ ...formData, [name]: formatName(value) });
      return;
    }
    if (name === 'document') {
      if (docType === 'CPF') {
        setFormData({ ...formData, [name]: formatCPF(value) });
      } else {
        setFormData({ ...formData, [name]: value.toUpperCase() });
      }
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

  const handleEmailBlur = () => {
    if (formData.email.trim()) {
      const vEmail = validateEmail(formData.email);
      if (!vEmail.isValid) {
        setEmailError(vEmail.message);
      } else {
        setEmailError('');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.nome || !formData.sobrenome || !formData.email || !formData.whatsapp || !formData.document) {
      setErrorMsg('Todos os campos são obrigatórios.');
      return;
    }

    const vNome = validateName(formData.nome, 'Nome');
    if (!vNome.isValid) {
      setErrorMsg(vNome.message);
      return;
    }

    const vSobrenome = validateSobrenome(formData.sobrenome);
    if (!vSobrenome.isValid) {
      setErrorMsg(vSobrenome.message);
      return;
    }

    const vEmail = validateEmail(formData.email);
    if (!vEmail.isValid) {
      setEmailError(vEmail.message);
      setErrorMsg(vEmail.message);
      return;
    }

    const vWhats = validatePhone(formData.whatsapp);
    if (!vWhats.isValid) {
      setErrorMsg(vWhats.message);
      return;
    }

    if (docType === 'CPF') {
      const cleanCpf = formData.document.replace(/\D/g, '');
      if (!validateCPF(cleanCpf)) {
        setErrorMsg('CPF inválido ou falso. Digite um CPF válido com 11 dígitos para resgatar seu benefício.');
        return;
      }
    }

    if (docType !== 'CPF' && formData.document.length < 5) {
      setErrorMsg('Passaporte inválido.');
      return;
    }

    const docStr = formData.document;
    const nomeF = formatName(formData.nome);
    const sobrenomeF = formatName(formData.sobrenome);
    const emailF = formData.email.toLowerCase();
    
    // update state with standardized values
    setFormData(prev => ({ ...prev, nome: nomeF, sobrenome: sobrenomeF, email: emailF }));

    setLoading(true);

    // Validação de entregabilidade e autenticidade do e-mail
    try {
      const emailRes = await fetch('/api/validate-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailF })
      });
      const emailData = await emailRes.json().catch(() => ({}));
      if (!emailRes.ok || emailData.valid === false) {
        setErrorMsg(emailData.message || emailData.error || 'O e-mail informado não parece ser válido ou capaz de receber mensagens. Digite um e-mail verdadeiro.');
        setLoading(false);
        return;
      }
    } catch (errEmail) {
      console.warn('[VOUCHER EMAIL VALIDATION WARN]', errEmail);
    }

    try {
      const issueRes = await fetch('/api/vouchers/verify-and-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: nomeF,
          sobrenome: sobrenomeF,
          whatsapp: formData.whatsapp,
          email: emailF,
          document: docStr,
          docType
        })
      });

      const resData = await issueRes.json().catch(() => ({}));

      if (!issueRes.ok) {
        setErrorMsg(resData.error || 'Erro ao processar validação do voucher. Tente novamente.');
        setLoading(false);
        return;
      }

      if (resData.duplicate) {
        setDuplicateUser(resData.duplicateUser);
        setCountdownDays(resData.daysRemaining || 90);
        setIsSafadinhoOpen(true);
        setLoading(false);
        return;
      }

      if (resData.success && resData.codigo) {
        const codigo = resData.codigo;
        const validade = resData.validade;
        const emissao = resData.emissao;

        const nomeCompleto = `${nomeF} ${sobrenomeF}`;
        let txt = wppConfig?.msgVoucher || config.whatsappMsg;
        txt = txt.replace(/{nome}/gi, nomeCompleto);
        txt = txt.replace(/{whatsapp}/gi, formData.whatsapp);
        txt = txt.replace(/{email}/gi, emailF);
        txt = txt.replace(/{cpf}/gi, docStr);
        txt = txt.replace(/{codigo}/gi, codigo);
        txt = txt.replace(/{geracao}/gi, emissao);
        txt = txt.replace(/{validade}/gi, validade);
        txt = txt.replace(/{valor}/gi, config.valueText || 'R$ 30');

        // Disparo para planilha secundária do Google Apps Script
        try {
          const params = new URLSearchParams();
          params.append("Data de Cadastro", emissao);
          params.append("Nome", nomeF);
          params.append("Sobrenome", sobrenomeF);
          params.append("Whatsapp", formData.whatsapp);
          params.append("Email", emailF);
          params.append("CPF", docStr);
          params.append("Voucher", codigo);
          params.append("Validade", validade);

          fetch(GOOGLE_SCRIPT_URL, {
            method: "POST",
            mode: "no-cors",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: params
          }).catch(err => console.error("Erro secundário Google Script:", err));
        } catch (e) {}

        setGeneratedCode(codigo);
        setWhatsappText(txt);
        setSuccessCreationDate(emissao);
        setSuccessValidityDate(validade);
        setIsSuccessOpen(true);
        setFormData({ nome: '', sobrenome: '', whatsapp: '', email: '', document: '' });
      } else {
        setErrorMsg('Não foi possível gerar seu voucher no momento. Verifique suas informações.');
      }
    } catch (err: any) {
      console.error("[VOUCHER SUBMIT ERROR]", err);
      setErrorMsg('Falha na conexão ao emitir voucher. Verifique sua internet e tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-black text-white pt-24 pb-20 relative overflow-hidden flex flex-col items-center justify-center">
      <SEO 
         title={(config as any).seoTitle || "Voucher Upgrade Club"} 
         description={(config as any).seoDescription || "Resgate seu voucher de consumação para a sua primeira vez no Upgrade Club."} 
         keywords={(config as any).seoKeywords}
         image={(config as any).seoImage}
         ogTitle={(config as any).ogTitle}
         noindex={(config as any)?.seoNoindex || false}
         ogDescription={(config as any).ogDescription}
      />
      {/* Luzes de Atmo Fundo */}
      <div className="absolute inset-0 bg-black bg-gradient-to-br from-[#594aa1]/5 via-black to-[#f22288]/5 pointer-events-none z-0"></div>
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-[#594aa1]/10 rounded-full blur-[100px] pointer-events-none z-0"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-[#f22288]/10 rounded-full blur-[100px] pointer-events-none z-0"></div>

      <div className="w-full max-w-7xl mx-auto px-4 md:px-8 relative z-10">
        <PromoBannerRenderer page="voucher" position="top" />
        
        {/* Layout Centralizado (1 única coluna) */}
        <div className="flex flex-col items-center justify-center max-w-4xl mx-auto gap-8 text-center pt-8">
          
          {/* TITLE PADRÃO */}
          <div className="w-full flex justify-center mt-10 md:mt-16 mb-2">
              <h1 className="font-alfa text-3xl md:text-4xl lg:text-5xl text-[#d10a0a] uppercase tracking-wide text-center max-w-4xl px-4 drop-shadow-[0_0_20px_rgba(209, 10, 10,0.3)] flex flex-col items-center">
                  {config.title}
                  <span className="text-white mt-3 text-lg md:text-xl lg:text-2xl font-oswald tracking-wider text-center font-normal">
                      {config.description}
                  </span>
              </h1>
          </div>
          
          <div className="flex flex-col items-center gap-6 mb-2">
            <motion.div 
               animate={{ y: [0, -4, 0] }}
               transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
               className="flex items-center gap-3 px-6 py-3 border border-[#d10a0a]/30 bg-[#d10a0a]/10 text-[#d10a0a] font-oswald text-sm md:text-base uppercase tracking-wider inline-flex text-center font-bold rounded-xl shadow-[0_0_15px_rgba(209, 10, 10,0.2)]"
            >
              <Ticket size={24} className="text-[#d10a0a]" weight="duotone" />
              {config.valueText}
            </motion.div>
          </div>

          {/* FORMULÁRIO */}
          <div className="w-full max-w-2xl bg-[#0A0A0A]/90 backdrop-blur-xl border border-white/10 p-6 md:p-10 rounded-xl shadow-2xl mt-4">
            <h2 className="font-oswald text-xl uppercase tracking-wider text-[#d10a0a] mb-6 border-b border-white/10 pb-4 text-center font-bold">
              Preencha para resgatar
            </h2>
            
            <form onSubmit={handleSubmit} className="w-full flex flex-col gap-6 text-left">
               {errorMsg && (
                 <div className="bg-red-500/10 border border-red-500 text-red-500 p-4 font-oswald text-sm tracking-wide text-center uppercase rounded-lg">
                   {errorMsg}
                 </div>
               )}
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                 <div className="w-full flex flex-col gap-2">
                   <label className="font-oswald text-xs uppercase text-gray-300 tracking-wider text-left font-medium">Primeiro Nome *</label>
                   <input type="text" name="nome" value={formData.nome} onChange={handleInputChange} required autoComplete="given-name" className="w-full bg-[#0a0a0a] border border-white/20 text-white p-3.5 min-h-[46px] rounded-lg outline-none focus:border-[#d10a0a] transition-all font-barlow text-base md:text-sm" placeholder="Seu nome" />
                 </div>
                 <div className="w-full flex flex-col gap-2">
                   <label className="font-oswald text-xs uppercase text-gray-300 tracking-wider text-left font-medium">Sobrenome *</label>
                   <input type="text" name="sobrenome" value={formData.sobrenome} onChange={handleInputChange} required autoComplete="family-name" className="w-full bg-[#0a0a0a] border border-white/20 text-white p-3.5 min-h-[46px] rounded-lg outline-none focus:border-[#d10a0a] transition-all font-barlow text-base md:text-sm" placeholder="Seu sobrenome" />
                 </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                 <div className="w-full flex flex-col gap-2">
                   <label className="font-oswald text-xs uppercase text-gray-300 tracking-wider text-left font-medium">E-mail *</label>
                   <input 
                     type="email" 
                     name="email" 
                     value={formData.email} 
                     onChange={handleInputChange} 
                     onBlur={handleEmailBlur} 
                     required 
                     autoComplete="email" 
                     inputMode="email"
                     className={`w-full bg-[#0a0a0a] border ${emailError ? 'border-red-500 bg-red-500/5' : 'border-white/20'} text-white p-3.5 min-h-[46px] rounded-lg outline-none focus:border-[#d10a0a] transition-all font-barlow text-base md:text-sm`} 
                     placeholder="seu@gmail.com" 
                   />
                   {emailError && (
                     <span className="font-barlow text-xs text-red-500 text-left font-medium">
                       {emailError}
                     </span>
                   )}
                 </div>
                 <div className="w-full flex flex-col gap-2">
                   <label className="font-oswald text-xs uppercase text-gray-300 tracking-wider text-left font-medium">WhatsApp (com DDD) *</label>
                   <input type="tel" name="whatsapp" value={formData.whatsapp} onChange={handleInputChange} required autoComplete="tel" inputMode="tel" className="w-full bg-[#0a0a0a] border border-white/20 text-white p-3.5 min-h-[46px] rounded-lg outline-none focus:border-[#d10a0a] transition-all font-barlow text-base md:text-sm" placeholder="(11) 98029-5452" />
                 </div>
               </div>
               
               <div className="w-full flex flex-col gap-2">
                   <div className="flex items-center justify-between">
                     <label className="font-oswald text-xs uppercase text-gray-300 tracking-wider font-medium">Tipo de Documento *</label>
                     <div className="flex items-center gap-4 text-sm text-gray-300 font-oswald tracking-wide">
                       <label className="flex items-center gap-1.5 cursor-pointer">
                         <input type="radio" value="CPF" checked={docType === 'CPF'} onChange={() => {setDocType('CPF'); setFormData({...formData, document: ''});}} className="accent-[#d10a0a] w-4 h-4 cursor-pointer" />
                         CPF
                       </label>
                       <label className="flex items-center gap-1.5 cursor-pointer">
                         <input type="radio" value="Passaporte" checked={docType === 'Passaporte'} onChange={() => {setDocType('Passaporte'); setFormData({...formData, document: ''});}} className="accent-[#d10a0a] w-4 h-4 cursor-pointer" />
                         Passaporte
                       </label>
                     </div>
                   </div>
                   <input type="text" name="document" value={formData.document} onChange={handleInputChange} required className="w-full bg-[#0a0a0a] border border-white/20 text-white p-4 outline-none focus:border-[#d10a0a] transition-all font-barlow text-base mt-1" placeholder={docType === 'CPF' ? '000.000.000-00' : 'A000000'} />
               </div>

               <div className="pt-4 w-full flex flex-col items-center">
                   <Button type="submit" variant="primary" disabled={loading} className="w-full py-4 text-base tracking-widest cursor-pointer font-bold">
                      {loading ? 'GERANDO VOUCHER...' : 'GERAR MEU VOUCHER AGORA'} <Lightning size={20} weight="fill" className="ml-2" />
                   </Button>
                   <p className="text-center font-barlow text-[10px] text-gray-500 mt-4 uppercase tracking-[2px]">
                     Ao emitir, concorda com os termos do clube.
                   </p>
               </div>
            </form>
          </div>

        </div>

      </div>

      <SuccessDialog
        isOpen={isSuccessOpen}
        onClose={() => setIsSuccessOpen(false)}
        title="Voucher Emitido com Sucesso!"
        message="Seu voucher de consumação foi reservado! Para ativá-lo definitivamente, confirme sua solicitação conosco via WhatsApp."
        code={generatedCode}
        whatsappMessage={whatsappText}
        creationDate={successCreationDate}
        validityDate={successValidityDate}
        isVoucherSuccess={true}
      />

      {/* Pop-up Safadinho */}
      {isSafadinhoOpen && (
        <div className="fixed inset-0 z-[120000] bg-black/95 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-[500px] max-h-[90vh] overflow-y-auto hidden-scrollbar bg-[#0a0a0a] border border-[#d10a0a]/50 p-6 sm:p-10 text-center relative flex flex-col items-center shadow-[0_0_40px_rgba(209, 10, 10,0.15)] rounded-sm global-responsive-modal">
            <button
               onClick={() => setIsSafadinhoOpen(false)}
               className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
            >
               <i className="ph ph-x text-xl"></i>
            </button>

            <div className="w-16 h-16 bg-red-600/10 rounded-full border border-red-600/30 flex items-center justify-center mb-6 text-4xl shadow-[0_0_15px_rgba(220,38,38,0.20)]">
              😈
            </div>
            
            <h2 className="font-oswald text-2xl sm:text-3xl uppercase text-red-600 tracking-widest mb-6 font-bold leading-tight drop-shadow-[0_0_15px_rgba(220,38,38,0.50)] text-center">
              Tentou nos enganar, safadinho 😈
            </h2>
            
            <div className="w-full border-t border-white/10 mb-6"></div>

            {duplicateUser?.voucherStatus === 'Utilizado' ? (
              <div className="flex flex-col items-center w-full">
                <p className="font-barlow text-white text-base sm:text-lg mb-6 leading-relaxed text-center">
                  Fala <strong className="text-white">{duplicateUser?.nome}</strong>, já identificamos um cadastro no seu nome.
                  <br /><br />
                  Seu primeiro cadastro foi realizado em <strong className="text-white">{duplicateUser?.createdAt || duplicateUser?.dataCadastro ? getJsDate(duplicateUser.createdAt || duplicateUser.dataCadastro).toLocaleDateString('pt-BR') : 'uma data anterior'}</strong>.
                  <br /><br />
                  <span className="text-white font-medium">Este benefício já foi utilizado e não está disponível para uma nova emissão promocional.</span>
                </p>

                <p className="font-barlow text-gray-300 text-sm sm:text-base mb-8 leading-relaxed text-center">
                  Um novo voucher promocional poderá ser emitido somente após o período de carência de <strong className="text-[#d10a0a] font-semibold">90 dias</strong>.
                </p>

                <button 
                  onClick={() => {
                    setIsSafadinhoOpen(false);
                    window.location.href = '/clientes';
                  }} 
                  className="w-full bg-[#d10a0a] text-white font-oswald uppercase tracking-widest text-sm py-4 rounded font-bold hover:shadow-[0_0_20px_rgba(209,10,10,0.5)] hover:bg-[#b00808] transition-all"
                >
                  Acessar Meu Cadastro
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center w-full">
                <p className="font-barlow text-white text-base sm:text-lg mb-6 leading-relaxed text-center">
                  Fala <strong className="text-white">{duplicateUser?.nome || 'cliente'}</strong>, já identificamos um cadastro no seu nome.
                  <br /><br />
                  Seu primeiro cadastro foi realizado em <strong className="text-white">{duplicateUser?.createdAt || duplicateUser?.dataCadastro ? getJsDate(duplicateUser.createdAt || duplicateUser.dataCadastro).toLocaleDateString('pt-BR') : 'uma data anterior'}</strong>.
                  <br /><br />
                  Como você já gerou um voucher ou já tem conta, a emissão de novos vouchers de boas-vindas fica bloqueada por medida de segurança.
                </p>

                <p className="font-barlow text-gray-300 text-sm sm:text-base mb-6 leading-relaxed text-center">
                  Um novo voucher promocional poderá ser emitido somente após o período de carência de <strong className="text-[#d10a0a] font-semibold">90 dias</strong>.
                </p>
                
                {/* Contador Regressivo */}
                <div className="bg-black/40 border border-[#d10a0a]/30 px-6 py-4 rounded-sm text-[#d10a0a] font-mono shadow-[0_0_15px_rgba(209, 10, 10,0.1)] w-full mb-8 text-center flex flex-col items-center justify-center">
                  <span className="text-xl sm:text-2xl font-bold uppercase tracking-wide">
                    {isCountdownFinished ? "0 Dias" : `${countdownDays} Dias`}
                  </span>
                  <span className="text-3xl sm:text-4xl font-bold tracking-widest mt-1">
                    {isCountdownFinished ? "00:00:00" : (countdownTime || "00:00:00")}
                  </span>
                </div>

                <button 
                  onClick={() => {
                    setIsSafadinhoOpen(false);
                    window.location.href = '/clientes';
                  }} 
                  className="w-full bg-[#d10a0a] text-white font-oswald uppercase tracking-widest text-sm py-4 rounded font-bold hover:shadow-[0_0_20px_rgba(209,10,10,0.5)] hover:bg-[#b00808] transition-all"
                >
                  Acessar Meu Cadastro
                </button>
              </div>
            )}
            
          </div>
        </div>
      )}
    </div>
  );
}
