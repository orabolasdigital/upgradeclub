/**
 * FLUXO DE PAGAMENTO ESTÁVEL — NÃO ALTERAR SEM AUTORIZAÇÃO
 */
import React, { useState, useEffect } from 'react';
import { X, MapPinLine, House, IdentificationCard, Truck, ShoppingCart, ArrowRight } from '@phosphor-icons/react';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { isValidName, isValidEmail, isValidWhatsApp, validateCPF, formatName, validateName, validateSobrenome, isBlockedEmail, validateEmail, validatePhone, formatPhone } from '../utils/formValidation';
import { initMercadoPago, Payment } from '@mercadopago/sdk-react';
import { SuccessDialog } from './SuccessDialog';
import { useNavigate } from 'react-router-dom';
import { ENABLED_PAYMENT_METHODS } from '../config/payment';

interface CheckoutProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: any[];
  shippingConfig: any;
  onClearCart: () => void;
}

export function StoreCheckoutModal({ isOpen, onClose, cartItems, shippingConfig, onClearCart }: CheckoutProps) {
  const { config: wppConfig } = useWhatsApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Dados, 2: Entrega, 3: Políticas, 4: Pagamento / Finalização
  
  const [mpPublicKey, setMpPublicKey] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'idle'|'approved'|'pending'|'rejected'>('idle');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successData, setSuccessData] = useState<any>(null);

  // User Data
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [phone, setPhone] = useState('');
  const [docType, setDocType] = useState('CPF');
  const [userDocument, setUserDocument] = useState('');
  
  // Delivery Data
  const [isInternational, setIsInternational] = useState(false);
  const [deliveryData, setDeliveryData] = useState({ 
    type: 'pickup', 
    zipcode: '', 
    address: '', 
    number: '', 
    comp: '', 
    district: '', 
    city: '', 
    state: '', 
    country: 'Brasil' 
  });
  const [shippingOption, setShippingOption] = useState<{ id: string, name: string, time?: string, price: number } | null>(null);
  const [shippingOptionsList, setShippingOptionsList] = useState<any[]>([]);
  
  const [agreedToPolicies, setAgreedToPolicies] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [shippingLoading, setShippingLoading] = useState(false);

  // Total calculation
  const subtotal = cartItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const discount = deliveryData.type === 'pickup' ? Number((subtotal * 0.05).toFixed(2)) : 0;
  const totalRaw = subtotal - discount + (shippingOption ? shippingOption.price : 0);
  const total = Number(totalRaw.toFixed(2));

  useEffect(() => {
    if (isOpen) {
      fetch('/api/mercadopago/config/public')
        .then(res => res.json())
        .then(data => {
          if (data.publicKey) {
            setMpPublicKey(data.publicKey);
            initMercadoPago(data.publicKey, { locale: 'pt-BR' });
          }
        })
        .catch(err => console.error('Erro ao carregar publicKey do MP', err));
    } else {
      setStep(1);
      setShippingOption(null);
      setAgreedToPolicies(false);
      setErrorMsg('');
      setLoading(false);
      setPaymentStatus('idle');
    }
  }, [isOpen]);

  const handlePhoneChange = (val: string) => {
    setPhone(formatPhone(val));
  };

  const handleDocChange = (val: string) => {
    if (docType === 'CPF') {
      const clean = val.replace(/\D/g, '');
      setUserDocument(clean.substring(0, 11));
    } else {
      setUserDocument(val);
    }
  };

  const calculateShipping = async (zip: string, state: string) => {
    setShippingLoading(true);
    setShippingOptionsList([]);
    try {
      const options = [];
      const rates = shippingConfig?.rates || [];
      const discount5kmEnabled = shippingConfig?.discount5kmEnabled ?? true;
      const discount5kmValue = shippingConfig?.discount5kmValue ?? 5;
      const free10kmEnabled = shippingConfig?.free10kmEnabled ?? true;
      const showSobConsulta = shippingConfig?.showSobConsulta ?? true;

      const activeRates = rates.filter((r: any) => r.statusActive);

      if (isInternational) {
        const intlRule = activeRates.find((r: any) => r.ruleType === 'Internacional');
        if (intlRule && intlRule.intlActive) {
          options.push({ 
            id: 'intl', 
            name: 'Envio Internacional', 
            price: intlRule.intlValue, 
            time: intlRule.intlTime 
          });
        } else {
          options.push({ id: 'intl', name: 'Envio Internacional', price: 150, time: 'sob consulta' });
        }
      } else {
        let distance = 999;
        try {
          const resDist = await fetch(`https://nominatim.openstreetmap.org/search?postalcode=${zip}&country=Brazil&format=json`);
          const dataDist = await resDist.json();
          if (dataDist && dataDist.length > 0) {
            const lat2 = parseFloat(dataDist[0].lat);
            const lon2 = parseFloat(dataDist[0].lon);
            const lat1 = -23.586250;
            const lon1 = -46.643679;
            
            const toRad = (x: number) => (x * Math.PI) / 180;
            const R = 6371; 
            const dLat = toRad(lat2 - lat1);
            const dLon = toRad(lon2 - lon1);
            const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
                      Math.sin(dLon / 2) * Math.sin(dLon / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            distance = R * c;
          }
        } catch(e) {
          console.error("Falha ao calcular distância por CEP", e);
        }
        
        if (distance <= 10 && free10kmEnabled && distance > 5) {
          options.push({ id: 'free10km', name: 'Frete Grátis, entrega local', price: 0, time: '1 a 2 dias' });
          setShippingOptionsList(options);
          return; 
        }

        let applicableRate = activeRates.find((r: any) => r.ruleType === 'Estado' && (r.id === state || r.name.includes(`, ${state}`) || r.name.endsWith(` ${state}`)));

        if (!applicableRate) {
          applicableRate = activeRates.find((r: any) => r.ruleType === 'Estado' && (r.id === 'SP' || r.name.includes('São Paulo'))); 
        }

        if (distance <= 5) {
          const distRule = activeRates.find((r: any) => r.ruleType === 'Distância' && (r.id === '5km' || r.name === 'Até 5 km'));
          if (distRule) applicableRate = distRule;
        } else if (distance <= 10 && !free10kmEnabled) {
          const distRule = activeRates.find((r: any) => r.ruleType === 'Distância' && (r.id === '10km' || r.name === 'Até 10 km'));
          if (distRule) applicableRate = distRule;
        } else if (distance <= 30) {
          const distRule = activeRates.find((r: any) => r.ruleType === 'Distância' && (r.id === '30km' || r.name === 'Até 30 km'));
          if (distRule) applicableRate = distRule;
        } else if (distance <= 50) {
          const distRule = activeRates.find((r: any) => r.ruleType === 'Distância' && (r.id === '50km' || r.name === 'Até 50 km'));
          if (distRule) applicableRate = distRule;
        }

        if (applicableRate) {
          let isLocalDiscountActive = distance <= 5 && discount5kmEnabled;
          const applyDiscount = (val: number) => isLocalDiscountActive ? Number((val * (1 - (discount5kmValue / 100))).toFixed(2)) : Number(val.toFixed(2));
          const discountText = isLocalDiscountActive ? ` (-${discount5kmValue}%)` : '';

          if (applicableRate.pacActive) {
            options.push({ id: 'pac', name: `Correios PAC${discountText}`, time: applicableRate.pacTime, price: applyDiscount(applicableRate.pacValue), originalPrice: applicableRate.pacValue });
          }
          if (applicableRate.sedexActive) {
            options.push({ id: 'sedex', name: `Correios SEDEX${discountText}`, time: applicableRate.sedexTime, price: applyDiscount(applicableRate.sedexValue), originalPrice: applicableRate.sedexValue });
          }
          if (applicableRate.sedex10Active) {
            options.push({ id: 'sedex10', name: `Correios SEDEX 10${discountText}`, time: applicableRate.sedex10Time, price: applyDiscount(applicableRate.sedex10Value), originalPrice: applicableRate.sedex10Value });
          }
        } else {
          options.push({ id: 'pac', name: 'Correios PAC', time: '3 a 5 dias', price: 35.00 });
          options.push({ id: 'sedex', name: 'Correios SEDEX', time: '1 a 2 dias', price: 55.00 });
          options.push({ id: 'sedex10', name: 'Correios SEDEX 10', time: 'até 10h', price: 75.00 });
        }
      }
      
      let finalOptions = options;
      if (!showSobConsulta) {
        finalOptions = finalOptions.filter(opt => !opt.time || !opt.time.toLowerCase().includes('sob consulta'));
      }
      
      setShippingOptionsList(finalOptions);
    } catch (err) {
      console.error("Erro calcular frete:", err);
      setShippingOptionsList([
        { id: 'pac', name: 'Correios PAC', time: '3 a 5 dias', price: 35.00 },
        { id: 'sedex', name: 'Correios SEDEX', time: '1 a 2 dias', price: 55.00 }
      ]);
    } finally {
      setShippingLoading(false);
    }
  };

  const handleZipcodeChange = async (val: string) => {
    if (isInternational) {
      setDeliveryData(prev => ({ ...prev, zipcode: val }));
      if (val.length > 3) {
        calculateShipping(val, '');
      }
      return;
    }

    const raw = val.replace(/\D/g, '');
    let formatted = raw;
    if (raw.length > 5) {
      formatted = `${raw.slice(0, 5)}-${raw.slice(5, 8)}`;
    }
    
    setDeliveryData(prev => ({ ...prev, zipcode: formatted }));

    if (raw.length === 8) {
      setShippingLoading(true);
      setErrorMsg('');
      try {
        const res = await fetch(`https://viacep.com.br/ws/${raw}/json/`);
        const data = await res.json();
        if (!data.erro) {
          setDeliveryData(prev => ({
            ...prev,
            address: data.logradouro || '',
            district: data.bairro || '',
            city: data.localidade || '',
            state: data.uf || '',
            country: 'Brasil'
          }));
          if (deliveryData.type === 'delivery') {
            calculateShipping(raw, data.uf);
          }
        } else {
          setDeliveryData(prev => ({ ...prev, address: '', district: '', city: '', state: '' }));
          setShippingLoading(false);
          setShippingOptionsList([]);
          setErrorMsg('CEP não localizado.');
        }
      } catch (e) {
        console.error("Erro viaCEP", e);
        setShippingLoading(false);
        setErrorMsg('Falha ao buscar o CEP brasileiro.');
      }
    } else {
      setShippingOptionsList([]);
      setShippingOption(null);
    }
  };

  const validateStep1 = () => {
    setErrorMsg('');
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
      const cleanDoc = userDocument.replace(/\D/g, '');
      if (!validateCPF(cleanDoc)) {
        setErrorMsg('CPF inválido.');
        return false;
      }
    } else {
      if (!userDocument.trim()) {
        setErrorMsg('Por favor, informe seu Passaporte ou documento.');
        return false;
      }
    }

    setFirstName(formatName(firstName));
    setLastName(formatName(lastName));
    return true;
  };

  const [validatingEmail, setValidatingEmail] = useState(false);

  const nextStep = async () => {
    setErrorMsg('');
    if (step === 1) {
      if (!validateStep1()) return;

      try {
        setValidatingEmail(true);
        const emailRes = await fetch('/api/validate-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.toLowerCase().trim() })
        });
        const emailData = await emailRes.json().catch(() => ({}));
        if (!emailRes.ok || emailData.valid === false) {
          setErrorMsg(emailData.message || emailData.error || 'O e-mail informado não parece ser válido ou capaz de receber mensagens. Digite um e-mail verdadeiro.');
          setValidatingEmail(false);
          return;
        }
      } catch (errEmail) {
        console.warn('[STORE EMAIL VALIDATION WARN]', errEmail);
      } finally {
        setValidatingEmail(false);
      }

      setStep(2);
    } else if (step === 2) {
      if (deliveryData.type === 'delivery') {
        if (!shippingOption) return setErrorMsg('Selecione uma opção de envio/frete.');
        if (!deliveryData.zipcode || !deliveryData.address) return setErrorMsg('Insira o endereço completo de entrega.');
        if (!isInternational && !deliveryData.number) return setErrorMsg('Insira o número do seu imóvel.');
        if (isInternational && !deliveryData.country) return setErrorMsg('Insira o país correspondente.');
      }
      setStep(3);
    } else if (step === 3) {
      if (!agreedToPolicies) return setErrorMsg('Você precisa ler e concordar com os termos da loja para prosseguir.');
      setStep(4);
    }
  };

  const prevStep = () => {
    setErrorMsg('');
    setStep(step - 1);
  };

  const onSubmitPayment = async (param: any, additionalData: any) => {
    console.log("[MP DEBUG] onSubmit chamado");
    console.log("[MP DEBUG] formData recebido:", param?.formData);
    console.log("[MP DEBUG] additionalData:", additionalData);
    const { selectedPaymentMethod, formData } = param || {};
    return new Promise<void>((resolve, reject) => {
      console.log("[MP ONSUBMIT] Payload base formData:", formData);
      const payload = {
        formData,
        payerConfig: {
          type: 'produto',
          items: cartItems.map(item => ({
            id: item.id || '',
            name: item.name || item.title || 'Produto Loja',
            title: item.name || item.title || 'Produto Loja',
            price: Number(item.price),
            quantity: Number(item.quantity),
            size: item.size || '',
            color: item.color || '',
            estampa: item.estampa || item.estampaNome || '',
            estampaUrl: item.estampaUrl || ''
          })),
          customerDetails: {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.toLowerCase().trim(),
            phone: phone.replace(/\D/g, ''),
            docType,
            document: docType === 'CPF' ? userDocument.replace(/\D/g, '') : userDocument.trim()
          },
          deliveryData,
          shippingOption,
          totalAmount: Number(total)
        }
      };

      console.log("[MP ONSUBMIT] payload enviado ao backend:", payload);
      console.log("[MP ONSUBMIT] endpoint chamado:", "/api/mercadopago/create-payment");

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
             if (data.status === 'approved') {
               onClearCart();
             }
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

                // onClose(); removing this so the modal stays alive to show SuccessDialog
                
                if (data.status === 'approved') {
                  const itemsName = cartItems.map(i => i.name || i.title).join(', ');
                  let whatsappMsg = wppConfig?.msgLoja || 'Oi Rick,\nFiz uma compra na loja pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Itens: {itens}\n- Envio: {envio}\n- Prazo: {prazo}\n- Código: {codigo}';
                  whatsappMsg = whatsappMsg.replace(/{nome}/gi, `${firstName} ${lastName}`)
                    .replace(/{whatsapp}/gi, phone)
                    .replace(/{email}/gi, email)
                    .replace(/{itens}/gi, itemsName)
                    .replace(/{envio}/gi, deliveryData.type === 'pickup' ? 'Retirada na loja' : shippingOption?.name || 'Correios')
                    .replace(/{prazo}/gi, deliveryData.type === 'pickup' ? 'Imediato' : shippingOption?.time ? `${shippingOption.time}` : '')
                    .replace(/{codigo}/gi, String(data.id));

                  setSuccessData({
                    title: 'Pedido Confirmado!',
                    message: `Seu pagamento foi confirmado! Agradecemos a preferência e já registramos sua compra no sistema.\n\nItens: ${itemsName}\nValor: R$ ${total.toFixed(2).replace('.', ',')}`,
                    code: String(data.id),
                    whatsappMessage: whatsappMsg,
                    eventName: "Itens: " + itemsName,
                    eventDate: new Date().toLocaleDateString(),
                    customerName: `${firstName} ${lastName}`,
                    customerEmail: email,
                    customerPhone: phone,
                    paymentId: String(data.id),
                    totalPaid: total.toFixed(2).replace('.', ','),
                    instructions: deliveryData.type === 'pickup' ? "Retirada na loja: apresente este código no balcão." : `Entrega via ${shippingOption?.name}: aguarde o envio no endereço cadastrado.`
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110000] flex items-center justify-center p-4 font-barlow text-white">
      <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative bg-[#0a0a0a] border border-white/10 w-full max-w-2xl max-h-[75vh] md:max-h-[85vh] overflow-y-auto z-10 flex flex-col shadow-[0_20px_50px_rgba(0,0,0,0.7)] rounded-2xl hidden-scrollbar global-responsive-modal">
        
        <div className="sticky top-0 bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-white/5 p-5 flex justify-between items-center z-20">
          <h2 className="font-oswald font-black uppercase text-base tracking-wider flex items-center gap-2">
            <ShoppingCart className="text-[#d10a0a]" /> Finalizar Compra
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/5 text-gray-400 hover:text-white rounded-full transition-colors cursor-pointer"><X size={18}/></button>
        </div>

        <div className="p-6 md:p-8 space-y-6 relative flex-1">
          {loading && (
            <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-50 gap-4">
              <div className="w-12 h-12 border-4 border-[#3b4cff]/20 border-t-[#d10a0a] rounded-full animate-spin"></div>
              <p className="font-oswald font-bold text-white uppercase tracking-widest text-xs animate-pulse">Orbitando dados de pagamento...</p>
            </div>
          )}

          {/* Abas de Progresso */}
          <div className="flex justify-between items-center pb-4 border-b border-white/5 relative select-none">
            {[
              { s: 1, label: 'Dados' }, 
              { s: 2, label: 'Entrega' }, 
              { s: 3, label: 'Políticas' }, 
              { s: 4, label: 'Pagamento' }
            ].map(item => (
              <div key={item.s} className="flex flex-col items-center gap-1.5 px-2">
                <div className={`w-5.5 h-5.5 rounded-full flex items-center justify-center text-xs font-bold border transition-colors ${step >= item.s ? 'bg-[#d10a0a] border-[#d10a0a] text-white font-bold' : 'border-white/10 text-gray-500'}`}>
                  {item.s}
                </div>
                <span className={`text-[10px] uppercase font-oswald tracking-widest hidden sm:block ${step >= item.s ? 'text-[#3b4cff]' : 'text-gray-500'}`}>{item.label}</span>
              </div>
            ))}
          </div>

          {errorMsg && (
            <div className="bg-red-955/40 border border-red-500/30 p-3.5 text-red-200 text-xs font-barlow rounded-xl mb-4">
              ⚠️ {errorMsg}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4 animate-fadeIn text-left">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">Primeiro Nome *</label>
                  <input type="text" value={firstName} onChange={e => setFirstName(formatName(e.target.value))} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-white focus:border-[#3b4cff] outline-none text-xs transition-colors" placeholder="Ex: Cristiano" />
                </div>
                <div>
                  <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">Sobrenome *</label>
                  <input type="text" value={lastName} onChange={e => setLastName(formatName(e.target.value))} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-white focus:border-[#3b4cff] outline-none text-xs transition-colors" placeholder="Ex: Silva" />
                </div>
              </div>
              <div>
                <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">E-mail *</label>
                <input 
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
                  className={`w-full bg-white/5 border ${emailError ? 'border-red-500 bg-red-500/5' : 'border-white/10'} p-3.5 rounded-xl text-white focus:border-[#3b4cff] outline-none text-xs transition-colors`} 
                  placeholder="seu@gmail.com" 
                />
                {emailError && <span className="font-barlow text-xs text-red-400 mt-1 block">{emailError}</span>}
              </div>
              <div>
                <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">WhatsApp *</label>
                <input type="tel" value={phone} onChange={e => handlePhoneChange(e.target.value)} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-white focus:border-[#3b4cff] outline-none text-xs font-mono" placeholder="(11) 98029-5452" />
              </div>
              
              <div>
                 <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-2 font-oswald">Tipo de Documento *</label>
                 <div className="flex items-center gap-6 mb-3">
                   <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" checked={docType === 'CPF'} onChange={() => {setDocType('CPF'); setUserDocument('');}} className="w-4 h-4 accent-[#d10a0a]" />
                      <span className="text-sm">CPF</span>
                   </label>
                   <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" checked={docType === 'Passaporte'} onChange={() => {setDocType('Passaporte'); setUserDocument('');}} className="w-4 h-4 accent-[#d10a0a]" />
                      <span className="text-sm">Passaporte (Estrangeiro)</span>
                   </label>
                 </div>

                 <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">Número do Documento *</label>
                 <input type="text" value={userDocument} onChange={e => handleDocChange(e.target.value)} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-white focus:border-[#3b4cff] outline-none text-xs transition-all duration-300 font-mono" placeholder={docType === 'CPF' ? "000.000.000-00" : "Código do Passaporte"} />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-fadeIn text-left">
              <h3 className="font-oswald font-black text-xs text-gray-300 uppercase tracking-widest flex items-center gap-1.5"><Truck /> Método de Recebimento</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button onClick={() => { setDeliveryData({...deliveryData, type: 'pickup'}); setShippingOption(null); }} className={`p-4 border rounded-xl flex flex-col items-center justify-center gap-2 transition-all relative cursor-pointer ${deliveryData.type === 'pickup' ? 'border-[#3b4cff] bg-[#3b4cff]/10 text-white' : 'border-white/5 hover:border-white/10'}`}>
                  <span className="absolute top-2 right-2 bg-gradient-to-r from-[#1c1a8f] to-[#d10a0a] text-white font-oswald text-[9px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">ISENTO</span>
                  <House size={28} />
                  <span className="font-oswald font-bold text-xs text-center">Retirar na Upgrade Club<br/><span className="text-[10px] text-green-400 font-bold font-barlow">Prazo: 3 dias úteis</span></span>
                </button>
                
                <button onClick={() => setDeliveryData({...deliveryData, type: 'delivery'})} className={`p-4 border rounded-xl flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${deliveryData.type === 'delivery' ? 'border-[#3b4cff] bg-[#3b4cff]/10 text-white' : 'border-white/5 hover:border-white/10'}`}>
                  <MapPinLine size={28} />
                  <span className="font-oswald font-bold text-xs text-center">Receber em Casa<br/><span className="text-[10px] text-gray-400 font-normal font-barlow">Envio via transportadora</span></span>
                </button>
              </div>

              {deliveryData.type === 'pickup' && (
                <div className="bg-[#1c1a8f]/15 border border-[#3b4cff]/30 p-3.5 rounded-xl text-xs text-gray-200 font-barlow flex items-start gap-3 animate-fadeIn">
                  <span className="text-xl">📍</span>
                  <div>
                    <strong className="text-[#3b4cff] font-oswald uppercase block mb-1 text-xs">Ponto de Retirada na Upgrade Club:</strong>
                    <p className="text-gray-300">R. Santa Isabel, 198, Vila Buarque, São Paulo, SP</p>
                    <p className="mt-1 text-green-400 font-semibold">✓ Prazo: Seu pedido estará disponível para retirada em até <strong>3 dias úteis</strong> após a aprovação.</p>
                  </div>
                </div>
              )}

              {deliveryData.type === 'delivery' && (
                <div className="space-y-4 pt-4 border-t border-white/5">
                  <div className={`grid grid-cols-1 ${isInternational ? 'md:grid-cols-2' : 'md:grid-cols-[1.2fr_2fr]'} gap-4`}>
                    <div>
                      <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">{isInternational ? 'ZIP Code' : 'CEP *'}</label>
                      <input type="text" maxLength={isInternational ? 20 : 9} placeholder={isInternational ? "ZIP Code" : "00000-000"} value={deliveryData.zipcode} onChange={e => handleZipcodeChange(e.target.value)} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-white text-xs outline-none focus:border-[#3b4cff]"/>
                      {!isInternational && <button type="button" onClick={() => { setIsInternational(true); setDeliveryData({ ...deliveryData, zipcode: '', country: '', state: '' }); setShippingOptionsList([]); setShippingOption(null); }} className="text-2xs text-[#3b4cff] mt-2 underline text-left block font-oswald font-bold uppercase tracking-wider">Envio Internacional</button>}
                      {isInternational && <button type="button" onClick={() => { setIsInternational(false); setDeliveryData({ ...deliveryData, zipcode: '', country: 'Brasil', state: '' }); setShippingOptionsList([]); setShippingOption(null); }} className="text-2xs text-gray-500 mt-2 underline text-left block font-oswald font-bold uppercase tracking-wider">Voltar ao CEP BR</button>}
                    </div>
                    {isInternational ? (
                      <div>
                        <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">País *</label>
                        <input type="text" value={deliveryData.country} onChange={e => setDeliveryData({...deliveryData, country: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-white text-xs outline-none focus:border-[#3b4cff]"/>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">Endereço *</label>
                        <input type="text" value={deliveryData.address} onChange={e => setDeliveryData({...deliveryData, address: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-white text-xs outline-none focus:border-[#3b4cff]"/>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">Bairro</label>
                      <input type="text" value={deliveryData.district} onChange={e => setDeliveryData({...deliveryData, district: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-white text-xs outline-none"/>
                    </div>
                    <div>
                      <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">Cidade</label>
                      <input type="text" value={deliveryData.city} onChange={e => setDeliveryData({...deliveryData, city: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-white text-xs outline-none"/>
                    </div>
                    <div>
                      <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">UF</label>
                      <input type="text" value={deliveryData.state} onChange={e => setDeliveryData({...deliveryData, state: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-white text-xs outline-none" maxLength={2}/>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-4">
                    <div>
                      <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">Número *</label>
                      <input type="text" value={deliveryData.number} onChange={e => setDeliveryData({...deliveryData, number: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-white text-xs outline-none focus:border-[#3b4cff]"/>
                    </div>
                    <div>
                      <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1.5 font-oswald">Complemento</label>
                      <input type="text" value={deliveryData.comp} onChange={e => setDeliveryData({...deliveryData, comp: e.target.value})} className="w-full bg-white/5 border border-white/10 p-3.5 rounded-xl text-white text-xs outline-none"/>
                    </div>
                  </div>

                  {shippingLoading && (
                    <div className="flex items-center gap-2 text-[#3b4cff] text-xs font-oswald uppercase tracking-wider animate-pulse pt-2">
                      <div className="w-4 h-4 border-2 border-[#3b4cff]/20 border-t-[#d10a0a] rounded-full animate-spin"></div>
                      <span>Calculando opções de frete...</span>
                    </div>
                  )}

                  {!shippingLoading && shippingOptionsList.length > 0 && (
                    <div className="pt-2 space-y-2">
                      <label className="block text-gray-400 font-semibold text-[11px] uppercase tracking-wider mb-1 font-oswald">Escolha uma Opção de Envio</label>
                      {shippingOptionsList.map(opt => (
                        <label key={opt.id} className={`flex items-center justify-between p-3.5 border cursor-pointer select-none rounded-xl transition-colors ${shippingOption?.id === opt.id ? 'border-[#3b4cff] bg-[#3b4cff]/10 text-white' : 'border-white/5 hover:border-white/10'}`}>
                          <div className="flex items-center gap-3">
                            <input type="radio" name="shipping" checked={shippingOption?.id === opt.id} onChange={() => setShippingOption(opt)} className="accent-[#d10a0a] cursor-pointer"/>
                            <div className="text-left">
                              <span className="font-oswald font-bold text-xs block">{opt.name}</span>
                              {opt.time && <span className="text-[10px] text-gray-500 font-mono">Entrega estimada em {opt.time} dia(s)</span>}
                            </div>
                          </div>
                          <span className="font-mono font-bold text-xs">R$ {opt.price.toFixed(2).replace('.', ',')}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-fadeIn text-left">
              <h3 className="font-oswald font-bold text-xs text-gray-300 uppercase tracking-widest">Políticas e Termos</h3>
              <div className="bg-[#111119] border border-white/5 p-5 rounded-2xl text-xs text-gray-400 leading-relaxed space-y-3 font-barlow">
                <p>
                  1. <strong>Prazo de Trocas:</strong> O comprador possui o direito de arrependimento no prazo de até 7 dias corridos a contar da entrega da mercadoria, desde que o produto encontre-se em perfeitas condições e sem marcas de uso.
                </p>
                <p>
                  2. <strong>Retiradas no Clube:</strong> Pedidos com modalidade de retirada (pickup) devem ser retirados pelo titular nos horários de funcionamento do clube, apresentando documento oficial e o respectivo recibo eletrônico.
                </p>
              </div>

              <label className="flex items-start gap-3 p-4 border border-white/5 cursor-pointer hover:border-white/10 transition-colors bg-white/2 rounded-xl select-none">
                <input type="checkbox" checked={agreedToPolicies} onChange={e => {setAgreedToPolicies(e.target.checked); setErrorMsg('');}} className="mt-1 accent-[#d10a0a] w-5 h-5 cursor-pointer"/>
                <span className="font-barlow text-xs text-gray-400 leading-normal">
                  Declaro que li, compreendi e aceito integralmente todas as diretrizes de envio, prazos de entrega e políticas de troca da loja digital da Upgrade Club.
                </span>
              </label>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5 animate-fadeIn text-left">
              <h3 className="font-oswald font-bold text-xs text-gray-300 uppercase tracking-widest text-center">Resumo de Itens & Finalização</h3>
              
              <div className="bg-[#111119] border border-white/5 p-5 rounded-2xl space-y-3 text-xs leading-relaxed">
                {cartItems.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center bg-black/30 p-2 rounded-lg">
                    <span className="text-gray-400 font-medium">{item.quantity}x {item.name} ({item.size})</span>
                    <span className="text-gray-200 font-mono">R$ {(item.price * item.quantity).toFixed(2).replace('.', ',')}</span>
                  </div>
                ))}
                
                <div className="border-t border-white/5 pt-3 flex justify-between text-gray-500 font-mono uppercase text-2xs">
                  <span>Subtotal</span>
                  <span>R$ {subtotal.toFixed(2).replace('.', ',')}</span>
                </div>
                
                {deliveryData.type === 'pickup' && discount > 0 && (
                  <div className="flex justify-between text-green-400 font-mono uppercase text-2xs">
                    <span>Desconto Retirada (5%)</span>
                    <span>R$ {discount.toFixed(2).replace('.', ',')} de desconto</span>
                  </div>
                )}
                
                <div className="flex justify-between text-gray-500 font-mono uppercase text-2xs">
                  <span>Frete ({deliveryData.type === 'pickup' ? 'Retirada' : shippingOption?.name})</span>
                  <span>R$ {(shippingOption ? shippingOption.price : 0).toFixed(2).replace('.', ',')}</span>
                </div>

                <div className="border-t border-white/5 pt-3 flex justify-between font-oswald text-sm text-white font-black items-center mt-3">
                  <span className="uppercase text-gray-400">Total Devido:</span>
                  <span className="text-xl text-[#d10a0a] font-mono font-bold">R$ {total.toFixed(2).replace('.', ',')}</span>
                </div>
              </div>

              {paymentStatus === 'approved' ? (
                  <div className="text-center py-10 text-[#39b54a] font-oswald text-xl uppercase tracking-widest">
                     <i className="ph-fill ph-check-circle text-5xl mb-4"></i>
                     <p>Pagamento Aprovado!</p>
                     <p className="text-xs font-barlow text-white mt-2">Você será redirecionado em instantes...</p>
                  </div>
              ) : paymentStatus === 'pending' ? (
                  <div className="text-center py-10 text-[#3b4cff] font-oswald text-xl uppercase tracking-widest">
                     <i className="ph-fill ph-clock text-5xl mb-4"></i>
                     <p>Aguardando Pagamento!</p>
                     <p className="text-xs font-barlow text-white mt-2">Você será redirecionado para as instruções...</p>
                  </div>
              ) : (
                  <div className="bg-white rounded p-1 text-black" id="mp-brick-container-store">
                     {mpPublicKey ? (
                       <Payment
                           initialization={{ 
                             amount: total, 
                             payer: { 
                               email, 
                               firstName, 
                               lastName,
                               identification: {
                                 type: docType === 'CPF' ? 'CPF' : 'Outro',
                                 number: docType === 'CPF' ? userDocument.replace(/\D/g, '') : userDocument.trim()
                               }
                             } 
                           }}
                           customization={{
                             paymentMethods: ENABLED_PAYMENT_METHODS
                           }}
                           onSubmit={onSubmitPayment}
                           onReady={async () => {
                             console.log("[MP BRICKS] Payment Brick montado", { total });
                           }}
                           onError={(error: any) => {
                             console.error("[MP BRICKS] Erro interno no Brick (onError):", error);
                           }}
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

        {/* Rodapé do Modal */}
        {step < 4 && (
          <div className="sticky bottom-0 bg-[#0a0a0a] border-t border-white/5 p-4 flex justify-between items-center z-10 shrink-0">
            {step > 1 ? (
              <button onClick={prevStep} className="font-oswald text-xs uppercase tracking-wider text-gray-400 hover:text-white transition-colors cursor-pointer px-4 py-2 border border-white/5 rounded-xl hover:bg-white/5">
                ← Voltar
              </button>
            ) : <div/>}
            
            <button onClick={nextStep} disabled={validatingEmail} className="bg-[#d10a0a] text-white hover:bg-[#b00808] hover:text-white border border-transparent hover:border-[#d10a0a] font-oswald font-bold text-xs uppercase tracking-widest py-3 px-8 rounded-full transition-all duration-300 shadow-[0_4px_15px_rgba(209,10,10,0.25)] flex items-center gap-1 cursor-pointer disabled:opacity-50">
              <span>{validatingEmail ? 'Validando...' : 'Avançar'}</span> <ArrowRight size={14} weight="bold"/>
            </button>
          </div>
        )}
        
        {/* Rodapé Voltar quando no brick */}
        {step === 4 && (
           <div className="sticky bottom-0 bg-[#0a0a0a] border-t border-white/5 p-4 flex justify-start z-10 shrink-0">
             <button onClick={prevStep} className="text-[#3b4cff] text-xs font-oswald font-bold uppercase tracking-wider hover:text-white flex items-center gap-1 cursor-pointer">
               ← VOLTAR
             </button>
           </div>
        )}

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
        />
      )}
    </div>
  );
}
