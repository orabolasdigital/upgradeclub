import React from 'react';
import { X, Check, Sparkle, Eye } from '@phosphor-icons/react';
import { RGPrintGraphic } from './RGPrintGraphic';

interface PrintZoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  estampa: { id: string; name: string; text?: string; imageUrl?: string };
  itemColor: 'Preto' | 'Laranja' | string;
  productName: string;
  onSelect?: () => void;
  isSelected?: boolean;
}

export function PrintZoomModal({
  isOpen,
  onClose,
  estampa,
  itemColor,
  productName,
  onSelect,
  isSelected
}: PrintZoomModalProps) {
  if (!isOpen || !estampa) return null;

  const printWord = estampa.text || estampa.name;
  const isOrangeProduct = itemColor === 'Laranja';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn">
      {/* Container Principal */}
      <div
        className="relative w-full max-w-2xl bg-[#0c0c0c] border border-white/15 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Cabeçalho do Modal */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-black/50">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-[#d10a0a] animate-pulse" />
            <div>
              <span className="text-[10px] font-oswald uppercase tracking-widest text-gray-400 block">
                Inspeção de Estampa em Alta Resolução
              </span>
              <h3 className="font-oswald text-lg uppercase tracking-wider text-white font-bold">
                {productName} • Peça {itemColor}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 text-gray-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer border border-white/10"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {/* Área de Visualização com Textura de Tecido */}
        <div
          className={`relative p-8 sm:p-14 flex items-center justify-center min-h-[320px] sm:min-h-[380px] transition-colors ${
            isOrangeProduct
              ? 'bg-gradient-to-br from-[#d10a0a] via-[#9f1239] to-[#1c1a8f]'
              : 'bg-gradient-to-br from-[#181818] via-[#101010] to-[#070707]'
          }`}
          style={{
            backgroundImage: isOrangeProduct
              ? `radial-gradient(rgba(0,0,0,0.18) 1px, transparent 0), radial-gradient(rgba(255,255,255,0.08) 1px, transparent 0)`
              : `radial-gradient(rgba(255,255,255,0.07) 1px, transparent 0), radial-gradient(rgba(0,0,0,0.4) 1px, transparent 0)`,
            backgroundSize: '16px 16px',
            backgroundPosition: '0 0, 8px 8px'
          }}
        >
          {/* Badge de Relevo / Silk */}
          <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md border border-white/15 px-3 py-1 rounded-full text-[11px] font-oswald uppercase tracking-wider text-gray-300 flex items-center gap-1.5">
            <Sparkle size={12} className="text-[#d10a0a]" weight="fill" />
            <span>Silk Screen Alta Definição</span>
          </div>

          <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md border border-white/15 px-3 py-1 rounded-full text-[11px] font-oswald uppercase tracking-wider text-gray-300">
            Estampa: <strong className="text-white ml-1">{printWord}</strong>
          </div>

          {/* Gráfico da Estampa Renderizado em Alta Resolução */}
          <div className="w-full max-w-lg transform hover:scale-[1.02] transition-transform duration-300">
            <RGPrintGraphic
              text={printWord}
              itemColor={itemColor}
              className="w-full drop-shadow-[0_4px_12px_rgba(0,0,0,0.7)]"
              showSecondary={true}
            />
          </div>

          {/* Indicador de Trama do Algodão */}
          <div className="absolute bottom-3 left-4 text-[10px] font-mono tracking-wider text-white/50 uppercase">
            100% ALGODÃO PENTEADO • TOQUE MACIO
          </div>
        </div>

        {/* Rodapé com Ações */}
        <div className="p-5 bg-black/70 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-gray-400 font-barlow text-center sm:text-left">
            <span>Contraste oficial da peça: </span>
            <strong className={isOrangeProduct ? 'text-black bg-white/80 px-2 py-0.5 rounded' : 'text-[#d10a0a]'}>
              {isOrangeProduct ? 'Estampa Preto Fosco' : 'Estampa Laranja RG Fluorescente'}
            </strong>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-gray-300 font-oswald text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Fechar
            </button>

            {onSelect && (
              <button
                type="button"
                onClick={() => {
                  onSelect();
                  onClose();
                }}
                className={`flex-1 sm:flex-none px-6 py-2.5 rounded-xl font-oswald text-xs uppercase tracking-wider font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-green-500/20 text-green-400 border border-green-500/40'
                    : 'bg-[#d10a0a] hover:bg-[#b00808] text-white shadow-[0_0_20px_rgba(209,10,10,0.4)]'
                }`}
              >
                {isSelected ? (
                  <>
                    <Check size={16} weight="bold" />
                    <span>Estampa Já Selecionada</span>
                  </>
                ) : (
                  <>
                    <Check size={16} weight="bold" />
                    <span>Aplicar Esta Estampa</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
