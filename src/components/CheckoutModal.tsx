/**
 * ============================================================================
 * FLUXO DE PAGAMENTO ESTÁVEL E BLINDADO — NÃO ALTERAR SEM AUTORIZAÇÃO EXPRESSA
 * 
 * 1. Todos os hooks do React (useState, useEffect, useMemo) DEVEM permanecer no topo
 *    incondicionalmente, antes de qualquer retorno antecipado (ex: if (!isOpen) return null;).
 * 2. Validações prévias e busca de cadastro operam com timeouts curtos (AbortController)
 *    e fail-open para garantir que lentidões de rede NUNCA travem o cliente de comprar.
 * 3. A inicialização e customização do Mercado Pago são imutáveis e memoizadas.
 * ============================================================================
 */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { isValidName, isValidEmail, isValidWhatsApp, formatName, validateCPF, validateName, validateSobrenome, isBlockedEmail, validateEmail, validatePhone, formatPhone } from '../utils/formValidation';
import { initMercadoPago, Payment } from '@mercadopago/sdk-react';
import { SuccessDialog } from './SuccessDialog';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { ENABLED_PAYMENT_METHODS } from '../config/payment';
import { addOrUpdateCRMContact } from '../utils/crm';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemData: {
    title: string;
    price: number;
    quantity: number;
    basePrice?: number;
    taxValue?: number;
    eventDate?: string;
  };
}

const DEFAULT_MP_PUBLIC_KEY = 'APP_USR-4cc3a26f-8a2f-4f99-b4f4-6d7c8120eda1';

try {
  initMercadoPago(DEFAULT_MP_PUBLIC_KEY, { locale: 'pt-BR' });
} catch (e) {}

