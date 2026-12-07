import React from 'react';
import { FloppyDisk, ArrowLeft } from '@phosphor-icons/react';
import { Button } from '../../ui/Button';

interface AdminHeaderProps {
  title: string;
  onBack?: () => void;
  onSave?: () => void;
  saving?: boolean;
  children?: React.ReactNode;
}

export function AdminHeader({ title, onBack, onSave, saving, children }: AdminHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-white/10 mb-6 gap-4">
      <div className="flex items-center gap-4">
         {onBack && (
           <Button 
             variant="outline"
             onClick={onBack} 
             className="flex items-center gap-2 !px-4 !py-2 !bg-transparent border !border-[#d10a0a] !text-[#d10a0a] hover:!bg-[#d10a0a] hover:!text-white !font-oswald uppercase tracking-widest text-sm transition-colors rounded-none"
           >
             <ArrowLeft size={20} /> Voltar
           </Button>
         )}
         <h2 className="font-oswald text-3xl uppercase tracking-widest text-white m-0">
           {title}
         </h2>
      </div>
      <div className="flex gap-4 items-center">
        {children}
        {onSave && (
          <Button 
             onClick={onSave} 
             disabled={saving} 
             className="flex items-center gap-2 !bg-[#d10a0a] !text-white hover:!bg-[#b00808] !px-6 !py-3 !font-oswald uppercase tracking-widest text-sm transition-colors rounded-none no-neon"
          >
            {saving ? <i className="ph ph-spinner animate-spin text-xl"></i> : <FloppyDisk size={20} />}
            Salvar
          </Button>
        )}
      </div>
    </div>
  );
}
