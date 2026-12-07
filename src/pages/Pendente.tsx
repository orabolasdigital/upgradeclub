/**
 * FLUXO DE PAGAMENTO ESTÁVEL — NÃO ALTERAR SEM AUTORIZAÇÃO
 */
import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SEO } from '../components/seo/SEO';
import { motion } from 'motion/react';

export function Pendente() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  // Mapear todas as variações possíveis de parâmetros de URL
  const paymentId = searchParams.get('payment_id') || searchParams.get('paymentId');
  const externalReference = searchParams.get('external_reference') || searchParams.get('externalReference') || searchParams.get('order_id') || searchParams.get('orderId') || searchParams.get('ref');

  const [qrCode, setQrCode] = useState(location.state?.qr_code || sessionStorage.getItem('mp_qr_code') || '');
  const [qrCodeBase64, setQrCodeBase64] = useState(location.state?.qr_code_base64 || sessionStorage.getItem('mp_qr_code_base64') || '');

  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected' | 'unknown'>('pending');
  const [attempts, setAttempts] = useState(0);
  const [copied, setCopied] = useState(false);

  // Logs obrigatórios no carregamento para auditar parâmetros recebidos na URL
  useEffect(() => {
    console.log("=== [PENDENTE DIAGNÓSTICO DE URL] ===");
    console.log("URL Completa:", window.location.href);
    console.log("Parâmetros mapeados:");
    console.log("- payment_id (URL):", searchParams.get('payment_id'));
    console.log("- paymentId (URL):", searchParams.get('paymentId'));
    console.log("- external_reference (URL):", searchParams.get('external_reference'));
    console.log("- externalReference (URL):", searchParams.get('externalReference'));
    console.log("- order_id (URL):", searchParams.get('order_id'));
    console.log("- orderId (URL):", searchParams.get('orderId'));
    console.log("- ref (URL):", searchParams.get('ref'));
    console.log("Valores Resolvidos finais:");
    console.log("- externalReference:", externalReference);
    console.log("- paymentId:", paymentId);
    console.log("=====================================");
  }, [searchParams, externalReference, paymentId]);

  // Buscar dados PIX se não tiverem vindo pela navegação
  useEffect(() => {
    if (paymentId) {
      fetch(`/api/mercadopago/payment/${paymentId}`)
        .then(r => r.json())
        .then(data => {
          if (data && data.point_of_interaction?.transaction_data) {
            const txData = data.point_of_interaction.transaction_data;
            if (txData.qr_code && !qrCode) setQrCode(txData.qr_code);
            if (txData.qr_code_base64 && !qrCodeBase64) setQrCodeBase64(txData.qr_code_base64);
          }
        })
        .catch(console.error);
    }
  }, [paymentId]);

  const handleCopy = () => {
    if (qrCode) {
      navigator.clipboard.writeText(qrCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Função para checar o status atualizado no Firestore (através do nosso backend seguro)
  const checkStatus = async (isManual = false) => {
    console.log("[PENDENTE] checkStatus iniciado. externalReference:", externalReference, "paymentId:", paymentId);
    if (!externalReference && !paymentId) {
      console.log("[PENDENTE] Sem ref ou paymentId, cancelando.");
      return;
    }
    if (isManual) setChecking(true);

    try {
      // 1. Prioridade: Chamar o endpoint seguro de fallback do nosso backend
      const cacheBuster = new Date().getTime();
      const url = `/api/mercadopago/status?external_reference=${externalReference || ''}&payment_id=${paymentId || ''}&_t=${cacheBuster}`;
      console.log("[PENDENTE] Fazendo fetch para:", url);
      const response = await fetch(url, { cache: 'no-store', headers: { 'Cache-Control': 'no-cache' } });
      console.log("[PENDENTE] Resposta fetch:", response.status, response.ok);
      if (response.ok) {
        const data = await response.json();
        console.log("[PENDENTE] Dados recebidos da API:", data);
        const currentStatus = data.status;
        const realRef = data.external_reference || externalReference;

        if (currentStatus === 'approved') {
          console.log("[PENDENTE] Redirecionando para /aprovado com realRef:", realRef);
          setStatus('approved');
          setChecking(false);
          navigate(`/aprovado?external_reference=${realRef}&status=approved&payment_id=${paymentId || data.paymentId || ''}`);
          return;
        } else if (currentStatus === 'rejected' || currentStatus === 'failed' || currentStatus === 'cancelled' || currentStatus === 'refunded') {
          console.log("[PENDENTE] Pagamento falhou/rejeitado.");
          setStatus('rejected');
          setChecking(false);
          navigate(`/falhou?external_reference=${realRef}`);
          return;
        }
      } else {
        console.warn("[PENDENTE] Retorno de status não-OK da API, tentando Firestore como fallback...");
      }

      // 2. Fallback: Checar Firestore localmente caso o backend tenha problemas ou timeouts de conexão
      if (externalReference) {
        // 2.1. Checar se é evento (orders)
        const orderRef = doc(db, 'orders', externalReference);
        const orderSnap = await getDoc(orderRef);
        
        if (orderSnap.exists()) {
          const orderData = orderSnap.data();
          if (orderData.status === 'approved') {
            setStatus('approved');
            setChecking(false);
            navigate(`/aprovado?external_reference=${externalReference}&status=approved&payment_id=${paymentId || ''}`);
            return;
          } else if (orderData.status === 'rejected' || orderData.status === 'failed' || orderData.status === 'cancelled' || orderData.status === 'refunded') {
            setStatus('rejected');
            setChecking(false);
            navigate(`/falhou?external_reference=${externalReference}`);
            return;
          }
        }

        // 2.2. Checar se é produto (orders_store)
        const storeRef = doc(db, 'orders_store', externalReference);
        const storeSnap = await getDoc(storeRef);

        if (storeSnap.exists()) {
          const sData = storeSnap.data();
          if (sData.status === 'approved') {
            setStatus('approved');
            setChecking(false);
            navigate(`/aprovado?external_reference=${externalReference}&status=approved&payment_id=${paymentId || ''}`);
            return;
          } else if (sData.status === 'rejected' || sData.status === 'failed' || sData.status === 'cancelled' || sData.status === 'refunded') {
            setStatus('rejected');
            setChecking(false);
            navigate(`/falhou?external_reference=${externalReference}`);
            return;
          }
        }
      }
    } catch (e) {
      console.error("Erro ao verificar status da transação:", e);
    } finally {
      if (isManual) {
        setTimeout(() => setChecking(false), 800);
      }
    }
  };

  // Polling automático no primeiro período de processamento (polling leve e estendido)
  useEffect(() => {
    if (!externalReference && !paymentId) return;

    checkStatus();

    const interval = setInterval(() => {
      setAttempts(prev => {
        if (prev >= 200) { // Estende limite para até 4 minutos (80 tentativas * 3 segundos)
          clearInterval(interval);
          return prev;
        }
        checkStatus();
        return prev + 1;
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [externalReference, paymentId]);

  return (
    <div className="min-h-screen bg-[#020202] text-white flex flex-col items-center justify-center p-4 relative font-barlow">
      <SEO title="Pagamento Pendente | Upgrade Club" noindex />
        <title>Processando Pagamento | Upgrade Club</title>
        <meta name="description" content="Seu pagamento está em análise e processamento. Por favor, aguarde alguns instantes." />

      {/* Fundo oficial de checkout */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-[#11081f] via-[#020202] to-[#000000] z-0" />
      <div className="absolute top-1/4 left-10 w-80 h-80 bg-[#3b4cff]/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-10 w-80 h-80 bg-[#d10a0a]/5 rounded-full blur-[100px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-[500px] bg-rg-card/95 border border-[#d10a0a]/30 p-8 rounded-sm z-10 shadow-[0_0_40px_rgba(209, 10, 10,0.2)] flex flex-col items-center text-center relative"
      >
        <div className="w-full h-2 bg-gradient-to-r from-[#594aa1] via-[#f22288] to-[#d10a0a] absolute top-0 left-0"></div>

        {/* Ícone */}
        <div className="my-6 mt-8 w-16 h-16 bg-[#d10a0a]/10 rounded-full border border-[#d10a0a]/30 flex items-center justify-center text-[#d10a0a]">
          <i className="ph-fill ph-clock text-3xl animate-pulse"></i>
        </div>

        <h1 className="font-oswald font-extrabold text-white text-3xl leading-tight mb-2 uppercase tracking-widest">
          Pagamento Pendente
        </h1>
        
        {(qrCodeBase64 || qrCode) ? (
          <div className="w-full mb-6 flex flex-col items-center mt-2">
            <p className="font-barlow text-gray-400 max-w-sm mx-auto mb-4 text-sm">
              Escaneie o QR Code abaixo com o app do seu banco para finalizar o pagamento via Pix.
            </p>
            {qrCodeBase64 && (
              <div className="bg-white p-3 rounded-xl mb-4 border border-white/10">
                <img src={`data:image/jpeg;base64,${qrCodeBase64}`} alt="QR Code Pix" className="w-48 h-48 object-contain" />
              </div>
            )}
            
            {qrCode && (
              <div className="w-full bg-black/40 border border-white/10 rounded overflow-hidden flex items-stretch mt-2">
                <div className="truncate text-xs font-mono text-gray-400 flex-1 text-left p-3 flex items-center bg-[#0a0a0f]" title={qrCode}>
                  {qrCode}
                </div>
                <button 
                  onClick={handleCopy}
                  className="bg-[#d10a0a]/10 hover:bg-[#d10a0a]/20 text-[#d10a0a] px-5 font-oswald text-xs font-bold uppercase tracking-wider transition duration-300 flex items-center border-l border-white/5"
                >
                  {copied ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className="font-barlow text-gray-400 max-w-sm mx-auto mb-8 text-sm mt-2">
            Seu pagamento está em processamento pelo Mercado Pago. Aguarde alguns instantes.
          </p>
        )}

        {/* Indicador de Status */}
        <div className="w-full bg-white/5 border border-white/5 rounded p-5 mb-8 text-left relative overflow-hidden flex flex-col items-center text-center mt-2">
          <div className="w-8 h-8 border-3 border-white/10 border-t-[#d10a0a] rounded-full animate-spin mb-3"></div>
          <span className="text-gray-300 font-oswald tracking-widest uppercase text-sm">{(qrCodeBase64 || qrCode) ? 'Aguardando Pagamento Pix...' : 'Aguardando Confirmação do Gateway...'}</span>
          <span className="text-gray-500 font-mono text-xs mt-1.5">Ref: {externalReference || 'Buscando...'}</span>
        </div>

        <div className="w-full flex flex-col gap-3">
          <button
            onClick={() => checkStatus(true)}
            disabled={checking}
            className="w-full bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold text-sm uppercase tracking-widest py-4 px-6 rounded transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer shadow-[0_4px_20px_rgba(209,10,10,0.25)] disabled:opacity-50"
          >
            {checking ? 'Atualizando Status...' : 'Verificar Status Agora'}
          </button>
          
          <Link
            to="/"
            className="w-full text-gray-500 hover:text-white font-oswald uppercase tracking-wider font-medium text-xs py-2 transition-all flex items-center justify-center gap-1 mt-2"
          >
            VOLTAR PARA O INÍCIO <i className="ph ph-arrow-right"></i>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