export const CheckoutModal = React.memo(function CheckoutModal({ isOpen, onClose, itemData }: CheckoutModalProps) {
  const navigate = useNavigate();
  const { config: wppConfig } = useWhatsApp();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Info, 2: Terms, 3: Payment
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [mpPublicKey, setMpPublicKey] = useState(DEFAULT_MP_PUBLIC_KEY);
  const [existingCustomerNotice, setExistingCustomerNotice] = useState<string | null>(null);
  const [isFirstPurchase, setIsFirstPurchase] = useState(false);
  const [bonusEnabled, setBonusEnabled] = useState(false);

  // Form states
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [phone, setPhone] = useState('');
  const [docType, setDocType] = useState('CPF'); // CPF or Passaporte
  const [document, setDocument] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [validatingBuyer, setValidatingBuyer] = useState(false);
  
  const [paymentStatus, setPaymentStatus] = useState<'idle'|'approved'|'pending'|'rejected'>('idle');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successData, setSuccessData] = useState<any>(null);

  const priceNum = Number(itemData?.price) || 0;
  const quantityNum = Number(itemData?.quantity) || 1;
  const amount = priceNum * quantityNum;

  useEffect(() => {
    if (isOpen) {
      try {
        initMercadoPago(DEFAULT_MP_PUBLIC_KEY, { locale: 'pt-BR' });
      } catch (e) {}

      fetch('/api/mercadopago/config/public')
        .then(res => res.json())
        .then(data => {
          if (data && data.publicKey) {
            setMpPublicKey(data.publicKey);
            try {
              initMercadoPago(data.publicKey, { locale: 'pt-BR' });
            } catch (e) {}
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  // Busca dados cadastrais prévios para auto-preenchimento
  const lookupCustomerData = async (docVal: string, emailVal: string, phoneVal: string) => {
    const cleanDoc = (docVal || '').replace(/\D/g, '');
    const cleanEmail = (emailVal || '').trim().toLowerCase();
    const cleanPhone = (phoneVal || '').replace(/\D/g, '');

    const hasFullCpf = cleanDoc.length === 11;
    const hasFullEmail = cleanEmail.includes('@') && cleanEmail.includes('.');
    const hasFullPhone = cleanPhone.length >= 10;

    if (!hasFullCpf && !hasFullEmail && !hasFullPhone) return;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);
      const res = await fetch('/api/tickets/lookup-customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document: cleanDoc, email: cleanEmail, phone: cleanPhone }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      const data = await res.json().catch(() => ({}));
      if (data && data.found && data.contact) {
        const c = data.contact;
        if (c.nome) setFirstName(formatName(c.nome));
        if (c.sobrenome) setLastName(formatName(c.sobrenome));
        if (c.email) setEmail(c.email.toLowerCase());
        if (c.whatsapp) setPhone(formatPhone(c.whatsapp));
        if (c.documento) {
          setDocType('CPF');
          setDocument(c.documento);
        }
        setExistingCustomerNotice("Olha, a gente já tem o seu cadastro! Preenchemos seus dados automaticamente.");
        setErrorMsg('');
      }
    } catch (e) {}
  };

  const safeAmount = React.useMemo(() => {
    const val = Number(itemData?.price) * (Number(itemData?.quantity) || 1);
    return !isNaN(val) && val > 0 ? val : 50;
  }, [itemData]);

  const initialization = React.useMemo(() => ({
    amount: safeAmount,
    payer: {
      email: (email || 'cliente@upgradeclub.com.br').trim().toLowerCase(),
      firstName: (firstName || 'Cliente').trim(),
      lastName: (lastName || 'Upgrade Club').trim(),
      identification: {
        type: docType === 'Passaporte' ? 'Passaporte' : 'CPF',
        number: docType === 'CPF' ? document.replace(/\D/g, '') : document.trim()
      }
    },
  }), [safeAmount, email, firstName, lastName, docType, document]);

  const customization = React.useMemo(() => ({
    paymentMethods: ENABLED_PAYMENT_METHODS,
  }), []);

  if (!isOpen) return null;

  const validateStep1 = () => {
    setErrorMsg('');
    
    if (!firstName || !lastName || !email || !phone || !document) {
      setErrorMsg('Todos os campos são obrigatórios.');
      return false;
    }
    
    const vNome = validateName(firstName, 'Nome');
    if (!vNome.isValid) {
      setErrorMsg(vNome.message);
      return false;
    }

    const vSobrenome = validateSobrenome(lastName, firstName);
    if (!vSobrenome.isValid) {
      setErrorMsg(vSobrenome.message);
      return false;
    }

    const vEmail = validateEmail(email);
    if (!vEmail.isValid) {
      setEmailError(vEmail.message);
      setErrorMsg(vEmail.message);
      return false;
    }
    
    const vPhone = validatePhone(phone);
    if (!vPhone.isValid) {
      setErrorMsg(vPhone.message);
      return false;
    }
    setPhone(vPhone.formatted);

    if (docType === 'CPF') {
      const cleanDoc = document.replace(/\D/g, '');
      if (!validateCPF(cleanDoc)) {
        setErrorMsg('CPF inválido. Verifique os dígitos.');
        return false;
      }
    }

    setFirstName(formatName(firstName));
    setLastName(formatName(lastName));
    setEmail(email.toLowerCase());
    
    return true;
  };

  const handleNextStep = async () => {
    if (step === 1) {
      if (validateStep1()) {
        try {
          setValidatingBuyer(true);
          setErrorMsg('');

          const cleanDoc = docType === 'CPF' ? document.replace(/\D/g, '') : document.trim();
          const cleanEmail = email.toLowerCase().trim();
          const cleanPhone = phone.replace(/\D/g, '');

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 3500);
          const res = await fetch('/api/tickets/validate-buyer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: cleanEmail,
              phone: cleanPhone,
              document: cleanDoc,
              eventDate: itemData.eventDate || null,
              eventTitle: itemData.title || null,
              firstName: firstName.trim(),
              lastName: lastName.trim()
            }),
            signal: controller.signal
          });
          clearTimeout(timeoutId);

          if (res.status === 400 || res.status === 403) {
            const data = await res.json().catch(() => ({}));
            if (data && (data.error || data.message)) {
              setErrorMsg(data.error || data.message);
              setValidatingBuyer(false);
              return;
            }
          } else if (res.ok) {
            const data = await res.json().catch(() => ({}));
            if (data && data.valid === false && (data.error || data.message)) {
              setErrorMsg(data.error || data.message);
              setValidatingBuyer(false);
              return;
            }
            if (data?.isFirstPurchase) {
              setIsFirstPurchase(true);
              setBonusEnabled(true);
            }
          }
        } catch (e: any) {
          console.warn('[VALIDATE BUYER ERROR]', e);
        } finally {
          setValidatingBuyer(false);
        }

        const tagsContato = ['SITE', 'INGRESSOS', 'ATIVO', 'MEMBRO'];
        if (bonusEnabled || isFirstPurchase) {
          tagsContato.push('PRIMEIRO_CADASTRO', 'VOUCHER_30');
        }

        addOrUpdateCRMContact(
          {
            nome: firstName.trim(),
            sobrenome: lastName.trim(),
            email: email.toLowerCase().trim(),
            whatsapp: phone.replace(/\D/g, ''),
            documento: docType === 'CPF' ? document.replace(/\D/g, '') : document.trim(),
            tags: tagsContato,
            status: 'Ativo'
          },
          'Ingressos',
          `Interesse/Cadastro iniciado no modal checkout para evento: ${itemData.title}`
        ).catch(err => console.error('[CHECKOUT MODAL CRM SYNC ERROR]', err));
        setStep(2);
      }
    } else if (step === 2) {
      if (!agreedToTerms) {
        setErrorMsg('Você precisa concordar com os termos.');
        return;
      }
      setErrorMsg('');
      if (isFirstPurchase) {
        setStep(2.5);
      } else {
        setStep(3);
      }
    }
  };

  const handlePhoneChange = (val: string) => {
    const formatted = formatPhone(val);
    setPhone(formatted);
    const clean = val.replace(/\D/g, '');
    if (clean.length >= 10) {
      lookupCustomerData(document, email, clean);
    }
  };

  const handleDocChange = (val: string) => {
    if (docType === 'CPF') {
      const clean = val.replace(/\D/g, '').substring(0, 11);
      setDocument(clean);
      if (clean.length === 11) {
        lookupCustomerData(clean, email, phone);
      }
    } else {
      setDocument(val);
    }
  };

  const onSubmit = async (
    { selectedPaymentMethod, formData }: any
  ) => {
    return new Promise<void>((resolve, reject) => {
      const payload = {
        formData,
        payerConfig: {
          type: 'evento',
          items: {
            title: itemData.title,
            price: Number(itemData.price),
            quantity: Number(itemData.quantity)
          },
          customerDetails: {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.toLowerCase().trim(),
            phone: phone.replace(/\D/g, ''),
            docType,
            document: docType === 'CPF' ? document.replace(/\D/g, '') : document.trim()
          },
          totalAmount: amount,
          eventDate: itemData.eventDate || null,
          firstPurchaseBonus: bonusEnabled,
          voucherConsumacao: bonusEnabled ? 30 : 0
        }
      };

      fetch("/api/mercadopago/create-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
        .then(async (response) => {
          const status = response.status;
          console.log("[MP ONSUBMIT] HTTP status:", status);
          const data = await response.json().catch(() => ({}));
          console.log("[MP ONSUBMIT] Resposta do backend:", data);

          if (response.ok && data.id) {
             setPaymentStatus(data.status);
             resolve();
             setTimeout(() => {
                let routeChosen = "";
                if (data.status === 'approved') {
                  routeChosen = "/aprovado";
                } else if (data.status === 'rejected') {
                  routeChosen = "/falhou";
                } else {
                  routeChosen = "/pendente";
                }
                
                console.log("[FRONTEND RECEIVED]", data);
                console.log("[NAVIGATION DECISION]", {
                  status: data.status,
                  debugStatus: data.debugStatus,
                  routeChosen: routeChosen
                });

                if (data.status === 'approved') {
                  const itemsName = itemData.title;
                  let whatsappMsg = wppConfig?.msgIngresso || 'Oi Rick,\nFiz uma compra de ingresso antecipado pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Evento: {evento}\n- Data: {data}\n- Voucher: {codigo}';
                  
                  const formatEventDate = (dateStr?: string) => {
                    if (!dateStr) return new Date().toLocaleDateString('pt-BR');
                    if (dateStr.includes('-')) {
                      const parts = dateStr.split('T')[0].split('-');
                      if (parts.length === 3) {
                        return `${parts[2]}/${parts[1]}/${parts[0]}`;
                      }
                    }
                    return dateStr;
                  };

                  const eventDateFormatted = formatEventDate(itemData.eventDate);

                  if (!whatsappMsg.includes('Orientações') && !whatsappMsg.includes('portaria')) {
                    whatsappMsg += '\n\n*Orientações para o cliente:*\n- Apresente esta mensagem na entrada para validação na portaria.\n- O ingresso é pessoal, intransferível e é válido exclusivamente na data do evento.';
                  }

                  const consumoCode = data.codigoConsumacao || (bonusEnabled ? `CONSUMA30-${data.id}` : null);

                  if (bonusEnabled && consumoCode) {
                    whatsappMsg += `\n\n🎁 *BÔNUS DE 1º CADASTRO (CONSUMAÇÃO):*\n- Benefício: *R$ 30,00 de consumação no bar*\n- Código do Voucher de Consumo: *${consumoCode}*\n- Regra: Apresente este código no bar/caixa para utilizar seu saldo de R$ 30 no evento!`;
                  }

                  whatsappMsg = whatsappMsg.replace(/{nome}/gi, `${firstName} ${lastName}`)
                    .replace(/{whatsapp}/gi, phone)
                    .replace(/{email}/gi, email)
                    .replace(/{evento}/gi, itemsName)
                    .replace(/{data}/gi, eventDateFormatted)
                    .replace(/{codigo}/gi, String(data.id));

                  setSuccessData({
                    title: 'Voucher Emitido!',
                    message: `Seu pagamento foi confirmado! Agradecemos a preferência e já registramos sua compra no sistema.\n\nEvento/Produto: ${itemData.title}\nValor: R$ ${amount.toFixed(2).replace('.', ',')}`,
                    code: String(data.id),
                    whatsappMessage: whatsappMsg,
                    eventName: itemData.title,
                    eventDate: eventDateFormatted,
                    customerName: `${firstName} ${lastName}`,
                    customerEmail: email,
                    customerPhone: phone,
                    paymentId: String(data.id),
                    totalPaid: amount.toFixed(2).replace('.', ','),
                    instructions: "Apresente este código (ou e-mail recebido) na recepção do clube, junto de um documento oficial com foto. Chegue cedo e respeite as regras da casa!",
                    firstPurchaseVoucher: bonusEnabled ? {
                      amount: 30,
                      code: consumoCode || `CONSUMA30-${data.id}`
                    } : undefined
                  });
                  setShowSuccessModal(true);
                } else if (data.status === 'rejected') {
                  onClose();
                  navigate(`/falhou?payment_id=${data.id}&status=${data.status}&external_reference=${data.external_reference || ''}`);
                } else {
                  if (data.point_of_interaction?.transaction_data) {
                    sessionStorage.setItem('mp_qr_code', data.point_of_interaction.transaction_data.qr_code || '');
                    sessionStorage.setItem('mp_qr_code_base64', data.point_of_interaction.transaction_data.qr_code_base64 || '');
                  }
                  onClose();
                  navigate(`/pendente?payment_id=${data.id}&status=${data.status}&external_reference=${data.external_reference || ''}`, {
                    state: {
                      qr_code: data.point_of_interaction?.transaction_data?.qr_code,
                      qr_code_base64: data.point_of_interaction?.transaction_data?.qr_code_base64,
                    }
                  });
                }
             }, 1500);
          } else {
             const errorDetails = data.message || data.details || (typeof data.error === 'string' ? data.error : null) || 'Erro desconhecido ao processar pagamento.';
             console.error("[MP FRONT ERROR]", data);
             setErrorMsg(String(errorDetails));
             reject();
          }
        })
        .catch((error) => {
           console.error("[MP FRONT ERROR] Erro no catch:", error);
           setErrorMsg(error?.message || "Houve uma falha na comunicação. Tente novamente.");
           reject(error);
        });
    });
  };

  const onError = async (error: any) => {
    console.error(error);
  };

  const onReady = async () => {};

  return (
    <div className="fixed inset-0 z-[110000] flex items-center justify-center p-4 font-barlow">
      <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" onClick={onClose}></div>
      
      <div className="relative w-full max-w-xl bg-[#0a0a0a] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.7)] rounded-2xl max-h-[75vh] md:max-h-[85vh] overflow-y-auto hidden-scrollbar z-10 text-white global-responsive-modal">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors z-30 bg-white/5 hover:bg-white/10 p-2 rounded-full cursor-pointer">
          <X size={18} />
        </button>

        <div className="p-6 md:p-8 relative">
          <div>
            {/* Indicador de Passos */}
            <div className="flex items-center justify-between font-oswald text-xs text-gray-400 uppercase tracking-widest mb-8 border-b border-white/5 pb-4">
              <div className={`flex items-center gap-2 ${step >= 1 ? 'text-[#d10a0a] font-bold' : ''}`}>
                <span className={`w-5.5 h-5.5 border rounded-full flex items-center justify-center text-xs font-bold ${step >= 1 ? 'border-[#d10a0a] bg-[#d10a0a]/10' : 'border-current'}`}>1</span>
                <span>Dados</span>
              </div>
              <div className="h-[1px] flex-1 bg-white/5 mx-3"></div>
              <div className={`flex items-center gap-2 ${step >= 2 ? 'text-[#d10a0a] font-bold' : ''}`}>
                <span className={`w-5.5 h-5.5 border rounded-full flex items-center justify-center text-xs font-bold ${step >= 2 ? 'border-[#d10a0a] bg-[#d10a0a]/10' : 'border-current'}`}>2</span>
                <span>Confirmação</span>
              </div>
              {isFirstPurchase && (
                <>
                  <div className="h-[1px] flex-1 bg-white/5 mx-3"></div>
                  <div className={`flex items-center gap-2 ${step === 2.5 ? 'text-amber-400 font-bold' : ''}`}>
                    <span className={`w-5.5 h-5.5 border rounded-full flex items-center justify-center text-xs font-bold ${step === 2.5 ? 'border-amber-400 bg-amber-400/20 text-amber-400' : 'border-current'}`}>🎁</span>
                    <span>Bônus R$30</span>
                  </div>
                </>
              )}
              <div className="h-[1px] flex-1 bg-white/5 mx-3"></div>
              <div className={`flex items-center gap-2 ${step === 3 ? 'text-[#d10a0a] font-bold' : ''}`}>
                <span className={`w-5.5 h-5.5 border rounded-full flex items-center justify-center text-xs font-bold ${step === 3 ? 'border-[#d10a0a] bg-[#d10a0a]/10' : 'border-current'}`}>3</span>
                <span>Pagamento</span>
              </div>
            </div>

            {errorMsg && (
              <div className="mb-6 bg-red-950/40 border border-red-500/30 p-3.5 text-red-200 text-xs font-barlow rounded-xl">
                ⚠️ {errorMsg}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4 animate-fadeIn text-left pt-2 pb-2">
                {existingCustomerNotice && (
                  <div className="bg-[#39b54a]/15 border border-[#39b54a]/40 text-[#39b54a] px-3.5 py-2.5 rounded-xl text-xs font-barlow flex items-center gap-2 mb-2 animate-fadeIn">
                    <span className="text-base shrink-0">✅</span>
                    <span>{existingCustomerNotice}</span>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Input
                      label="Primeiro Nome *"
                      type="text"
                      value={firstName}
                      onChange={e => setFirstName(formatName(e.target.value))}
                      placeholder="Seu nome"
                    />
                  </div>
                  <div>
                    <Input
                      label="Sobrenome *"
                      type="text"
                      value={lastName}
                      onChange={e => setLastName(formatName(e.target.value))}
                      placeholder="Seu sobrenome"
                    />
                  </div>
                </div>

                <div>
                  <Input
                    label="E-mail *"
                    type="email"
                    value={email}
                    onChange={e => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError('');
                    }}
                    onBlur={() => {
                      if (email.trim()) {
                        const vEmail = validateEmail(email);
                        if (!vEmail.isValid) setEmailError(vEmail.message);
                      }
                    }}
                    error={emailError}
                    placeholder="seu@gmail.com"
                  />
                </div>

                <div>
                   <Input
                     label="Whatsapp (Com DDD) *"
                     type="tel"
                     value={phone}
                     onChange={e => handlePhoneChange(e.target.value)}
                     placeholder="(11) 98029-5452"
                     inputClassName="font-mono"
                   />
                </div>

                <div>
                   <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-2 font-oswald">Tipo de Documento *</label>
                   <div className="flex items-center gap-6 mb-3">
                     <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" checked={docType === 'CPF'} onChange={() => {setDocType('CPF'); setDocument('');}} className="w-4 h-4 accent-[#d10a0a]" />
                        <span className="text-sm">CPF</span>
                     </label>
                     <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" checked={docType === 'Passaporte'} onChange={() => {setDocType('Passaporte'); setDocument('');}} className="w-4 h-4 accent-[#d10a0a]" />
                        <span className="text-sm">Passaporte (Estrangeiro)</span>
                     </label>
                   </div>

                   <Input
                     label="Número do Documento *"
                     type="text"
                     value={document}
                     onChange={e => handleDocChange(e.target.value)}
                     placeholder={docType === 'CPF' ? "000.000.000-00" : "Código do Passaporte"}
                     inputClassName="font-mono"
                   />
                </div>

                <div className="pt-6 mt-5">
                  <div className="flex justify-between items-center mb-6 font-barlow">
                    <span className="text-xs font-semibold uppercase tracking-wider text-white font-oswald">Total:</span>
                    <span className="text-2xl text-[#d10a0a] font-bold font-oswald">R$ {amount.toFixed(2).replace('.', ',')}</span>
                  </div>

                  <Button
                    onClick={handleNextStep}
                    variant="primary"
                    fullWidth
                    size="lg"
                    
                    className="shadow-[0_4px_20px_rgba(209, 10, 10,0.25)]"
                    icon={<i className="ph ph-arrow-right"></i>}
                  >
                    CONTINUAR
                  </Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4 animate-fadeIn text-left">
                <div className="mb-4">
                  <button onClick={() => setStep(1)} className="text-[#d10a0a] text-xs font-oswald font-bold uppercase tracking-wider hover:text-white flex items-center gap-1 cursor-pointer">
                    ← VOLTAR
                  </button>
                </div>
                
                <div className="bg-[#111119] border border-white/5 p-5 rounded-2xl">
                  <h3 className="font-oswald font-bold text-base text-[#d10a0a] uppercase tracking-wide mb-3 flex items-center gap-2">
                    <i className="ph ph-file-text"></i> Regras e Termos
                  </h3>
                  <ul className="text-gray-300 font-barlow text-sm space-y-4 marker-orange">
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#d10a0a] mt-1.5"></div>
                      <p>Sua entrada no valor de <strong>R$ {itemData?.basePrice !== undefined ? Number(itemData.basePrice).toFixed(2).replace('.', ',') : (Number(itemData?.price) || 0).toFixed(2).replace('.', ',')}</strong> será acrescida da <strong>taxa administrativa de R$ {itemData?.taxValue !== undefined ? Number(itemData.taxValue).toFixed(2).replace('.', ',') : '0,00'}</strong>, totalizando <strong>R$ {amount.toFixed(2).replace('.', ',')}</strong>.</p>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#d10a0a] mt-1.5"></div>
                      <p>Este ingresso é <strong>pessoal e intransferível</strong>. Somente o titular da compra poderá utilizá-lo.</p>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#d10a0a] mt-1.5"></div>
                      <p>Na entrada, é necessário apresentar o voucher, <strong>impresso ou em formato digital</strong>.</p>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#d10a0a] mt-1.5"></div>
                      <p>Também é <strong>obrigatória</strong> a apresentação de um documento de identificação original com foto.</p>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#d10a0a] mt-1.5"></div>
                      <p>Este ingresso <strong>não é passível de estorno.</strong></p>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#d10a0a] mt-1.5"></div>
                      <p>Todas as informações adicionais e regras de conduta sobre o evento estão disponíveis em nosso site.</p>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 shrink-0 rounded-full bg-[#d10a0a] mt-1.5"></div>
                      <p>Em caso de dúvidas, fale com a nossa equipe pelo chat do site ou WhatsApp.</p>
                    </li>
                  </ul>
                </div>

                <label className="flex items-start gap-3 cursor-pointer mt-4 p-4 border border-white/5 hover:border-white/10 transition-colors bg-white/2 select-none">
                  <input type="checkbox" checked={agreedToTerms} onChange={e => {setAgreedToTerms(e.target.checked); setErrorMsg('');}} className="accent-[#d10a0a] w-5 h-5 shrink-0 mt-0.5 cursor-pointer" />
                  <span className="font-barlow text-gray-300 text-sm leading-normal">Li e concordo com todos os termos e regras de utilização deste ingresso.</span>
                </label>

                <div className="pt-4">
                  <Button
                    onClick={handleNextStep}
                    variant="primary"
                    fullWidth
                    size="lg"
                    className="shadow-[0_4px_25px_rgba(209, 10, 10,0.35)]"
                    icon={<i className="ph ph-arrow-right"></i>}
                  >
                    {isFirstPurchase ? 'AVANÇAR PARA BÔNUS DE BOAS-VINDAS' : 'IR PARA PAGAMENTO'}
                  </Button>
                </div>
              </div>
            )}

            {step === 2.5 && (
              <div className="space-y-5 animate-fadeIn text-center py-2">
                <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-tr from-amber-500/20 to-indigo-500/20 border-2 border-amber-400 flex items-center justify-center shadow-[0_0_25px_rgba(245,158,11,0.35)] animate-bounce">
                  <span className="text-3xl">🎁</span>
                </div>

                <div>
                  <span className="inline-block px-3.5 py-1 bg-amber-400/10 border border-amber-400/30 text-amber-400 text-xs font-oswald font-bold uppercase tracking-widest rounded-full mb-2">
                    🎉 PRESENTE DE BOAS-VINDAS • 1º CADASTRO
                  </span>
                  <h3 className="font-oswald font-black text-2xl sm:text-3xl uppercase tracking-wider text-white">
                    VOCÊ GANHOU UM VOUCHER DE <span className="text-[#39b54a]">R$ 30,00</span>!
                  </h3>
                  <p className="font-barlow text-xs sm:text-sm text-gray-300 max-w-md mx-auto mt-2 leading-relaxed">
                    Identificamos que este é o seu <strong>primeiro cadastro no Upgrade Club</strong>. Como presente de boas-vindas, liberamos um crédito exclusivo de <strong>R$ 30,00 de consumação</strong> no bar para você aproveitar durante o evento!
                  </p>
                </div>

                {/* Card do Voucher */}
                <div className="bg-[#121218] border-2 border-dashed border-amber-400/60 rounded-2xl p-5 max-w-md mx-auto relative overflow-hidden text-left shadow-xl">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🍸</span>
                      <span className="font-oswald text-xs uppercase tracking-widest text-gray-400 font-bold">VOUCHER DE CONSUMAÇÃO</span>
                    </div>
                    <span className="font-oswald font-extrabold text-2xl text-[#39b54a] tracking-tight">R$ 30,00</span>
                  </div>

                  <div className="space-y-1.5 text-xs font-barlow text-gray-300">
                    <p className="flex items-center gap-2">
                      <span className="text-gray-500 font-oswald uppercase text-[10px]">Titular:</span>
                      <strong className="text-white uppercase">{firstName} {lastName}</strong>
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="text-gray-500 font-oswald uppercase text-[10px]">WhatsApp:</span>
                      <strong className="text-white">{phone}</strong>
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="text-gray-500 font-oswald uppercase text-[10px]">Utilização:</span>
                      <span className="text-amber-400 font-medium">Válido no bar durante o evento</span>
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-barlow text-gray-400">
                    <span>Status do Benefício:</span>
                    <span className="text-[#39b54a] font-bold font-oswald uppercase tracking-wider flex items-center gap-1">
                      ✅ Liberado no 1º Cadastro
                    </span>
                  </div>
                </div>

                {/* Botão de Habilitar e Continuar */}
                <div className="pt-2 max-w-md mx-auto">
                  <Button
                    onClick={() => {
                      setBonusEnabled(true);
                      setStep(3);
                    }}
                    variant="primary"
                    fullWidth
                    size="lg"
                    className="!bg-[#d10a0a] hover:!bg-[#b00808] !text-white font-black shadow-[0_4px_30px_rgba(209,10,10,0.4)] border border-[#d10a0a] cursor-pointer min-h-[52px] no-neon"
                  >
                    HABILITAR MEU VOUCHER DE R$ 30 E IR PARA O PAGAMENTO
                  </Button>

                  <button
                    onClick={() => setStep(2)}
                    className="mt-3 text-gray-400 hover:text-white text-xs font-oswald uppercase tracking-widest cursor-pointer block mx-auto"
                  >
                    ← Voltar aos Termos
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4 animate-fadeIn text-left">
                <div className="mb-4">
                  <button onClick={() => setStep(isFirstPurchase ? 2.5 : 2)} className="text-[#d10a0a] text-xs font-oswald font-bold uppercase tracking-wider hover:text-white flex items-center gap-1 cursor-pointer">
                    ← VOLTAR
                  </button>
                </div>
                
                {paymentStatus === 'approved' ? (
                    <div className="text-center py-10 text-[#39b54a] font-oswald text-xl uppercase tracking-widest">
                       <i className="ph-fill ph-check-circle text-5xl mb-4"></i>
                       <p>Pagamento Aprovado!</p>
                       <p className="text-xs font-barlow text-white mt-2">Você será redirecionado em instantes...</p>
                    </div>
                ) : paymentStatus === 'pending' ? (
                    <div className="text-center py-10 text-[#d10a0a] font-oswald text-xl uppercase tracking-widest">
                       <i className="ph-fill ph-clock text-5xl mb-4"></i>
                       <p>Aguardando Pagamento!</p>
                       <p className="text-xs font-barlow text-white mt-2">Você será redirecionado para as instruções...</p>
                    </div>
                ) : (
                    <div className="bg-white rounded p-1 text-black" id="mp-brick-container">
                       {mpPublicKey ? (
                         <Payment
                             initialization={initialization}
                             customization={customization as any}
                             onSubmit={onSubmit}
                             onReady={onReady}
                             onError={onError}
                         />
                       ) : (
                         <div className="py-8 text-center text-sm font-oswald text-gray-500 uppercase tracking-widest">
                           Carregando sistema de pagamento...
                         </div>
                       )}
                    </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      
      {showSuccessModal && successData && (
        <SuccessDialog
          isOpen={showSuccessModal}
          onClose={() => {
            setShowSuccessModal(false);
            onClose();
          }}
          title={successData.title}
          message={successData.message}
          code={successData.code}
          whatsappMessage={successData.whatsappMessage}
          eventName={successData.eventName}
          eventDate={successData.eventDate}
          customerName={successData.customerName}
          customerEmail={successData.customerEmail}
          customerPhone={successData.customerPhone}
          paymentId={successData.paymentId}
          totalPaid={successData.totalPaid}
          instructions={successData.instructions}
          firstPurchaseVoucher={successData.firstPurchaseVoucher}
        />
      )}
    </div>
  );
});
