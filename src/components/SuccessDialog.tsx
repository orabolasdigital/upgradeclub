import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { Ticket, ArrowLeft, CheckCircle, WhatsappLogo, EnvelopeSimple, UserCircle } from '@phosphor-icons/react';
import { QRCodeSVG } from 'qrcode.react';

interface SuccessDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  code?: string;
  whatsappMessage: string;
  pixInfo?: { qr_code: string, qr_code_base64: string };
  // Extended fields for Ticket Voucher layout
  eventName?: string;
  eventDate?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  paymentId?: string;
  totalPaid?: string;
  instructions?: string;
  creationDate?: string;
  validityDate?: string;
  isVoucherSuccess?: boolean;
  firstPurchaseVoucher?: {
    amount: number;
    code?: string;
  };
}

export function SuccessDialog({ 
  isOpen, 
  onClose, 
  title, 
  message, 
  code, 
  whatsappMessage, 
  pixInfo,
  eventName,
  eventDate,
  customerName,
  customerEmail,
  customerPhone,
  paymentId,
  totalPaid,
  instructions,
  creationDate,
  validityDate,
  isVoucherSuccess,
  firstPurchaseVoucher
}: SuccessDialogProps) {
  const { config: wppConfig } = useWhatsApp();
  const [sendingEmail, setSendingEmail] = React.useState(false);
  const [emailNotice, setEmailNotice] = React.useState('');

  const handleWhatsAppRedirect = () => {
    const phone = (wppConfig?.centralNumber || "5511963517102").replace(/\D/g, '');
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(whatsappMessage)}`;
    window.open(url, '_blank');
    onClose();
  };

  const handleResendEmail = async () => {
    if (!customerEmail && !code) {
      alert("Identificador do e-mail ou voucher não encontrado.");
      return;
    }
    setSendingEmail(true);
    setEmailNotice('');
    try {
      const res = await fetch('/api/resend-ticket-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerEmail,
          voucherCode: code,
          paymentId
        })
      });
      const data = await res.json();
      if (data.success) {
        setEmailNotice(`✅ E-mail enviado com sucesso para ${customerEmail || 'seu e-mail'}!`);
      } else {
        setEmailNotice(`⚠️ ${data.error || 'Erro ao enviar e-mail. Tente novamente.'}`);
      }
    } catch (e: any) {
      setEmailNotice(`❌ Erro ao conectar com o servidor de e-mail.`);
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120000] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            className="w-full max-w-[450px] max-h-[85vh] overflow-y-auto bg-black border-[2px] border-[#d10a0a] p-6 sm:p-8 text-center relative flex flex-col items-center shadow-[0_0_50px_rgba(209, 10, 10,0.3)] hidden-scrollbar my-4 global-responsive-modal"
          >
            {/* TOP ICON */}
            <div className="w-16 h-16 bg-[#d10a0a]/10 rounded-full border border-[#d10a0a]/30 shadow-[0_0_15px_rgba(209, 10, 10,0.3)] flex items-center justify-center mb-6 text-[#d10a0a]">
              <Ticket size={32} weight="fill" />
            </div>

            {/* TITLE */}
            <h2 className="font-oswald text-3xl sm:text-4xl uppercase text-[#d10a0a] tracking-wider mb-2 font-black leading-none" style={{ WebkitTextStroke: '1px #d10a0a', WebkitTextFillColor: '#d10a0a' }}>
              {title || 'VOUCHER EMITIDO!'}
            </h2>
            
            {/* SUBTITLE */}
            <p className="font-oswald text-[10px] sm:text-xs text-white uppercase tracking-[0.2em] mb-6 whitespace-nowrap">
              MEDIANTE CONFIRMAÇÃO DO CLUBE
            </p>

            {/* DASHED LINE */}
            <div className="w-full border-t border-dashed border-[#d10a0a]/50 mb-6"></div>

            {/* PIX INFO IF ANY */}
            {pixInfo && (
              <div className="mb-6 flex flex-col items-center w-full">
                <img src={`data:image/png;base64,${pixInfo.qr_code_base64}`} alt="QR Code" className="w-[180px] h-[180px] bg-white p-2 mb-4 rounded-sm" />
                <p className="font-oswald text-[#d10a0a] text-xs uppercase tracking-widest font-bold mb-2">ESCANEIE O QR CODE PARA PAGAR</p>
                <div className="w-full bg-[#111] border border-white/10 p-3 flex justify-between items-center text-xs font-mono text-gray-300 break-all mb-2 rounded-sm text-center">
                  {pixInfo.qr_code}
                </div>
                <button onClick={() => navigator.clipboard.writeText(pixInfo.qr_code)} className="text-[#d10a0a] hover:text-white text-[10px] uppercase tracking-widest transition-colors font-oswald mb-4 border border-[#d10a0a]/30 px-3 py-1 rounded">
                  COPIAR CÓDIGO PIX
                </button>
              </div>
            )}

            {/* MESSAGE (only if not a complex voucher) */}
            {!eventName && message && !pixInfo && (
              <p className="font-oswald text-gray-300 text-xs sm:text-sm mb-6 leading-relaxed uppercase tracking-wide">
                {message}
              </p>
            )}

            {/* CODE BOX */}
            {code && !pixInfo && (
              <div className="w-full mb-6 relative flex flex-col items-center gap-4">
                 <div className="flex flex-col items-center">
                   <p className="font-oswald text-[10px] sm:text-xs text-gray-500 uppercase tracking-[0.2em] mb-1">
                     CÓDIGO DO VOUCHER
                   </p>
                   <h3 className="font-oswald text-3xl sm:text-4xl text-white font-bold tracking-widest">
                     {code}
                   </h3>
                 </div>
                 
                 {(creationDate || validityDate) && (
                   <div className="w-full max-w-[310px] bg-[#111] border border-white/10 py-3 px-4 flex justify-around text-xs font-oswald tracking-widest rounded gap-4 my-2">
                     {creationDate && (
                       <div className="flex flex-col items-center">
                         <span className="text-gray-500 text-[9px] uppercase tracking-wider mb-0.5">DATA EMISSÃO</span>
                         <span className="text-white font-bold text-sm">{creationDate}</span>
                       </div>
                     )}
                     {validityDate && (
                       <div className="flex flex-col items-center border-l border-white/10 pl-4">
                         <span className="text-gray-500 text-[9px] uppercase tracking-wider mb-0.5">VÁLIDO ATÉ</span>
                         <span className="text-[#25D366] font-bold text-sm">{validityDate}</span>
                       </div>
                     )}
                   </div>
                 )}
              </div>
            )}

            {/* DETAILS METADATA */}
            {eventName && (
              <div className="w-full bg-[#111] border border-white/5 py-4 px-4 flex flex-col items-center justify-center gap-1 text-white font-oswald text-[11px] sm:text-xs tracking-widest mb-2">
                <div className="flex flex-col items-center gap-1 uppercase w-full">
                  <span className="text-gray-500 text-[10px]">PASSAPORTE / PRODUTO</span> 
                  <span className="font-bold text-[#d10a0a] text-sm text-center">{eventName}</span>
                </div>
                {eventDate && (
                  <div className="flex items-center gap-2 uppercase mt-2 pt-2 border-t border-white/5 w-full justify-center">
                    <span className="text-gray-500">DATA:</span> <span className="font-bold">{eventDate}</span>
                  </div>
                )}
              </div>
            )}

            {(totalPaid || customerName) && (
              <div className="w-full bg-[#111] border border-white/5 py-4 px-4 flex flex-col sm:flex-row items-center justify-center gap-4 text-white font-oswald text-[11px] sm:text-xs tracking-widest mb-6">
                {customerName && (
                  <div className="flex flex-col items-center gap-1 uppercase flex-1">
                    <span className="text-gray-500 text-[10px]">TITULAR</span> 
                    <span className="font-bold truncate max-w-[150px]">{customerName}</span>
                  </div>
                )}
                {totalPaid && (
                  <>
                    <span className="hidden sm:inline border-l border-white/10 h-6"></span>
                    <div className="flex flex-col items-center gap-1 uppercase flex-1">
                      <span className="text-gray-500 text-[10px]">VALOR PAGO</span> 
                      <span className="font-bold text-[#39b54a]">R$ {totalPaid}</span>
                    </div>
                  </>
                )}
                {!totalPaid && (
                  <>
                    <span className="hidden sm:inline border-l border-white/10 h-6"></span>
                    <div className="flex flex-col items-center gap-1 uppercase flex-1">
                      <span className="text-gray-500 text-[10px]">STATUS</span> 
                      <span className="font-bold text-[#39b54a]">APROVADO</span>
                    </div>
                  </>
                )}
              </div>
            )}

            {instructions && (
              <p className="font-barlow text-xs text-gray-400 leading-relaxed italic mb-6">
                {instructions}
              </p>
            )}

            {firstPurchaseVoucher && Number(firstPurchaseVoucher.amount) > 0 && (
              <div className="w-full bg-[#181404] border-2 border-amber-400/80 rounded-xl p-4 mb-6 text-center shadow-[0_0_30px_rgba(245,158,11,0.25)] relative overflow-hidden">
                <div className="flex items-center justify-center gap-2 text-amber-400 font-oswald font-black text-xs sm:text-sm uppercase tracking-wider mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                  <span>🎁 BÔNUS DE 1º CADASTRO GARANTIDO!</span>
                </div>
                <div className="font-oswald text-2xl sm:text-3xl font-black text-[#25D366] tracking-wider my-1">
                  R$ {Number(firstPurchaseVoucher.amount).toFixed(2).replace('.', ',')} DE CONSUMAÇÃO
                </div>
                <p className="font-barlow text-xs text-gray-200 mt-1 leading-snug">
                  Você tem <strong>R$ 30,00 de consumação</strong> garantidos no bar do clube para aproveitar no evento!
                </p>
                {firstPurchaseVoucher.code && (
                  <div className="mt-3 pt-2.5 border-t border-amber-400/20 flex flex-col items-center">
                    <span className="font-oswald text-[10px] text-amber-300 uppercase tracking-widest">CÓDIGO DO VOUCHER DE CONSUMO</span>
                    <span className="font-mono font-bold text-sm text-white bg-black/80 px-3 py-1 rounded border border-amber-400/50 mt-1 tracking-wider">
                      {firstPurchaseVoucher.code}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* DASHED LINE */}
            <div className="w-full border-t border-dashed border-[#d10a0a]/50 mb-6"></div>

            {/* ATTENTION */}
            <p className="font-oswald text-[#39b54a] text-lg sm:text-xl uppercase tracking-wider font-bold leading-tight mb-6" style={{ WebkitTextStroke: '0.5px #39b54a' }}>
              ENVIE PARA O NOSSO WHATSAPP <br /> PARA VALIDAÇÃO.
            </p>

            {/* WHATSAPP BUTTON */}
            <button
              onClick={handleWhatsAppRedirect}
              className={`w-full transition-all duration-300 font-oswald font-extrabold uppercase tracking-widest text-xs py-4 flex items-center justify-center gap-3 rounded-lg cursor-pointer mb-2
                ${isVoucherSuccess 
                  ? 'bg-[#25D366] border border-[#25D366] text-black hover:bg-white hover:text-black shadow-[0_0_20px_rgba(37,211,102,0.4)] font-black text-sm' 
                  : 'bg-black border border-[#39b54a] text-[#39b54a] hover:bg-[#39b54a] hover:text-black shadow-[0_0_15px_rgba(57,181,74,0.15)] hover:shadow-[0_0_20px_rgba(57,181,74,0.4)] animate-pulse hover:animate-none'
                }`}
            >
              <WhatsappLogo size={20} weight={isVoucherSuccess ? "fill" : "regular"} />
              {isVoucherSuccess ? 'VALIDAR AGORA' : 'ENVIAR PARA O WHATSAPP'}
            </button>

            {/* ACTION BUTTONS: RESEND EMAIL + CLIENT PROFILE */}
            <div className="w-full flex flex-col gap-2.5">
              <button
                onClick={handleResendEmail}
                disabled={sendingEmail}
                className="w-full bg-white/5 border border-white/20 hover:border-[#d10a0a] hover:text-[#d10a0a] text-gray-200 font-oswald text-xs font-bold uppercase tracking-widest py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                <EnvelopeSimple size={18} className="text-[#d10a0a]" />
                {sendingEmail ? 'ENVIANDO E-MAIL...' : 'ENVIAR COMPRA PARA MEU E-MAIL'}
              </button>

              <button
                onClick={() => {
                  onClose();
                  window.location.href = '/painel-cliente';
                }}
                className="w-full bg-white/5 border border-white/20 hover:border-white text-gray-200 hover:text-white font-oswald text-xs font-bold uppercase tracking-widest py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <UserCircle size={18} className="text-gray-400" />
                VER MINHAS COMPRAS NO PERFIL
              </button>

              {emailNotice && (
                <p className="font-barlow text-xs text-center font-semibold mt-1 px-2 text-[#25D366]">
                  {emailNotice}
                </p>
              )}
            </div>

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

