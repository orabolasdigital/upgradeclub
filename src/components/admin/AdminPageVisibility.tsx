import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { AdminHeader } from './ui/AdminHeader';
import { Tabs } from '../ui/Tabs';
import { AdminPageAnalytics } from './dashboard/AdminPageAnalytics';

const DEFAULT_VISIBILITY = {
  Home: true,
  Sobre: true,
  Galeria: true,
  Agenda: true,
  Locacao: true,
  Guias: true,
  Regras: true,
  Cardapio: true,
  Loja: true,
  Massagem: false,
  Voucher: true,
  Membro: true,
  Politicas: true,
  Privacidade: true,
};

export function AdminPageVisibility({ onBack }: { onBack: () => void }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [visibility, setVisibility] = useState(DEFAULT_VISIBILITY);

  useEffect(() => {
    fetchVisibility();
  }, []);

  const fetchVisibility = async () => {
    try {
      const docRef = doc(db, 'system_settings', 'page_visibility');
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        setVisibility({ ...DEFAULT_VISIBILITY, ...snap.data() });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      await setDoc(doc(db, 'system_settings', 'page_visibility'), visibility);
      alert('Visibilidade das páginas salva com sucesso!');
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-[#d10a0a] animate-pulse">Carregando configurações...</div>;

  const pages = Object.keys(DEFAULT_VISIBILITY);

  return (
    <div className="bg-[#050505] min-h-screen">
      <AdminHeader title="Exibição" onBack={onBack} onSave={() => handleSave()} saving={saving} />

      <div className="p-6 md:p-10 space-y-12">
        <div>
          <AdminPageAnalytics />
        </div>
          
        <div>
          <h2 className="font-oswald text-2xl uppercase tracking-widest text-[#d10a0a] mb-6 border-b border-white/10 pb-4">Configurações de Visibilidade</h2>
          <form onSubmit={handleSave}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              {pages.map((pageKey) => (
                <div key={pageKey} className="bg-[#111] border border-white/5 p-4 flex items-center justify-between rounded hover:border-[#d10a0a]/30 transition-colors">
                  <span className="font-oswald text-white uppercase tracking-widest">{pageKey}</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={(visibility as any)[pageKey]}
                      onChange={(e) => setVisibility({...visibility, [pageKey]: e.target.checked})}
                    />
                    <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#d10a0a]"></div>
                  </label>
                </div>
              ))}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
