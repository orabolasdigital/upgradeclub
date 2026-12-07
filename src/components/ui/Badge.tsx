import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'outline' | 'custom';
  color?: string; // used for custom variant ONLY
  className?: string;
  size?: string;
  key?: any;
}

export function Badge({ children, variant = 'primary', color, className = '', ...props }: BadgeProps) {
  const baseClasses = "inline-flex items-center justify-center px-2 py-0.5 text-[10px] font-oswald uppercase tracking-widest rounded-sm";
  
  if (variant === 'custom' && color) {
    return (
      <span 
        className={`${baseClasses} ${className}`}
        style={{
          backgroundColor: `${color}15`,
          color: color,
          border: `1px solid ${color}40`,
        }}
        {...props}
      >
        {children}
      </span>
    );
  }

  const variantClasses = {
    primary: "bg-[#d10a0a]/20 text-[#ff4d4d] border border-[#d10a0a]/50 rounded-[6px]",
    secondary: "bg-[#02040a] text-[#c8d2ec] border border-[#3b4cff]/35 rounded-[6px]",
    success: "bg-green-500/10 text-green-400 border border-green-500/30 rounded-[6px]",
    danger: "bg-red-500/15 text-red-400 border border-red-500/40 rounded-[6px]",
    warning: "bg-yellow-500/10 text-yellow-400 border border-yellow-500/30 rounded-[6px]",
    info: "bg-[#1c1a8f]/25 text-[#7c93ff] border border-[#3b4cff]/45 rounded-[6px]",
    outline: "bg-transparent text-[#c8d2ec] border border-[#3b4cff]/45 rounded-[6px]",
    custom: "" // Handled above
  };

  return (
    <span className={`${baseClasses} ${variantClasses[variant]} ${className}`} {...props}>
      {children}
    </span>
  );
}
