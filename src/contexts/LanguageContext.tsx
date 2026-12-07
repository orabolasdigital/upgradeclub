import React, { createContext, useContext, useState, useEffect } from 'react';

type Language = 'pt' | 'en' | 'es';

interface LanguageContextProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  translateDoc: <T extends Record<string, any>>(doc: T, fields: string[]) => T;
  translateList: <T extends Record<string, any>>(list: T[], fields: string[]) => T[];
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

const getBrowserLanguage = (): Language => {
  if (typeof navigator === 'undefined') return 'pt';
  const langs = navigator.languages || [navigator.language];
  for (const lang of langs) {
    const clean = lang.toLowerCase();
    if (clean.startsWith('es')) return 'es';
    if (clean.startsWith('en')) return 'en';
    if (clean.startsWith('pt')) return 'pt';
  }
  return 'pt';
};

const dictionary: Record<string, Record<'en' | 'es', string>> = {
  // Navigation / Header / Footer
  "Sobre": { "en": "About", "es": "Sobre Nosotros" },
  "Galeria": { "en": "Gallery", "es": "Galería" },
  "Agenda": { "en": "Schedule", "es": "Agenda" },
  "Locação": { "en": "Rental", "es": "Alquiler" },
  "Massagem": { "en": "Massage", "es": "Masaje" },
  "Barbearia": { "en": "Barbershop", "es": "Barbería" },
  "Guias": { "en": "Guides", "es": "Guías" },
  "Regras": { "en": "Rules", "es": "Reglas" },
  "Cardápio": { "en": "Menu", "es": "Menú" },
  "Loja": { "en": "Store", "es": "Tienda" },
  "Membros": { "en": "Members", "es": "Miembros" },
  "Painel": { "en": "Panel", "es": "Panel" },
  "Login do Cliente": { "en": "Client Login", "es": "Iniciar Sesión" },
  "Sair": { "en": "Logout", "es": "Salir" },

  // Buttons & Interactions
  "VOLTAR PARA AGENDA": { "en": "BACK TO SCHEDULE", "es": "VOLVER A LA AGENDA" },
  "Comprar Ingresso": { "en": "Buy Ticket", "es": "Comprar Entrada" },
  "Ingressos esgotados": { "en": "Sold Out", "es": "Entradas agotadas" },
  "Confirmar Compra": { "en": "Confirm Purchase", "es": "Confirmar Compra" },
  "Carregando...": { "en": "Loading...", "es": "Cargando..." },
  "Erro ao carregar": { "en": "Error loading", "es": "Error al cargar" },
  "Voltar": { "en": "Back", "es": "Volver" },
  "Fechar": { "en": "Close", "es": "Cerrar" },
  "Salvar": { "en": "Save", "es": "Guardar" },
  "Cancelar": { "en": "Cancel", "es": "Cancelar" },
  "Sucesso": { "en": "Success", "es": "Éxito" },
  "Confirmar": { "en": "Confirm", "es": "Confirmar" },
  "Valor": { "en": "Value", "es": "Valor" },
  "Pagar com Pix": { "en": "Pay with Pix", "es": "Pagar con Pix" },
  "Pagar com Cartão": { "en": "Pay with Card", "es": "Pagar con Tarjeta" },

  // Alerts & Messages
  "Voucher emitido": { "en": "Voucher issued", "es": "Cupón emitido" },
  "Voucher já utilizado": { "en": "Voucher already used", "es": "Cupón ya utilizado" },
  "Compra aprovada": { "en": "Purchase approved", "es": "Compra aprobada" },
  "Compra pendente": { "en": "Purchase pending", "es": "Compra pendiente" },
  "Ingresso não é reembolsável": { "en": "Ticket is non-refundable", "es": "La entrada no es reembolsable" },
  "Uso pessoal e intransferível": { "en": "Personal and non-transferable use", "es": "Uso personal e intransferible" },
  "As datas podem ser ajustadas conforme pontos facultativos e feriados.": { 
    "en": "Dates may be adjusted according to holidays and optional days off.", 
    "es": "Las fechas pueden ajustarse según feriados y días no laborables." 
  },
  "Apenas para homens que se relacionam com homens maiores de 18 anos.": {
    "en": "Only for men who have relations with men, aged 18 and over.",
    "es": "Solo para hombres que se relacionan con hombres mayores de 18 años."
  },
  "Proibido o uso de celulares e câmeras nas dependências.": {
    "en": "The use of cell phones and cameras is prohibited on the premises.",
    "es": "Prohibido el uso de teléfonos celulares y cámaras en las instalaciones."
  },
  "Aqui todos ficam de cuecas, pelados ou acessórios fetichistas. Camisetas e bermudas ficam no armário.": {
    "en": "Here everyone stays in underwear, naked or with fetish accessories. T-shirts and shorts stay in the locker.",
    "es": "Aquí todos se quedan en ropa interior, desnudos o con accesorios fetichistas. Camisetas y pantalones cortos se quedan en el casillero."
  }
};

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('pt');

  useEffect(() => {
    const saved = localStorage.getItem('app_language') as Language;
    if (saved === 'pt' || saved === 'en' || saved === 'es') {
      setLanguageState(saved);
    } else {
      const browserLang = getBrowserLanguage();
      setLanguageState(browserLang);
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('app_language', lang);
  };

  const t = (key: string): string => {
    if (language === 'pt') return key;
    const entry = dictionary[key];
    if (entry && entry[language]) {
      return entry[language];
    }
    return key; // Fallback to key (Portuguese default source text)
  };

  const translateDoc = <T extends Record<string, any>>(doc: T, fields: string[]): T => {
    if (!doc) return doc;
    if (language === 'pt') return doc;

    const suffix = language === 'en' ? '_en' : '_es';
    const suffixAlt = language === 'en' ? 'En' : 'Es';

    const copy = { ...doc };
    for (const field of fields) {
      const transValue = doc[field + suffix] || doc[field + suffixAlt] || doc[field + suffix.toUpperCase()];
      if (transValue !== undefined && transValue !== null && transValue !== '') {
        copy[field as keyof T] = transValue;
      }
    }
    return copy;
  };

  const translateList = <T extends Record<string, any>>(list: T[], fields: string[]): T[] => {
    if (!list) return list;
    if (language === 'pt') return list;
    return list.map(item => translateDoc(item, fields));
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, translateDoc, translateList }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useTranslation must be used within a LanguageProvider');
  }
  return context;
};
