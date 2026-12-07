/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Layout } from './components/layout/Layout';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './lib/firebase';

// Critical path pages (static import for fast initial paint & checkout)
import { Home } from './pages/Home';
import { Checkout } from './pages/Checkout';
import { Aprovado } from './pages/Aprovado';
import { Pendente } from './pages/Pendente';
import { Falhou } from './pages/Falhou';

// Non-critical secondary pages & heavy admin/pdv dashboards (dynamic import)
const Gallery = React.lazy(() => import('./pages/Gallery').then(m => ({ default: m.Gallery })));
const Agenda = React.lazy(() => import('./pages/Agenda').then(m => ({ default: m.Agenda })));
const Interativos = React.lazy(() => import('./pages/Interativos').then(m => ({ default: m.Interativos })));
const Voucher = React.lazy(() => import('./pages/Voucher').then(m => ({ default: m.Voucher })));
const Cardapio = React.lazy(() => import('./pages/Cardapio').then(m => ({ default: m.Cardapio || m.Menu })));
const Promocoes = React.lazy(() => import('./pages/Promocoes').then(m => ({ default: m.Promocoes })));
const Locacao = React.lazy(() => import('./pages/Locacao').then(m => ({ default: m.Locacao || m.LocationPage })));
const Rules = React.lazy(() => import('./pages/Rules').then(m => ({ default: m.Rules })));
const Privacy = React.lazy(() => import('./pages/Privacy').then(m => ({ default: m.Privacy })));
const Politicas = React.lazy(() => import('./pages/Politicas').then(m => ({ default: m.Politicas || m.Policies })));
const Sobre = React.lazy(() => import('./pages/Sobre').then(m => ({ default: m.Sobre })));
const Guias = React.lazy(() => import('./pages/Guias').then(m => ({ default: m.Guias })));
const GuideDetails = React.lazy(() => import('./pages/GuideDetails').then(m => ({ default: m.GuideDetails })));
const Loja = React.lazy(() => import('./pages/Loja').then(m => ({ default: m.Loja })));
const Massagem = React.lazy(() => import('./pages/Massagem'));
const Barbearia = React.lazy(() => import('./pages/Barbearia'));
const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const ClientDashboard = React.lazy(() => import('./pages/ClientDashboard').then(m => ({ default: m.ClientDashboard })));
const EventDetails = React.lazy(() => import('./pages/EventDetails').then(m => ({ default: m.EventDetails })));
const PDV = React.lazy(() => import('./pages/pdv/PDV').then(m => ({ default: m.PDV })));
const PDVEspelhoPage = React.lazy(() => import('./pages/pdv/PDVEspelhoPage').then(m => ({ default: m.PDVEspelhoPage })));

import { TrackingInjector } from './components/TrackingInjector';
import { AgeGate } from './components/AgeGate';
import { ErrorBoundary } from './components/ErrorBoundary';

