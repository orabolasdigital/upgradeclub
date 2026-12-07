import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate, useLocation } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { resolveAgeGateLogo } from '../data/assets';

export function AgeGate() {
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState<any>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const isAdminOrPDV = (() => {
    const isPainelSubdomain = typeof window !== 'undefined' && (
      window.location.hostname === 'painel.upgradeclub.com.br' || 
      window.location.search.includes('subdomain=painel') ||
      (typeof localStorage !== 'undefined' && localStorage.getItem('simulate_subdomain') === 'painel')
    );
    return location.pathname.startsWith('/painel') || location.pathname.startsWith('/pdv') || isPainelSubdomain;
  })();

  useEffect(() => {
    async function loadConfig() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'home_config'));
        if (snap.exists()) {
          setConfig(snap.data());
        }
      } catch (err) {
        console.error('Error loading age gate config:', err);
      }
    }
    loadConfig();
  }, []);

  useEffect(() => {
    if (isAdminOrPDV) {
      setIsOpen(false);
      document.body.style.overflow = '';
      document.documentElement.classList.remove('age-gate-active');
      return;
    }

    const checkVerification = () => {
      const savedTime = localStorage.getItem('rg_maior_idade_timestamp');
      const intervalMinutes = config?.ageGateIntervalMinutes !== undefined ? config.ageGateIntervalMinutes : 5;
      const intervalMs = intervalMinutes * 60 * 1000;
      
      if (!savedTime) {
        setIsOpen(true);
        document.body.style.overflow = 'hidden';
        document.documentElement.classList.add('age-gate-active');
      } else {
        const diff = Date.now() - parseInt(savedTime, 10);
        if (diff >= intervalMs) {
          setIsOpen(true);
          document.body.style.overflow = 'hidden';
          document.documentElement.classList.add('age-gate-active');
          localStorage.removeItem('rg_maior_idade_timestamp');
        } else {
          setIsOpen(false);
          document.body.style.overflow = '';
          document.documentElement.classList.remove('age-gate-active');
        }
      }
    };

    // Only run verification once the config has either loaded or failed (and we use defaults)
    // Actually we can run it right away and it will use default if config isn't there yet,
    // but better to wait for config to avoid flashing or wrong interval
    checkVerification();

    // Executa verificação a cada 5 segundos para caso atinja o limite com a aba ativa
    const interval = setInterval(checkVerification, 5000);

    return () => {
      clearInterval(interval);
      document.body.style.overflow = '';
      document.documentElement.classList.remove('age-gate-active');
    };
  }, [isAdminOrPDV, config]);

  const handleConfirm = () => {
    localStorage.setItem('rg_maior_idade_timestamp', Date.now().toString());
    setIsOpen(false);
    document.body.style.overflow = '';
    document.documentElement.classList.remove('age-gate-active');
  };

  const handleRules = () => {
    navigate('/regras');
    handleConfirm();
  };
  
  const handlePrivacy = () => {
    navigate('/privacidade');
    handleConfirm();
  };

  if (isAdminOrPDV) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100000] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div 
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="w-full max-w-[500px] bg-[#0a0a0a]/90 border border-[#d10a0a]/30 shadow-[0_0_30px_rgba(209, 10, 10,0.15)] flex flex-col items-center text-center p-8 md:p-12"
          >
            {/* Logo */}
            <div className="mb-8">
               <img src={resolveAgeGateLogo(config?.ageGateLogo)} alt="RG Logo" className="w-[120px] md:w-[150px] object-contain mx-auto" />
            </div>

            {/* Title */}
            <div className="flex items-center justify-center gap-3 mb-6 w-full">
              <svg className="w-8 h-8 text-[#d10a0a]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <h1 className="font-alfa text-2xl md:text-3xl text-[#d10a0a] uppercase tracking-wider mb-0 text-shadow-sm" style={{ textShadow: '0 0 10px rgba(209, 10, 10,0.5)' }}>
                {config?.ageGateTitle || 'CONTEÚDO ADULTO'}
              </h1>
            </div>

            {/* Description */}
            <p className="font-barlow italic text-gray-300 text-sm md:text-base leading-relaxed mb-10 w-full max-w-[400px]">
              {config?.ageGateText || 'Este site é restrito a conteúdo adulto voltado exclusivamente ao público masculino (HSH). Para acessar, você deve confirmar legalmente que possui 18 anos ou mais.'}
            </p>

            {/* Button */}
            <button 
              onClick={handleConfirm}
              className="w-full bg-[#d10a0a] text-white font-oswald font-bold uppercase tracking-widest text-sm md:text-base py-4 px-6 hover:bg-[#b00808] hover:text-white transition-colors duration-300 shadow-[0_0_15px_rgba(209,10,10,0.4)]"
            >
              {config?.ageGateButtonText || 'Confirmo que sou maior de idade'}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
