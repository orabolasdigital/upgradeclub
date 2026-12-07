/**
 * FLUXO DE PAGAMENTO ESTÁVEL — NÃO ALTERAR SEM AUTORIZAÇÃO
 */
import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { SEO } from '../components/seo/SEO';
import { motion } from 'motion/react';

export function Falhou() {
  const [searchParams] = useSearchParams();
  const externalReference = searchParams.get('external_reference');

  // Mensagem do WhatsApp personalizada do suporte caso ocorra erro
  const wppNum = "5511963517102";
  const whatsappMessage = `Olá Suporte! Tentei realizar o pagamento do pedido Ref: ${externalReference || 'Sem Ref'} no site do Upgrade Club, mas o pagamento não foi aprovado pelo gateway. Gostaria de entender o ocorrido ou realizar o acerto via PIX de suporte.`;
  const wppUrl = `https://wa.me/${wppNum}?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <div className="min-h-screen bg-[#020202] text-white flex flex-col items-center justify-center p-4 relative font-barlow">
      <SEO title="Pagamento Falhou | Upgrade Club" noindex />

      {/* Fundo oficial de checkout */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-[#11081f] via-[#020202] to-[#000000] z-0" />
      <div className="absolute top-1/4 left-10 w-80 h-80 bg-[#3b4cff]/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-10 w-80 h-80 bg-[#d10a0a]/5 rounded-full blur-[100px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-[500px] bg-[#0a0a0a]/95 border border-[#d10a0a]/30 p-8 rounded-sm z-10 shadow-[0_0_40px_rgba(209, 10, 10,0.2)] flex flex-col items-center text-center relative"
      >
        <div className="w-full h-2 bg-gradient-to-r from-red-600 to-red-800 absolute top-0 left-0"></div>

        {/* Ícone */}
        <div className="my-6 mt-8 w-16 h-16 bg-red-500/10 rounded-full border border-red-500/30 flex items-center justify-center text-red-500">
          <i className="ph-fill ph-x-circle text-3xl animate-pulse"></i>
        </div>

        <h1 className="font-oswald font-extrabold text-white text-3xl leading-tight mb-2 uppercase tracking-widest">
          Pagamento Não Aprovado
        </h1>
        <p className="font-barlow text-gray-400 max-w-sm mx-auto mb-8 text-sm mt-2">
          Sua transação não pôde ser validada pela bandeira do cartão ou instituição financeira. Nenhuma cobrança foi efetivada.
        </p>

        {/* Informações Auxiliares */}
        <div className="w-full bg-white/5 border border-white/5 rounded-xl p-5 mb-8 text-left mt-2">
          <h4 className="font-barlow font-bold text-sm text-white mb-2 flex items-center gap-2">
            <i className="ph-fill ph-warning-circle text-red-500 text-lg"></i> Causas comuns de recusa:
          </h4>
          <ul className="list-disc list-inside text-xs text-gray-400 space-y-1.5 font-barlow">
            <li>Dados do cartão preenchidos incorretamente;</li>
            <li>Instituição financeira bloqueou por suspeita preventiva;</li>
            <li>Limite insuficiente para conclusão da compra;</li>
            <li>Tempo limite da sessão de pagamento expirou.</li>
          </ul>
          {externalReference && (
            <div className="mt-4 pt-3 border-t border-white/5 flex justify-between items-center text-xs font-mono text-gray-500">
              <span className="font-oswald tracking-widest">REF:</span>
              <span className="font-bold text-gray-400">{externalReference}</span>
            </div>
          )}
        </div>

        <div className="w-full flex-col sm:flex-row gap-3 grid grid-cols-1 sm:grid-cols-2">
          <a
            href={wppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-white/5 hover:bg-white/10 text-white font-oswald font-bold text-sm uppercase tracking-widest py-4 px-5 rounded transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer border border-white/10"
          >
            <i className="ph ph-whatsapp-logo text-lg"></i> Suporte
          </a>

          <Link
            to="/"
            className="w-full bg-[#d10a0a] hover:bg-[#b00808] text-white font-oswald font-bold text-sm uppercase tracking-widest py-4 px-5 rounded transition-all duration-300 flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(209,10,10,0.3)]"
          >
            TENTAR OUTRO <i className="ph ph-arrow-right"></i>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