function ProtectedRoute({ pageKey, children }: { pageKey: string; children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(true);

  useEffect(() => {
    async function checkVisibility() {
      try {
        const visSnap = await getDoc(doc(db, 'system_settings', 'page_visibility'));
        if (visSnap.exists()) {
          const data = visSnap.data();
          if (data[pageKey] === false) {
            setAllowed(false);
          }
        }
      } catch (e) {
        console.error("Erro ao verificar visibilidade:", e);
      } finally {
        setLoading(false);
      }
    }
    checkVisibility();
  }, [pageKey]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="text-[#d10a0a] animate-pulse font-oswald text-xl uppercase tracking-widest">Carregando...</div>
      </div>
    );
  }

  if (!allowed) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function SubdomainHandler() {
  const location = useLocation();

  useEffect(() => {
    const isPainelSubdomain = typeof window !== 'undefined' && (
      window.location.hostname === 'painel.rgbarclub.com' || 
      window.location.search.includes('subdomain=painel') ||
      (typeof localStorage !== 'undefined' && localStorage.getItem('simulate_subdomain') === 'painel')
    );

    const isMainDomain = typeof window !== 'undefined' && (
      window.location.hostname === 'rgbarclub.com' || 
      window.location.hostname === 'www.rgbarclub.com'
    );

    if (isMainDomain) {
      if (location.pathname === '/painel') {
        window.location.href = `https://painel.rgbarclub.com/${location.search}`;
      } else if (location.pathname.startsWith('/pdv')) {
        window.location.href = `https://painel.rgbarclub.com${location.pathname}${location.search}`;
      }
    }

    if (isPainelSubdomain) {
      const allowedPaths = ['/', '/pdv', '/pdv/espelho', '/painel'];
      if (!allowedPaths.includes(location.pathname)) {
        window.location.href = `https://rgbarclub.com${location.pathname}${location.search}`;
      }
    }
  }, [location]);

  return null;
}

const PageLoadingFallback = () => (
  <div className="min-h-[60vh] bg-[#050505] flex items-center justify-center">
    <div className="text-[#d10a0a] animate-pulse font-oswald text-lg uppercase tracking-widest flex items-center gap-2">
      <div className="w-4 h-4 border-2 border-[#d10a0a] border-t-transparent rounded-full animate-spin"></div>
      Carregando...
    </div>
  </div>
);

export default function App() {
  const isPainelSubdomain = typeof window !== 'undefined' && (
    window.location.hostname === 'painel.rgbarclub.com' || 
    window.location.search.includes('subdomain=painel') ||
    (typeof localStorage !== 'undefined' && localStorage.getItem('simulate_subdomain') === 'painel')
  );

  return (
    <HelmetProvider>
      <BrowserRouter>
        <TrackingInjector />
        <ScrollToTop />
        <SubdomainHandler />
        <AgeGate />
        <ErrorBoundary>
          <Layout>
            <React.Suspense fallback={<PageLoadingFallback />}>
            {isPainelSubdomain ? (
              <Routes>
                <Route path="/" element={<AdminDashboard />} />
                <Route path="/painel" element={<Navigate to="/" replace />} />
                <Route path="/pdv" element={<PDV />} />
                <Route path="/pdv/espelho" element={<PDVEspelhoPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            ) : (
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/inicio" element={<Navigate to="/" replace />} />
                
                <Route path="/galeria" element={
                  <ProtectedRoute pageKey="Galeria">
                    <Gallery />
                  </ProtectedRoute>
                } />
                
                <Route path="/agenda" element={
                  <ProtectedRoute pageKey="Agenda">
                    <Agenda />
                  </ProtectedRoute>
                } />

                <Route path="/interativos" element={<Interativos />} />
                
                {/* Portal de Membros Oficial */}
                <Route path="/membros" element={
                  <ProtectedRoute pageKey="Membro">
                    <ClientDashboard />
                  </ProtectedRoute>
                } />
                <Route path="/membros/:clientName" element={
                  <ProtectedRoute pageKey="Membro">
                    <ClientDashboard />
                  </ProtectedRoute>
                } />
                <Route path="/clientes" element={<Navigate to="/membros" replace />} />
                <Route path="/clientes/:clientName" element={
                  <ProtectedRoute pageKey="Membro">
                    <ClientDashboard />
                  </ProtectedRoute>
                } />
                <Route path="/painel-cliente" element={<Navigate to="/membros" replace />} />
                <Route path="/painel-cliente/:clientName" element={
                  <ProtectedRoute pageKey="Membro">
                    <ClientDashboard />
                  </ProtectedRoute>
                } />
                <Route path="/cliente" element={<Navigate to="/membros" replace />} />
                <Route path="/cliente/:clientName" element={
                  <ProtectedRoute pageKey="Membro">
                    <ClientDashboard />
                  </ProtectedRoute>
                } />
                
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/aprovado" element={<Aprovado />} />
                <Route path="/pendente" element={<Pendente />} />
                <Route path="/falhou" element={<Falhou />} />
                
                <Route path="/agenda/evento/:slug/:id" element={
                  <ProtectedRoute pageKey="Agenda">
                    <EventDetails />
                  </ProtectedRoute>
                } />
                <Route path="/agenda/evento/:slug" element={
                  <ProtectedRoute pageKey="Agenda">
                    <EventDetails />
                  </ProtectedRoute>
                } />
                <Route path="/evento/:slug" element={
                  <ProtectedRoute pageKey="Agenda">
                    <EventDetails />
                  </ProtectedRoute>
                } />
                <Route path="/evento/:id" element={
                  <ProtectedRoute pageKey="Agenda">
                    <EventDetails />
                  </ProtectedRoute>
                } />
                <Route path="/eventos/:slug" element={
                  <ProtectedRoute pageKey="Agenda">
                    <EventDetails />
                  </ProtectedRoute>
                } />
                <Route path="/eventos/:id" element={
                  <ProtectedRoute pageKey="Agenda">
                    <EventDetails />
                  </ProtectedRoute>
                } />
                
                <Route path="/locacao" element={
                  <ProtectedRoute pageKey="Locacao">
                    <Locacao />
                  </ProtectedRoute>
                } />
                <Route path="/massagem" element={
                  <ProtectedRoute pageKey="Massagem">
                    <Massagem />
                  </ProtectedRoute>
                } />
                <Route path="/barbearia" element={<Navigate to="/" replace />} />
                <Route path="/reservas" element={<Navigate to="/locacao" replace />} />
                
                <Route path="/guias" element={
                  <ProtectedRoute pageKey="Guias">
                    <Guias />
                  </ProtectedRoute>
                } />
                <Route path="/guias/:slug" element={
                  <ProtectedRoute pageKey="Guias">
                    <GuideDetails />
                  </ProtectedRoute>
                } />
                
                <Route path="/regras" element={
                  <ProtectedRoute pageKey="Regras">
                    <Rules />
                  </ProtectedRoute>
                } />
                
                <Route path="/cardapio" element={
                  <ProtectedRoute pageKey="Cardapio">
                    <Cardapio />
                  </ProtectedRoute>
                } />
                <Route path="/menu" element={<Navigate to="/cardapio" replace />} />
                
                <Route path="/combos" element={<Navigate to="/" replace />} />
                
                <Route path="/loja" element={
                  <ProtectedRoute pageKey="Loja">
                    <Loja />
                  </ProtectedRoute>
                } />
                
                <Route path="/voucher" element={
                  <ProtectedRoute pageKey="Voucher">
                    <Voucher />
                  </ProtectedRoute>
                } />
                <Route path="/novo" element={<Navigate to="/voucher" replace />} />
                
                <Route path="/toys" element={<Navigate to="/" replace />} />
                <Route path="/acessorios" element={<Navigate to="/" replace />} />
                
                <Route path="/promocoes" element={
                  <ProtectedRoute pageKey="Promocoes">
                    <Promocoes />
                  </ProtectedRoute>
                } />
                <Route path="/promocao" element={<Navigate to="/promocoes" replace />} />
                
                <Route path="/privacidade" element={
                  <ProtectedRoute pageKey="Privacidade">
                    <Privacy />
                  </ProtectedRoute>
                } />
                
                <Route path="/politicas" element={
                  <ProtectedRoute pageKey="Politicas">
                    <Politicas />
                  </ProtectedRoute>
                } />
                <Route path="/compras" element={<Navigate to="/politicas" replace />} />
                
                <Route path="/sobre" element={
                  <ProtectedRoute pageKey="Sobre">
                    <Sobre />
                  </ProtectedRoute>
                } />
                
                <Route path="/painel" element={<AdminDashboard />} />
                <Route path="/pdv" element={<PDV />} />
                <Route path="/pdv/espelho" element={<PDVEspelhoPage />} />
                
                {/* Catch-all */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            )}
          </React.Suspense>
        </Layout>
      </ErrorBoundary>
      </BrowserRouter>
    </HelmetProvider>
  );
}
