import React from 'react';

interface ValidatedInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  onClearError?: () => void;
}

export const ValidatedInput: React.FC<ValidatedInputProps> = ({ 
  label, 
  error, 
  onClearError, 
  className = "", 
  ...props 
}) => {
  return (
    <div className="w-full">
      {label && <label className="block text-xs font-oswald text-gray-400 uppercase tracking-widest mb-1">{label}</label>}
      <input
        className={`w-full bg-[#111] border ${error ? 'border-red-500 bg-red-500/5' : 'border-white/10 focus:border-[#d10a0a]'} px-3 py-2 text-white font-barlow outline-none rounded transition-colors ${className}`}
        {...props}
        onChange={(e) => {
          if (error && onClearError) onClearError();
          if (props.onChange) props.onChange(e);
        }}
        placeholder={error || props.placeholder}
      />
    </div>
  );
};
