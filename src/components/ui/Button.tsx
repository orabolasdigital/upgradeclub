import React from 'react';
import { Link } from 'react-router-dom';

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  href?: string;
  children?: React.ReactNode;
};

export function Button({ 
  children, 
  variant = 'primary', 
  size = 'md',
  className = '', 
  icon,
  iconPosition = 'left',
  fullWidth,
  href,
  ...props 
}: ButtonProps) {
  
  const baseClasses = "inline-flex items-center justify-center tracking-wider uppercase transition-all duration-200 font-oswald font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-center select-none touch-manipulation active:scale-[0.98]";
  
  const variantClasses = {
    primary: "neon-btn-outline text-white",
    secondary: "neon-btn-outline text-[#c8d2ec]",
    success: "border border-rg-success bg-rg-black text-rg-success hover:bg-rg-success hover:text-white rounded-[10px] no-neon",
    danger: "border border-[#d10a0a] bg-rg-black text-[#d10a0a] hover:bg-[#d10a0a] hover:text-white rounded-[10px] no-neon",
    outline: "neon-btn-outline text-white",
    ghost: "border border-transparent bg-transparent text-[#d10a0a] hover:bg-[#02040a] hover:text-white rounded-[10px] no-neon",
  };

  const sizeClasses = {
    sm: "min-h-[40px] px-3.5 py-2 text-xs rounded-[10px]",
    md: "min-h-[46px] px-5 py-2.5 text-sm rounded-[10px]",
    lg: "min-h-[52px] px-6 py-3.5 text-base font-bold rounded-[12px]",
  };

  const widthClass = fullWidth ? "w-full" : "";

  const finalClasses = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${widthClass} ${className}`.trim();

  const content = (
    <>
      {icon && iconPosition === 'left' && <span className={children ? "mr-2" : ""}>{icon}</span>}
      {children}
      {icon && iconPosition === 'right' && <span className={children ? "ml-2" : ""}>{icon}</span>}
    </>
  );

  if (href) {
    if (href.startsWith('http') || href.startsWith('mailto') || href.startsWith('tel')) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className={finalClasses}>
          {content}
        </a>
      );
    }
    return (
      <Link to={href} className={finalClasses}>
        {content}
      </Link>
    );
  }

  return (
    <button className={finalClasses} {...props}>
      {content}
    </button>
  );
}
