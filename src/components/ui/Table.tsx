import React from 'react';

export function Table({ children, className = '' }: { children: React.ReactNode, className?: string }) {
  return (
    <div className={`overflow-x-auto w-full border border-white/10 ${className}`}>
      <table className="w-full text-left text-sm text-gray-400 font-barlow border-collapse">
        {children}
      </table>
    </div>
  );
}

export function Thead({ children, className = '' }: { children: React.ReactNode, className?: string }) {
  return (
    <thead className={`text-xs uppercase text-gray-300 font-oswald tracking-widest bg-[#111] border-b border-white/10 ${className}`}>
      {children}
    </thead>
  );
}

export function Tbody({ children, className = '' }: { children: React.ReactNode, className?: string }) {
  return <tbody className={className}>{children}</tbody>;
}

export function Tr({ children, className = '', ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={`border-b border-white/5 bg-[#050505] hover:bg-white/5 transition-colors ${className}`} {...props}>
      {children}
    </tr>
  );
}

export function Th({ children, className = '', ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th className={`px-4 py-3 font-medium ${className}`} {...props}>
      {children}
    </th>
  );
}

export function Td({ children, className = '', ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={`px-4 py-3 align-middle ${className}`} {...props}>
      {children}
    </td>
  );
}
