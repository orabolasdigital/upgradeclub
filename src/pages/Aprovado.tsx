/**
 * FLUXO DE PAGAMENTO ESTÁVEL — NÃO ALTERAR SEM AUTORIZAÇÃO
 */
import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SEO } from '../components/seo/SEO';
import { motion } from 'motion/react';
import { SuccessDialog } from '../components/SuccessDialog';
import { useWhatsApp } from '../hooks/useWhatsApp';

export function Aprovado() {
  const [searchParams] = useSearchParams();
  const externalReference = searchParams.get('external_reference');
  const paymentId = searchParams.get('payment_id');
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<any>(null);
  const [orderType, setOrderType] = useState<'evento' | 'produto' | null>(null);
  const { config: wppConfig } = useWhatsApp();
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchOrder() {
      let resolvedRef = externalReference;

      if (!resolvedRef && !paymentId) {
        setLoading(false);
        return;
      }

      // 1. Tentar resolver o external_reference real com o backend status API
      try {
        const response = await fetch(`/api/mercadopago/status?external_reference=${externalReference || ''}&payment_id=${paymentId || ''}`);
        if (response.ok) {
          const data = await response.json();
          if (data.external_reference) {
            resolvedRef = data.external_reference;
            console.log("[APROVADO] ID Real do Pedido resolvido:", resolvedRef);
          }
        }
      } catch (err) {
        console.error("[APROVADO] Erro ao carregar ID resolvido via API:", err);
      }

      if (!resolvedRef) {
        setLoading(false);
        return;
      }

      const maxRetries = 10;
      const delay = 1500; // 1.5 seconds

      for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
          const orderDocRef = doc(db, 'orders', resolvedRef);
          const orderSnap = await getDoc(orderDocRef);

          if (orderSnap.exists()) {
            setOrder(orderSnap.data());
            setOrderType('evento');
            setLoading(false);
            return;
          }

          const storeDocRef = doc(db, 'orders_store', resolvedRef);
          const storeSnap = await getDoc(storeDocRef);

          if (storeSnap.exists()) {
            setOrder(storeSnap.data());
            setOrderType('produto');
            setLoading(false);
            return;
          }

          // 3. Tentar compras por ID direto ou por query de orderId / codigoIngresso
          const { collection: col, query: q, where: w, getDocs: gD } = await import('firebase/firestore');
          const compraDocRef = doc(db, 'compras', resolvedRef);
          const compraSnap = await getDoc(compraDocRef);

          if (compraSnap.exists()) {
            const cData = compraSnap.data();
            setOrder({
              items: { title: cData.ingresso?.eventoNome || cData.eventoId || 'Ingresso Antecipado', quantity: 1 },
              totalAmount: cData.ingresso?.valor || 0,
              voucherCode: cData.codigoIngresso,
              customerDetails: {
                firstName: (cData.clienteNome || '').split(' ')[0] || 'Cliente',
                lastName: (cData.clienteNome || '').split(' ').slice(1).join(' ') || '',
                email: cData.clienteEmail || cData.email || '',
                phone: cData.clienteWhatsapp || cData.whatsapp || ''
              },
              eventDate: cData.eventDate
            });
            setOrderType('evento');
            setLoading(false);
            return;
          }

          // Query em compras por orderId ou codigoIngresso ou paymentId
          const comprasQueries = [
            q(col(db, 'compras'), w('orderId', '==', resolvedRef)),
            q(col(db, 'compras'), w('codigoIngresso', '==', resolvedRef))
          ];
          if (paymentId) {
            comprasQueries.push(q(col(db, 'compras'), w('paymentId', '==', String(paymentId))));
          }
          for (const compQ of comprasQueries) {
            const compQuerySnap = await gD(compQ);
            if (!compQuerySnap.empty) {
              const cData = compQuerySnap.docs[0].data();
              setOrder({
                items: { title: cData.ingresso?.eventoNome || cData.eventoId || 'Ingresso Antecipado', quantity: 1 },
                totalAmount: cData.ingresso?.valor || 0,
                voucherCode: cData.codigoIngresso,
                customerDetails: {
                  firstName: (cData.clienteNome || '').split(' ')[0] || 'Cliente',
                  lastName: (cData.clienteNome || '').split(' ').slice(1).join(' ') || '',
                  email: cData.clienteEmail || cData.email || '',
                  phone: cData.clienteWhatsapp || cData.whatsapp || ''
                },
                eventDate: cData.eventDate
              });
              setOrderType('evento');
              setLoading(false);
              return;
            }
          }
        } catch (err) {
          console.error(`Erro ao buscar pedido no banco (tentativa ${attempt + 1}):`, err);
        }
        
        // Wait before next retry
        await new Promise(resolve => setTimeout(resolve, delay));
      }

      // If we reach here, we couldn't find the order
      setLoading(false);
    }

    fetchOrder();
  }, [externalReference, paymentId]);

  const voucherCodeStr = order?.voucherCode || paymentId || externalReference || 'Pendente';
  const itemsText = orderType === 'evento' 
    ? `${order?.items?.quantity || 1}x - ${order?.items?.title || 'Ingresso'}`
    : (order?.items || []).map((i: any) => `${i.quantity}x - ${i.name || i.title}`).join(', ');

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

  let whatsappMsg = '';
  if (orderType === 'evento') {
    const eventDateFormatted = formatEventDate(order?.eventDate);
    whatsappMsg = wppConfig?.msgIngresso || 'Oi Rick,\nFiz uma compra de ingresso antecipado pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Evento: {evento}\n- Data: {data}\n- Voucher: {codigo}';
    
    if (!whatsappMsg.includes('Orientações') && !whatsappMsg.includes('portaria')) {
      whatsappMsg += '\n\n*Orientações para o cliente:*\n- Apresente esta mensagem na entrada para validação na portaria.\n- O ingresso é pessoal, intransferível e é válido exclusivamente na data do evento.';
    }

    whatsappMsg = whatsappMsg.replace(/{nome}/gi, order?.customerDetails ? `${order.customerDetails.firstName} ${order.customerDetails.lastName}` : 'Cliente')
      .replace(/{whatsapp}/gi, order?.customerDetails?.phone || '')
      .replace(/{email}/gi, order?.customerDetails?.email || '')
      .replace(/{evento}/gi, itemsText)
      .replace(/{data}/gi, eventDateFormatted)
      .replace(/{codigo}/gi, String(voucherCodeStr));
  } else {
    whatsappMsg = wppConfig?.msgLoja || 'Oi Rick,\nFiz uma compra na loja pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Itens: {itens}\n- Envio: {envio}\n- Prazo: {prazo}\n- Código: {codigo}';
    whatsappMsg = whatsappMsg.replace(/{nome}/gi, order?.customerDetails ? `${order.customerDetails.firstName} ${order.customerDetails.lastName}` : 'Cliente')
      .replace(/{whatsapp}/gi, order?.customerDetails?.phone || '')
      .replace(/{email}/gi, order?.customerDetails?.email || '')
      .replace(/{itens}/gi, itemsText)
      .replace(/{envio}/gi, order?.shippingOption?.name || 'Retirada na Loja')
      .replace(/{prazo}/gi, order?.shippingOption?.estimatedDays ? `${order.shippingOption.estimatedDays} dias` : '')
      .replace(/{codigo}/gi, String(voucherCodeStr));
  }

  return (
    <div className="min-h-screen bg-[#020202] text-white flex flex-col items-center justify-center p-4 relative font-barlow">
      <SEO title="Pagamento Aprovado | Upgrade Club" noindex />

      {/* Fundo oficial de checkout */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-[#11081f] via-[#020202] to-[#000000] z-0" />
      <div className="absolute top-1/4 left-10 w-80 h-80 bg-[#3b4cff]/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-10 w-80 h-80 bg-[#d10a0a]/5 rounded-full blur-[100px] pointer-events-none" />

      
      {loading ? (
        <div className="flex flex-col items-center gap-4 z-10">
          <div className="w-12 h-12 border-4 border-[#d10a0a]/30 border-t-[#d10a0a] rounded-full animate-spin"></div>
          <p className="font-oswald text-gray-400 uppercase tracking-widest text-xs">Aguarde, processando...</p>
        </div>
      ) : order ? (
        <SuccessDialog
          isOpen={true}
          onClose={() => navigate('/')}
          title="Pagamento Aprovado!"
          message={`Seu pagamento foi confirmado! Agradecemos a preferência e já registramos sua compra no sistema.\n\nItens: ${itemsText}\nValor: R$ ${Number(order?.totalAmount || order?.total || 0).toFixed(2).replace('.', ',')}`}
          code={voucherCodeStr}
          whatsappMessage={whatsappMsg}
          eventName={itemsText}
          eventDate={orderType === 'evento' ? formatEventDate(order?.eventDate) : new Date().toLocaleDateString('pt-BR')}
          customerName={order?.customerDetails ? `${order.customerDetails.firstName} ${order.customerDetails.lastName}` : 'Cliente'}
          customerEmail={order?.customerDetails?.email || ''}
          customerPhone={order?.customerDetails?.phone || ''}
          paymentId={paymentId || externalReference || ''}
          totalPaid={Number(order?.totalAmount || order?.total || 0).toFixed(2).replace('.', ',')}
          instructions={orderType === 'evento' ? "Apresente este código na recepção com um documento." : "Aguarde as instruções de retirada/entrega do seu pedido."}
        />
      ) : (
        <div className="z-10 text-center">
          <p className="font-oswald text-xl text-gray-400 uppercase tracking-widest mb-4">Pedido não encontrado.</p>
          <Link to="/" className="text-[#d10a0a] hover:text-white border border-[#d10a0a] hover:bg-[#d10a0a] font-oswald text-sm px-6 py-3 uppercase tracking-widest font-bold transition-all inline-block">IR PARA O INÍCIO</Link>
        </div>
      )}
    </div>
  );
}
