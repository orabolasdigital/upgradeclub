import React from 'react';
import { CaretRight } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';

interface CardProps {
  title?: string | React.ReactNode;
  description?: string | React.ReactNode;
  icon?: React.ReactNode;
  imageUrl?: string;
  imageAlt?: string;
  borderColor?: string;
  className?: string;
  href?: string;
  children?: React.ReactNode;
  variant?: 'default' | 'info' | 'product';
}

export function Card({ 
  title, 
  description, 
  icon, 
  imageUrl, 
  imageAlt, 
  borderColor, 
  className = '', 
  href,
  children,
  variant = 'default'
}: CardProps) {
  const CardWrapper = href ? (props: any) => <Link to={href} {...props} /> : (props: any) => <div {...props} />;
  
  const baseClasses = "group neon-box transition-all duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] flex flex-col hover:-translate-y-0.5";
  
  const variantClasses = {
    default: "p-6 md:p-8 cursor-pointer",
    info: "p-4 md:p-6",
    product: "p-0 overflow-hidden cursor-pointer",
  };
  
  return (
    <CardWrapper className={`${baseClasses} ${variantClasses[variant]} ${className}`}>
      
      {imageUrl && (
        <div className={`w-full overflow-hidden bg-[#02040a] relative ${variant === 'product' ? 'aspect-square' : 'aspect-video mb-6 rounded-[10px]'}`}>
           <div className="absolute inset-0 bg-black/45 group-hover:bg-transparent transition-all z-10"></div>
           <img src={imageUrl} alt={imageAlt || (typeof title === 'string' ? title : '')} className="w-full h-full object-cover filter grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500" />
        </div>
      )}

      <div className={variant === 'product' ? 'p-6 flex flex-col flex-1' : 'flex flex-col flex-1'}>
        {icon && (
          <div className="mb-4 text-[#c40909] group-hover:scale-110 group-hover:-translate-y-1 transition-transform">
            {icon}
          </div>
        )}

        {title && (
          <h3 className="font-alfa text-xl md:text-2xl text-white uppercase tracking-wide mb-2 group-hover:text-[#c40909] transition-colors">
            {title}
          </h3>
        )}
        
        {description && (
          <div className="font-barlow text-[#c8d2ec] text-sm md:text-base leading-relaxed mb-4">
            {description}
          </div>
        )}

        {children}

        {href && !children && variant !== 'info' && (
          <div className="mt-auto pt-4 flex items-center text-[#9eb0dc] text-xs font-oswald font-bold uppercase tracking-widest group-hover:text-[#c40909] transition-colors">
            <span>Acessar</span>
            <CaretRight weight="bold" className="ml-1" />
          </div>
        )}
      </div>
    </CardWrapper>
  );
}
