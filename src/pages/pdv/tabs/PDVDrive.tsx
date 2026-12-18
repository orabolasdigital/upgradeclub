import React from 'react';
import { AdminMediaLibrary } from '../../../components/admin/AdminMediaLibrary';

/**
 * Módulo Drive unificado no PDV:
 * Utiliza a mesma central exclusiva de links (imagens, vídeos e mídias em uso no Upgrade Club)
 * com detecção e limpeza de links sem uso ou de outros projetos.
 */
export function PDVDrive() {
  return (
    <div className="w-full p-2 md:p-4">
      <AdminMediaLibrary />
    </div>
  );
}
