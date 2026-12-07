import React from 'react';

type BaseInputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
  fullWidth?: boolean;
  inputClassName?: string;
};

export function Input({ label, error, fullWidth = true, className = '', inputClassName = '', ...props }: BaseInputProps) {
  const containerClass = fullWidth ? 'w-full' : '';
  
  return (
    <div className={`flex flex-col gap-1.5 ${containerClass} ${className}`}>
      {label && <label className="font-oswald tracking-wider text-[#c8d2ec] text-xs uppercase font-bold">{label}</label>}
      <input 
        className={`bg-[#02040a] border ${error ? 'border-[#d10a0a]' : 'border-[#3b4cff]/35 focus:border-[#d10a0a]'} px-3.5 py-3 min-h-[46px] rounded-[10px] text-white font-barlow text-base md:text-sm placeholder:text-[#7c8eb8] outline-none transition-all ${inputClassName}`}
        {...props}
      />
      {error && <span className="font-barlow text-xs text-red-400 mt-0.5">{error}</span>}
    </div>
  );
}

type BaseTextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  error?: string;
  fullWidth?: boolean;
  inputClassName?: string;
};

export function Textarea({ label, error, fullWidth = true, className = '', inputClassName = '', ...props }: BaseTextareaProps) {
  const containerClass = fullWidth ? 'w-full' : '';
  
  return (
    <div className={`flex flex-col gap-1.5 ${containerClass} ${className}`}>
      {label && <label className="font-oswald tracking-wider text-[#c8d2ec] text-xs uppercase font-bold">{label}</label>}
      <textarea 
        className={`bg-[#02040a] border ${error ? 'border-[#d10a0a]' : 'border-[#3b4cff]/35 focus:border-[#d10a0a]'} px-3.5 py-3 rounded-[10px] text-white font-barlow text-base md:text-sm placeholder:text-[#7c8eb8] outline-none transition-all min-h-[120px] ${inputClassName}`}
        {...props}
      />
      {error && <span className="font-barlow text-xs text-red-400 mt-0.5">{error}</span>}
    </div>
  );
}

type BaseSelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  error?: string;
  fullWidth?: boolean;
  options: {value: string; label: string}[];
  inputClassName?: string;
};

export function Select({ label, error, fullWidth = true, options, className = '', inputClassName = '', ...props }: BaseSelectProps) {
  const containerClass = fullWidth ? 'w-full' : '';
  
  return (
    <div className={`flex flex-col gap-1.5 ${containerClass} ${className}`}>
      {label && <label className="font-oswald tracking-wider text-[#c8d2ec] text-xs uppercase font-bold">{label}</label>}
      <select 
        className={`bg-[#02040a] border ${error ? 'border-[#d10a0a]' : 'border-[#3b4cff]/35 focus:border-[#d10a0a]'} px-3.5 py-3 min-h-[46px] rounded-[10px] text-white font-barlow text-base md:text-sm outline-none transition-all appearance-none cursor-pointer ${inputClassName}`}
        {...props}
      >
        <option key="default-empty" value="" disabled hidden>Selecione...</option>
        {options.map((opt, idx) => (
          <option key={`${opt.value}-${idx}`} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {error && <span className="font-barlow text-xs text-red-400 mt-0.5">{error}</span>}
    </div>
  );
}
