import React from 'react';
import { AdminToysConfig } from './AdminToysConfig';

export function AdminProdutosConfig({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex flex-col h-full w-full">
      <AdminToysConfig isStore={true} onBack={onBack} hideHeader={false} />
    </div>
  );
}
