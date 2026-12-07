import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Componente de proteção de conteúdo e segurança anticópia para páginas públicas.
 * Desativa-se automaticamente em rotas do painel (/painel, /admin), PDV (/pdv) e subdomínio do painel
 * para permitir o trabalho operacional interno (seleção, inspeção e impressão).
 */
export function ContentProtection() {
  const location = useLocation();

  useEffect(() => {
    const isPainelSubdomain = typeof window !== 'undefined' && (
      window.location.hostname === 'painel.upgradeclub.com.br' ||
      window.location.search.includes('subdomain=painel') ||
      (typeof localStorage !== 'undefined' && localStorage.getItem('simulate_subdomain') === 'painel')
    );

    const isExempt = (
      location.pathname.startsWith('/painel') ||
      location.pathname.startsWith('/admin') ||
      location.pathname.startsWith('/pdv') ||
      isPainelSubdomain
    );

    if (isExempt) {
      document.body.classList.remove('protected-content');
      return;
    }

    // Ativa classe no body para regras CSS (user-select, user-drag, @media print)
    document.body.classList.add('protected-content');

    const isInteractiveElement = (target: EventTarget | null): boolean => {
      if (!target || !(target instanceof HTMLElement)) return false;
      const tagName = target.tagName.toUpperCase();
      return (
        tagName === 'INPUT' ||
        tagName === 'TEXTAREA' ||
        tagName === 'SELECT' ||
        target.isContentEditable ||
        target.closest('input, textarea, select, [contenteditable="true"]') !== null
      );
    };

    // 1. Bloqueio de clique com botão direito (contextmenu)
    const handleContextMenu = (e: MouseEvent) => {
      if (!isInteractiveElement(e.target)) {
        e.preventDefault();
      }
    };

    // 2. Bloqueio de arrasto de imagens (ondragstart)
    const handleDragStart = (e: DragEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'IMG' || target.closest('img'))) {
        e.preventDefault();
      }
    };

    // 3. Bloqueio de atalhos de teclado (Ctrl+C, Cmd+C, Ctrl+X, Ctrl+S, Ctrl+U, Ctrl+P, F12, DevTools)
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key ? e.key.toLowerCase() : '';
      const keyCode = e.keyCode || e.which;
      const isCtrlOrCmd = e.ctrlKey || e.metaKey;

      // F12 (DevTools)
      if (key === 'f12' || keyCode === 123) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // Ctrl/Cmd + Shift + I / J / C (DevTools)
      if (isCtrlOrCmd && e.shiftKey && (key === 'i' || key === 'j' || key === 'c' || keyCode === 73 || keyCode === 74 || keyCode === 67)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // Ctrl/Cmd + U (Exibir código-fonte)
      if (isCtrlOrCmd && (key === 'u' || keyCode === 85)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // Ctrl/Cmd + S (Salvar página)
      if (isCtrlOrCmd && (key === 's' || keyCode === 83)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // Ctrl/Cmd + P (Imprimir)
      if (isCtrlOrCmd && (key === 'p' || keyCode === 80)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // PrintScreen (Limpa área de transferência)
      if (key === 'printscreen' || keyCode === 44) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText('');
        }
      }

      // Ctrl/Cmd + C ou Ctrl/Cmd + X fora de campos de texto
      if (isCtrlOrCmd && (key === 'c' || key === 'x' || keyCode === 67 || keyCode === 88)) {
        if (!isInteractiveElement(e.target)) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };

    // PrintScreen no keyup para navegadores que o capturam no release
    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key ? e.key.toLowerCase() : '';
      const keyCode = e.keyCode || e.which;
      if (key === 'printscreen' || keyCode === 44) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText('');
        }
      }
    };

    // 4. Bloqueio de eventos copy e cut fora de inputs
    const handleCopyCut = (e: ClipboardEvent) => {
      if (!isInteractiveElement(e.target)) {
        e.preventDefault();
        if (e.clipboardData) {
          e.clipboardData.clearData();
        }
      }
    };

    window.addEventListener('contextmenu', handleContextMenu, true);
    window.addEventListener('dragstart', handleDragStart, true);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    document.addEventListener('copy', handleCopyCut, true);
    document.addEventListener('cut', handleCopyCut, true);

    return () => {
      document.body.classList.remove('protected-content');
      window.removeEventListener('contextmenu', handleContextMenu, true);
      window.removeEventListener('dragstart', handleDragStart, true);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      document.removeEventListener('copy', handleCopyCut, true);
      document.removeEventListener('cut', handleCopyCut, true);
    };
  }, [location.pathname]);

  return null;
}
