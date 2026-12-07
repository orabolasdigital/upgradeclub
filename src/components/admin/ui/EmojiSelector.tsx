import React, { useState, useRef, useEffect } from 'react';
import EmojiPicker, { Theme, Categories } from 'emoji-picker-react';

interface EmojiSelectorProps {
  value: string;
  onChange: (emoji: string) => void;
  label?: string;
}

const QUICK_EMOJIS = [
  '🔥', '💪', '👊', '🍑', '🖤', 
  '🍺', '😈', '💦', '🐽', '💩', 
  '⛓️', '🔴', '🪖', '🦶', '👟', 
  '🔞', '⚡', '👑', '🎉', '🎯'
];

export function EmojiSelector({ value, onChange, label = 'Emoji da Festa' }: EmojiSelectorProps) {
  const [showPicker, setShowPicker] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowPicker(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-[11px] font-bold uppercase tracking-widest text-[#d10a0a] mb-2">
        {label}
      </label>

      {/* Caixa de exibição + campo para digitar ou colar */}
      <div className="flex gap-2 items-center">
        <button
          type="button"
          onClick={() => setShowPicker(!showPicker)}
          className="w-14 h-[44px] bg-black border border-white/20 hover:border-[#d10a0a] text-2xl flex items-center justify-center transition-colors shadow-inner"
          title="Clique para abrir todos os emojis"
        >
          {value || '🔥'}
        </button>

        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Cole ou escolha um emoji"
          className="flex-1 bg-black border border-white/20 p-2 text-white h-[44px] text-lg font-mono outline-none focus:border-[#d10a0a]"
        />

        <button
          type="button"
          onClick={() => setShowPicker(!showPicker)}
          className="px-3 h-[44px] bg-white/10 hover:bg-[#d10a0a] hover:text-white text-white text-xs font-oswald uppercase tracking-wider transition-colors"
        >
          {showPicker ? 'Fechar' : 'Ver Todos'}
        </button>
      </div>

      {/* Emojis rápidos do clube */}
      <div className="flex flex-wrap gap-1.5 mt-2 bg-black/40 p-1.5 border border-white/5">
        <span className="text-[9px] font-oswald uppercase tracking-widest text-gray-500 self-center mr-1">Rápidos:</span>
        {QUICK_EMOJIS.map((em) => (
          <button
            key={em}
            type="button"
            onClick={() => onChange(em)}
            className={`w-7 h-7 flex items-center justify-center text-base rounded hover:bg-white/20 transition-transform hover:scale-125 ${
              value === em ? 'bg-[#d10a0a]/30 border border-[#d10a0a]' : 'bg-white/5'
            }`}
            title={`Selecionar ${em}`}
          >
            {em}
          </button>
        ))}
      </div>
      
      {/* Popover completo de emojis com busca e todas as categorias */}
      {showPicker && (
        <div className="absolute z-[9999] top-full left-0 mt-2 shadow-[0_10px_40px_rgba(0,0,0,0.8)] border border-white/20 bg-black rounded-lg overflow-hidden">
          <EmojiPicker 
            theme={Theme.DARK} 
            onEmojiClick={(e) => {
              onChange(e.emoji);
              setShowPicker(false);
            }} 
            lazyLoadEmojis={false}
            width={340}
            height={420}
            searchPlaceHolder="Buscar emoji..."
          />
        </div>
      )}
    </div>
  );
}
