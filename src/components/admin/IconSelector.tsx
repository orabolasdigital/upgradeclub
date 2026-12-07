import React from 'react';

const COMMON_ICONS = [
  'fire', 'star', 'book', 'calendar', 'calendar-check', 'calendar-plus', 
  'beer-bottle', 'users', 'users-three', 'shield', 'shield-check', 
  'map-pin', 'map-trifold', 'shopping-cart', 'book-open', 'info', 
  'house', 'ticket', 'whatsapp-logo', 'instagram-logo', 'facebook-logo', 
  'twitter-logo', 'google-logo', 'envelope', 'phone', 'link', 'camera', 
  'video-camera', 'gear', 'sleep', 'battery-charging', 'battery', 
  'bed', 'lock-key', 'key', 'shower', 'speaker-high', 'music-note',
  'check-circle', 'warning-circle', 'arrow-right', 'arrow-left',
  'crown', 'diamond', 'wine', 'martini', 'hamburger', 'pizza',
  't-shirt', 'pants', 'scissors', 'knife', 'drop', 'lightning',
  'heart', 'thumb-up', 'globe', 'compass', 'coins', 'hand-fist'
];

interface IconSelectorProps {
  value: string;
  onChange: (icon: string) => void;
}

export function IconSelector({ value, onChange }: IconSelectorProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <div className="relative">
      <button 
        type="button" 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between bg-black border border-white/20 p-2 text-sm text-white hover:border-[#d10a0a]"
      >
        <span className="flex items-center gap-2">
           {value ? <i className={`ph ph-${value} text-lg`}></i> : <i className="ph ph-question text-lg text-gray-500"></i>}
           <span className="font-oswald uppercase">{value || 'Selecione'}</span>
        </span>
        <i className="ph ph-caret-down text-gray-400"></i>
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 left-0 right-0 bg-[#0A0A0A] border border-[#d10a0a]/50 p-2 max-h-60 overflow-y-auto grid grid-cols-6 sm:grid-cols-8 gap-2 shadow-xl">
          {COMMON_ICONS.map(i => (
             <button
               key={i}
               type="button"
               onClick={() => { onChange(i); setIsOpen(false); }}
               className={`p-2 flex items-center justify-center border transition-colors ${value === i ? 'border-[#d10a0a] bg-[#d10a0a]/20 text-[#d10a0a]' : 'border-white/10 hover:border-white/50 text-gray-400 hover:text-white'}`}
               title={i}
             >
               <i className={`ph ph-${i} text-2xl`}></i>
             </button>
          ))}
        </div>
      )}
    </div>
  );
}
