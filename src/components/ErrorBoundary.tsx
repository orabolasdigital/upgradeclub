import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }


  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary caught error]:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center bg-black text-white p-6 text-center">
          <h2 className="font-oswald text-2xl text-[#d10a0a] uppercase tracking-wider mb-3">
            Ocorreu uma instabilidade momentânea
          </h2>
          <p className="font-barlow text-gray-400 text-sm max-w-md mb-6">
            Não se preocupe, seus dados estão seguros. Clique no botão abaixo para recarregar a tela.
          </p>
          {this.state.error && (
            <div className="mb-6 max-w-lg p-3 bg-red-950/40 border border-red-500/30 rounded text-left text-xs font-mono text-red-300 overflow-auto max-h-36">
              <div className="font-bold mb-1">Detalhes do erro:</div>
              <div>{this.state.error.message || String(this.state.error)}</div>
            </div>
          )}
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#d10a0a] text-white font-oswald uppercase font-bold tracking-wider hover:bg-[#b00808] transition-colors cursor-pointer rounded-none"
            >
             Recarregar Página
            </button>
            <a
              href="/"
              className="px-6 py-2.5 border border-white/20 text-white font-oswald uppercase tracking-wider hover:border-white transition-colors"
            >
             Voltar ao Início
            </a>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
