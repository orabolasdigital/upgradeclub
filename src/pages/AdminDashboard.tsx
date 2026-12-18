import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../lib/pdvDb";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  getDocs,
} from "firebase/firestore";
import { GenericCrud, CrudSchema } from "../components/admin/GenericCrud";
import { AdminMercadoPagoConfig } from "../components/admin/AdminMercadoPagoConfig";
import { AdminMediaLibrary } from "../components/admin/AdminMediaLibrary";

import { AdminHomeConfig } from "../components/admin/AdminHomeConfig";
import { AdminSobreConfig } from "../components/admin/AdminSobreConfig";
import { AdminGalleryConfig } from "../components/admin/AdminGalleryConfig";
import { AdminAgendaConfig } from "../components/admin/AdminAgendaConfig";
import { AdminEmailFlowsConfig } from "../components/admin/AdminEmailFlowsConfig";
import { AdminLocationConfig } from "../components/admin/AdminLocationConfig";
import { AdminInterativosConfig } from "../components/admin/AdminInterativosConfig";
import { AdminEventDetailsConfig } from "../components/admin/AdminEventDetailsConfig";
import { AdminDocumentConfig } from "../components/admin/AdminDocumentConfig";
import { DEFAULT_RULES_DATA } from "../data/defaultRules";
import { DEFAULT_POLICIES_DATA } from "../data/defaultPolicies";
import { DEFAULT_PRIVACY_DATA } from "../data/defaultPrivacy";

import AdminLayoutConfig from "../components/admin/AdminLayoutConfig";
import { AdminBarConfig } from "../components/admin/AdminBarConfig";
import { AdminProdutosConfig } from "../components/admin/AdminProdutosConfig";
import { AdminTributacaoConfig } from "../components/admin/AdminTributacaoConfig";

import { AdminToysConfig } from "../components/admin/AdminToysConfig";
import { AdminShippingConfig } from "../components/admin/AdminShippingConfig";
import { AdminVoucherConfig } from "../components/admin/AdminVoucherConfig";
import { AdminContatosConfig } from "../components/admin/AdminContatosConfig";
import { AdminTrackingConfig } from "../components/admin/AdminTrackingConfig";
import { AdminPageBanners } from "../components/admin/AdminPageBanners";
import { AdminMembersConfig } from "../components/admin/AdminMembersConfig";
import { AdminGuiasConfig } from "../components/admin/AdminGuiasConfig";
import { AdminServiceModuleConfig } from "../components/admin/AdminServiceModuleConfig";

const SUPPORT_WHATSAPP_NUMBER = "5511980295452";
const DEMO_DURATION_SECONDS = 5 * 60; // 5 minutos de degustação para logins fora do Suporte

const SCHEMAS: Record<string, CrudSchema> = {
  events: {
    collectionName: "events",
    title: "Página Agenda",
    fields: [
      { name: "title", label: "Título da Festa", type: "text", required: true },
      {
        name: "category",
        label: "Categorias",
        type: "select",
        options: [
          { value: "semanal", label: "Semanal" },
          { value: "mensal", label: "Mensal" },
          { value: "especial", label: "Especial" },
          { value: "todos", label: "Todos" },
          { value: "feriado", label: "Feriado" },
        ],
      },
      {
        name: "date",
        label: "Data (YYYY-MM-DD)",
        type: "date",
        required: true,
      },
      { name: "time", label: "Horário", type: "text" },
      { name: "theme", label: "Tema Principal", type: "text" },
      {
        name: "highlight",
        label: "Destaque (ex: Troca-troca de cuecas)",
        type: "text",
      },
      { name: "publico", label: "Público Alvo", type: "text" },
      { name: "desafio", label: "Desafio da Noite", type: "text" },
      { name: "priceAdvance", label: "Valor Antecipado (R$)", type: "number" },
      { name: "priceDoor", label: "Valor Portaria (R$)", type: "number" },
      { name: "promo", label: "Promoção (Opcional)", type: "text" },
      { name: "dressCode", label: "Dress Code", type: "text" },
      {
        name: "imageUrl",
        label: "Banner da Festa (Transformado em WebP)",
        type: "image",
      },
      { name: "description", label: "Descrição Detalhada", type: "textarea" },
      { name: "tributacao", label: "Categoria Tributária (ID)", type: "text" },
    ],
  },
  guides: {
    collectionName: "guides",
    title: "Página Guias (Blog)",
    fields: [
      { name: "title", label: "Título do Guia", type: "text", required: true },
      { name: "excerpt", label: "Resumo Curto", type: "textarea" },
      { name: "imageUrl", label: "Imagem de Capa (WebP)", type: "image" },
      {
        name: "content",
        label: "Conteúdo (Visual)",
        type: "richtext",
        required: true,
      },
    ],
  },
  menuItems: {
    collectionName: "menuItems",
    title: "Página Cardápio",
    fields: [
      { name: "name", label: "Nome do Item", type: "text", required: true },
      {
        name: "category",
        label: "Categoria",
        type: "select",
        options: [
          { value: "drink", label: "Bebida" },
          { value: "food", label: "Comida" },
        ],
        required: true,
      },
      { name: "price", label: "Preço (R$)", type: "number", required: true },
      { name: "description", label: "Descrição", type: "textarea" },
      { name: "imageUrl", label: "Imagem (Opcional)", type: "image" },
      { name: "tributacao", label: "Categoria Tributária (ID)", type: "text" },
    ],
  },
  rules: {
    collectionName: "rules",
    title: "Página Regras",
    fields: [
      { name: "title", label: "Título da Regra", type: "text", required: true },
      { name: "order", label: "Ordem de Exibição", type: "number" },
      { name: "description", label: "Descrição", type: "textarea" },
    ],
  },

  crm: {
    collectionName: "leads",
    title: "CRM / Cadastros",
    fields: [
      { name: "name", label: "Nome", type: "text", required: true },
      { name: "email", label: "E-mail", type: "text" },
      { name: "phone", label: "Telefone / WhatsApp", type: "text" },
      { name: "origin", label: "Origem", type: "text" },
      { name: "reservationDate", label: "Data Reserva", type: "text" },
      { name: "reservationTime", label: "Hora Reserva", type: "text" },
      { name: "notes", label: "Observações", type: "textarea" },
    ],
  },
  compras: {
    collectionName: "compras",
    title: "Página Compras e Reservas",
    fields: [
      { name: "key", label: "Chave do Texto", type: "text", required: true },
      { name: "value", label: "Texto", type: "textarea", required: true },
    ],
  },
  termos: {
    collectionName: "termos",
    title: "Página Termos e Privacidade",
    fields: [
      {
        name: "key",
        label: "Identificador do Texto",
        type: "text",
        required: true,
      },
      { name: "value", label: "Conteúdo", type: "textarea", required: true },
    ],
  },
  tributacao: {
    collectionName: "tax_categories",
    title: "Categorias de Tributação",
    fields: [
      {
        name: "name",
        label: "Nome da Categoria (ex: Bebida Fria, Vestuário)",
        type: "text",
        required: true,
      },
      {
        name: "ncm",
        label: "NCM (Nomenclatura Comum do Mercosul)",
        type: "text",
        required: true,
      },
      {
        name: "cfop",
        label: "CFOP (Código Fiscal de Operações e Prestações)",
        type: "text",
        required: true,
      },
      { name: "cst", label: "CST", type: "text" },
      { name: "csosn", label: "CSOSN", type: "text" },
      { name: "icms", label: "ICMS", type: "text" },
      {
        name: "cest",
        label: "CEST (Código Especificador da Substituição Tributária)",
        type: "text",
      },
      { name: "cst_pis", label: "CST PIS", type: "text" },
      { name: "pis", label: "PIS", type: "text" },
      { name: "cst_cofins", label: "CST COFINS", type: "text" },
      { name: "cofins", label: "COFINS", type: "text" },
      { name: "cst_ibs_cbs", label: "CST IBS/CBS", type: "text" },
      { name: "class_trib", label: "Classe Trib.", type: "text" },
      { name: "cbs", label: "CBS", type: "text" },
      { name: "ibs_estadual", label: "IBS Estadual", type: "text" },
      { name: "ibs_municipal", label: "IBS Municipal", type: "text" },
    ],
  },
};

import { PDVProdutosConsolidado } from "./pdv/tabs/PDVProdutosConsolidado";
import { PDVRelatorios } from "./pdv/tabs/PDVRelatorios";
import { AdminAcessosConfig } from "../components/admin/AdminAcessosConfig";
import { AdminPageVisibility } from "../components/admin/AdminPageVisibility";
import { AdminCommercialModulesConfig } from "../components/admin/AdminCommercialModulesConfig";

type CommercialModuleKey = 'presenca' | 'operacoes' | 'retencao' | 'expansao' | 'personalizacao';

const DELAYED_UPGRADE_POPUP_MS = 5000; // 5 segundos explorando qualquer guia antes de exibir o popup de contratação

const ITEM_MODULES: Record<string, { module: CommercialModuleKey; label: string; title: string }> = {
  // Presença
  homeConfig: { module: 'presenca', label: 'Presença', title: 'Início' },
  sobreConfig: { module: 'presenca', label: 'Presença', title: 'Sobre' },
  galleryConfig: { module: 'presenca', label: 'Presença', title: 'Galeria' },
  guidesConfig: { module: 'presenca', label: 'Presença', title: 'Guias' },
  rules: { module: 'presenca', label: 'Presença', title: 'Regras' },
  membersConfig: { module: 'presenca', label: 'Presença', title: 'Promoções' },
  compras: { module: 'presenca', label: 'Presença', title: 'Política' },
  termos: { module: 'presenca', label: 'Presença', title: 'Privacidade' },
  exibicao: { module: 'presenca', label: 'Presença', title: 'Exibição' },
  eventDetailsConfig: { module: 'presenca', label: 'Presença', title: 'Detalhes do Evento' },
  mercadopago: { module: 'presenca', label: 'Presença', title: 'Pagamento' },
  trackingConfig: { module: 'presenca', label: 'Presença', title: 'Vinculações' },
  media: { module: 'presenca', label: 'Presença', title: 'Drive' },

  // Operações
  pdv: { module: 'operacoes', label: 'Operações', title: 'Balcão PDV' },
  events: { module: 'operacoes', label: 'Operações', title: 'Eventos' },
  bar: { module: 'operacoes', label: 'Operações', title: 'Bar' },
  tributacaoConfig: { module: 'operacoes', label: 'Operações', title: 'Tributação' },
  acessos: { module: 'operacoes', label: 'Operações', title: 'Acessos' },

  // Retenção
  relatorios: { module: 'retencao', label: 'Retenção', title: 'Relatórios' },
  crm: { module: 'retencao', label: 'Retenção', title: 'Cadastros' },
  voucherConfig: { module: 'retencao', label: 'Retenção', title: 'Mensagens' },
  emailConfig: { module: 'retencao', label: 'Retenção', title: 'Automações' },
  pageBanners: { module: 'retencao', label: 'Retenção', title: 'Banners' },

  // Expansão
  interativosConfig: { module: 'expansao', label: 'Expansão', title: 'Interativos e DJs' },
  barbeariaConfig: { module: 'expansao', label: 'Expansão', title: 'Barbearia' },
  massageConfig: { module: 'expansao', label: 'Expansão', title: 'Massagem' },
  locationConfig: { module: 'expansao', label: 'Expansão', title: 'Locações' },
  produtos: { module: 'expansao', label: 'Expansão', title: 'Loja' },
  shippingConfig: { module: 'expansao', label: 'Expansão', title: 'Frete' },

  // Personalização
  layout_colors: { module: 'personalizacao', label: 'Personalização', title: 'Paleta de Cores' },
  layout_fonts: { module: 'personalizacao', label: 'Personalização', title: 'Fontes e Títulos' },
  layout_buttons: { module: 'personalizacao', label: 'Personalização', title: 'Estilo de Botões' },
  layout_icons: { module: 'personalizacao', label: 'Personalização', title: 'Estilo de Ícones' },
  layout_boxes: { module: 'personalizacao', label: 'Personalização', title: 'Estilo de Boxes' },
  layout_bg: { module: 'personalizacao', label: 'Personalização', title: 'Estilo de Fundo' },
  layout_anim: { module: 'personalizacao', label: 'Personalização', title: 'Estilo de Animações' },
  layout_panels: { module: 'personalizacao', label: 'Personalização', title: 'Layout Painéis' },
  layout_preset: { module: 'personalizacao', label: 'Personalização', title: 'Banco de Layouts' },
};


const normalizeAdminKey = (val?: string | null) =>
  String(val || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const resolvePdvFlowForUser = (username?: string | null, userObj?: any): "recepcao" | "barman" | "default" => {
  if (userObj?.pdvFlow === "recepcao" || userObj?.pdvFlow === "barman") {
    return userObj.pdvFlow;
  }
  const key = normalizeAdminKey(userObj?.name || userObj?.email || username);
  if (key === "recepcao") return "recepcao";
  if (key === "barman") return "barman";
  return "default";
};

export const DEFAULT_PUBLIC_USERS = [
  { id: "suporte", name: "SUPORTE", email: "orabolasdigital", defaultRoute: "/painel", pdvFlow: "default" },
  { id: "rodrigo", name: "Rodrigo", email: "Rodrigo", defaultRoute: "/painel", pdvFlow: "default" }
];

const getInitialPublicUsers = (): any[] => {
  // Garante sempre exatamente os 2 usuários oficiais (SUPORTE e Rodrigo) sem resquícios em cache local
  try {
    localStorage.setItem("upgrade_admin_public_users", JSON.stringify(DEFAULT_PUBLIC_USERS));
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PUBLIC_USERS;
};

export function AdminDashboard() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState(() => {
    const lastUser = sessionStorage.getItem("adminUsername");
    if (lastUser && DEFAULT_PUBLIC_USERS.some((u) => normalizeAdminKey(u.email) === normalizeAdminKey(lastUser) || normalizeAdminKey(u.name) === normalizeAdminKey(lastUser))) {
      return lastUser;
    }
    return DEFAULT_PUBLIC_USERS[0].email;
  });
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [adminCategory, setAdminCategory] = useState<string>("todos");
  const [modules, setModules] = useState<Record<CommercialModuleKey, boolean>>({
    presenca: true,
    operacoes: true,
    retencao: true,
    expansao: true,
    personalizacao: false,
  });
  const [commercialModules, setCommercialModules] = useState<any>(null);

  const [currentAdminUser, setCurrentAdminUser] = useState<any>(null);

  const [publicUsers, setPublicUsers] = useState<any[]>(getInitialPublicUsers);
  const [demoSecondsLeft, setDemoSecondsLeft] = useState<number>(DEMO_DURATION_SECONDS);
  const [demoExpired, setDemoExpired] = useState<boolean>(false);
  const [demoBlockedNotice, setDemoBlockedNotice] = useState<string | null>(null);
  const [delayedUpgradePopup, setDelayedUpgradePopup] = useState<{ title: string; moduleLabel: string } | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);

  const isSuporteUser =
    currentAdminUser?.name?.toUpperCase() === "SUPORTE" ||
    currentAdminUser?.role === "suporte" ||
    username?.toLowerCase() === "orabolasdigital" ||
    username?.toLowerCase() === "suporte" ||
    sessionStorage.getItem("adminUsername")?.toLowerCase() === "orabolasdigital" ||
    sessionStorage.getItem("adminUsername")?.toLowerCase() === "suporte";

  // Modo degustação (5 minutos, somente leitura) para qualquer login fora do Suporte
  useEffect(() => {
    if (!isAuthenticated || isSuporteUser) {
      sessionStorage.removeItem("adminDemoReadOnly");
      setDemoExpired(false);
      setDemoSecondsLeft(DEMO_DURATION_SECONDS);
      return;
    }

    sessionStorage.setItem("adminDemoReadOnly", "true");
    const startedKey = "adminDemoStartedAt";
    const initialStored = Number(sessionStorage.getItem(startedKey) || 0);
    if (!initialStored || Number.isNaN(initialStored)) {
      sessionStorage.setItem(startedKey, String(Date.now()));
    }

    const tick = () => {
      const currentStartedAt = Number(sessionStorage.getItem(startedKey) || Date.now());
      const elapsedSec = Math.floor((Date.now() - currentStartedAt) / 1000);
      const remaining = Math.max(0, DEMO_DURATION_SECONDS - elapsedSec);
      setDemoSecondsLeft(remaining);
      if (remaining <= 0) {
        setDemoExpired(true);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);

    const onBlocked = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      setDemoBlockedNotice(
        detail?.message ||
          "Modo Degustação (somente leitura): contrate com o Suporte para salvar alterações."
      );
      setTimeout(() => setDemoBlockedNotice(null), 5000);
    };
    window.addEventListener("admin-demo-blocked", onBlocked);

    return () => {
      clearInterval(interval);
      window.removeEventListener("admin-demo-blocked", onBlocked);
    };
  }, [isAuthenticated, isSuporteUser]);

  // Popup de contratação após 5 segundos explorando qualquer guia (sem bloquear o clique inicial)
  useEffect(() => {
    setDelayedUpgradePopup(null);
    if (!isAuthenticated || isSuporteUser || demoExpired || !activeTab) {
      return;
    }

    const itemInfo = ITEM_MODULES[activeTab];
    const timer = window.setTimeout(() => {
      setDelayedUpgradePopup({
        title: itemInfo?.title || "Recurso do Painel",
        moduleLabel: itemInfo?.label || "Módulo Comercial",
      });
    }, DELAYED_UPGRADE_POPUP_MS);

    return () => window.clearTimeout(timer);
  }, [activeTab, isAuthenticated, isSuporteUser, demoExpired]);

  useEffect(() => {
    document.title = "Painel de Controle | Upgrade Club";
    const authStatus = sessionStorage.getItem("adminAuth");
    const adminUser = sessionStorage.getItem("adminUsername");
    if (authStatus === "true") {
      setIsAuthenticated(true);
      window.dispatchEvent(new Event("adminAuthChange"));
      // Buscar o usuário real no BD para pegar o nome e níveis de acesso
      const fetchUser = async () => {
         try {
            const { adminList } = await import("../utils/adminApi");
            const users = await adminList('admin_users');
            let found = null;
            for (const data of users) {
               const isEmailMatch = data.email && data.email.toLowerCase() === adminUser?.toLowerCase();
               const isNameMatch = data.name && data.name.toLowerCase() === adminUser?.toLowerCase();
               if (isEmailMatch || isNameMatch) {
                  found = data;
               }
            }
            if (found) setCurrentAdminUser(found);
         } catch (e) {
            console.error(e);
         }
      };
      fetchUser();
    } else {
      // Fetch public users for the login dropdown (non-blocking com timeout e cache)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      fetch('/api/admin/list-public-users', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal
      })
        .then(res => res.json())
        .then(data => {
            clearTimeout(timeoutId);
            if (data?.success && Array.isArray(data.users) && data.users.length > 0) {
               setPublicUsers(data.users);
               try {
                 localStorage.setItem('upgrade_admin_public_users', JSON.stringify(data.users));
               } catch (err) {}
               setUsername(prev => {
                  if (prev && data.users.some((u: any) => u.email === prev || u.name === prev)) {
                     return prev;
                  }
                  return data.users[0]?.email || data.users[0]?.name || prev;
               });
            }
        })
        .catch(e => {
            console.warn("Fetch public users falhou ou timeout, mantendo lista padrão ativa:", e);
        });
    }
    fetch('/api/public/checkout-config')
      .then(res => res.json())
      .then(data => {
        if (data && data.modules) {
          setModules((prev) => ({
            ...prev,
            ...data.modules,
          }));
        }
        if (data && data.commercialModules) {
          setCommercialModules(data.commercialModules);
        }
      })
      .catch(e => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const handleCardClick = (tab: string, bypassRedirect?: boolean) => {
    return () => {
      // Balcão PDV é ferramenta operacional prioritária do clube: acesso direto garantido
      if (tab === "pdv" || bypassRedirect) {
        navigate("/pdv");
        return;
      }

      // Libera acesso imediato à guia sem pop-up inicial; para logins fora do Suporte,
      // a navegação é somente leitura e o pop-up de contratação aparece após 5 segundos explorando a guia.
      setDelayedUpgradePopup(null);
      setActiveTab(tab);
    };
  };

  const handleExtendDemo = () => {
    const now = Date.now();
    sessionStorage.setItem("adminDemoStartedAt", String(now));
    setDemoSecondsLeft(DEMO_DURATION_SECONDS);
    setDemoExpired(false);
    setDelayedUpgradePopup(null);
  };

  const completeAdminLogin = (cleanUser: string, cleanPass: string, userObj?: any) => {
    setIsAuthenticated(true);
    if (userObj) setCurrentAdminUser(userObj);
    sessionStorage.setItem("adminAuth", "true");
    sessionStorage.setItem("adminUsername", userObj?.email || cleanUser);
    sessionStorage.setItem("adminDisplayName", userObj?.name || cleanUser);
    sessionStorage.setItem("adminPassword", cleanPass);
    sessionStorage.setItem("adminPdvFlow", "default");
    window.dispatchEvent(new Event("adminAuthChange"));
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const cleanUser = (username || "").trim();
    const cleanPass = (password || "").trim();
    const lowerUser = normalizeAdminKey(cleanUser);

    if (
      lowerUser.includes("anderson") ||
      lowerUser.includes("marcelo") ||
      lowerUser.includes("freela") ||
      lowerUser.includes("frila") ||
      lowerUser.includes("recepcao") ||
      lowerUser.includes("barman")
    ) {
      setLoginError("Credenciais inválidas.");
      return;
    }

    // 1. Autenticação oficial no servidor (/api/admin/login)
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: cleanUser, password: cleanPass })
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        completeAdminLogin(cleanUser, cleanPass, data?.user);
        return;
      }
      if (res.status === 403) {
        setLoginError("Credenciais inválidas.");
        return;
      }
    } catch (apiErr) {
      console.warn("Aviso na chamada /api/admin/login, executando fallback Firestore:", apiErr);
    }

    // 2. Fallback resiliente via Firestore com comparação de hash SHA-256
    try {
      const snap = await getDocs(collection(db, "admin_users"));
      const msgBuffer = new TextEncoder().encode(cleanPass);
      const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
      const inputHash = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, "0")).join("");

      let foundUser: any = null;
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        const emailMatches = data.email && normalizeAdminKey(data.email) === lowerUser;
        const nameMatches = data.name && normalizeAdminKey(data.name) === lowerUser;
        if (emailMatches || nameMatches) {
          if (data.password === inputHash || data.password === cleanPass) {
            foundUser = { id: docSnap.id, ...data };
          }
        }
      });

      if (foundUser) {
        completeAdminLogin(cleanUser, cleanPass, foundUser);
        return;
      }
    } catch (fsErr) {
      console.error("Erro na validação via Firestore:", fsErr);
    }

    setLoginError("Credenciais inválidas. Verifique usuário e senha.");
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setActiveTab(null);
    setDelayedUpgradePopup(null);
    sessionStorage.removeItem("adminAuth");
    sessionStorage.removeItem("adminUsername");
    sessionStorage.removeItem("adminDisplayName");
    sessionStorage.removeItem("adminPassword");
    sessionStorage.removeItem("adminPdvFlow");
    sessionStorage.removeItem("adminDemoReadOnly");
    sessionStorage.removeItem("adminDemoStartedAt");
    setDemoExpired(false);
    setDemoSecondsLeft(DEMO_DURATION_SECONDS);
    window.dispatchEvent(new Event("adminAuthChange"));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-[#3b4cff] font-oswald text-xl uppercase animate-pulse">
        Carregando painel...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen relative flex flex-col items-center justify-center text-white p-4 pt-24 font-barlow overflow-hidden">
        {/* Fundo Galáctico Desfocado */}
        <div className="absolute inset-0 bg-black bg-gradient-to-br from-[#594aa1]/10 via-black to-[#f22288]/10 pointer-events-none z-0"></div>
        <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-[#594aa1]/15 rounded-full blur-[100px] pointer-events-none z-0"></div>
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-[#f22288]/15 rounded-full blur-[100px] pointer-events-none z-0"></div>

        <div className="max-w-md w-full bg-[#0A0A0A]/85 backdrop-blur-xl border border-white/10 p-8 flex flex-col items-center text-center shadow-2xl relative z-10">
          <i className="ph ph-shield-check text-6xl mb-6 relative z-10 animate-pulse"></i>
          <h1 className="font-oswald font-bold text-3xl text-white uppercase mb-2 tracking-widest relative z-10">
            Painel Interno
          </h1>
          <form
            onSubmit={handleLoginSubmit}
            className="w-full flex flex-col gap-6 relative z-10"
          >
            <div>
              <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2 text-left">
                Usuário
              </label>
              {publicUsers.length > 0 ? (
                <select
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#3b4cff] outline-none transition-colors"
                  required
                >
                  {publicUsers.map((u, idx) => (
                    <option key={u.id || idx} value={u.email || u.name}>
                      {u.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-black border border-white/20 p-4 text-white focus:border-[#3b4cff] outline-none transition-colors"
                  placeholder="Digite seu usuário..."
                  required
                />
              )}
            </div>
            <div>
              <label className="block font-oswald text-gray-400 uppercase tracking-widest text-sm mb-2 text-left">
                Senha
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black border border-white/20 p-4 pr-12 text-white focus:border-[#3b4cff] outline-none transition-colors"
                  placeholder="Digite sua senha"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  <i className={`ph ${showPassword ? 'ph-eye-slash' : 'ph-eye'} text-xl`}></i>
                </button>
              </div>
            </div>
            {loginError && (
              <div className="p-3 rounded-lg border border-red-500/40 bg-red-950/50 text-red-200 text-xs text-center">
                {loginError}
              </div>
            )}
            <button
              type="submit"
              className="w-full bg-[#d10a0a] text-white font-oswald font-bold uppercase tracking-widest py-4 mt-2 hover:bg-[#b00808] transition-colors cursor-pointer"
            >
              Entrar
            </button>
          </form>
          <div className="text-xs text-gray-500/50 text-center mt-6 uppercase tracking-widest">
            {/* @ts-ignore */}
            VERSÃO {import.meta.env.VITE_APP_VERSION || '2.1'} (Atualização: {import.meta.env.VITE_APP_BUILD_DATE || '27/06/2026 12:30'})
          </div>
        </div>
      </div>
    );
  }

  const isSuporte = isSuporteUser;

  // Para qualquer login fora do Suporte (ex: Rodrigo), todos os boxes e grupos ficam com cadeado indicando acesso restrito/degustação
  const isModuleUnlocked = (_modKey: CommercialModuleKey) => {
    return isSuporte;
  };

  const checkAccess = (tab: string | null) => {
    if (!tab) return true;
    if (isSuporte) return true;
    // Em modo degustação (5 minutos renováveis), logins fora do Suporte podem explorar os módulos em modo somente leitura
    return true;
  };

  const currentAccess = checkAccess(activeTab);
  const demoMinutesStr = String(Math.floor(demoSecondsLeft / 60)).padStart(2, "0");
  const demoSecondsStr = String(demoSecondsLeft % 60).padStart(2, "0");
  const supportWhatsappUrl = `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Olá! Acabei de testar o Painel de Controles em modo demonstração e gostaria de contratar os módulos do sistema."
  )}`;

  return (
    <div className="min-h-screen bg-[var(--theme-bg-primary,#000000)] text-[var(--theme-text-primary,#ffffff)] pt-24 pb-24 painel-controle">
      <div className={`w-full mx-auto ${activeTab === 'bar' || activeTab === 'relatorios' || activeTab === 'pdv' ? 'max-w-[98vw] px-2 md:px-4' : 'max-w-[1400px] px-4 md:px-8'}`}>
        {demoBlockedNotice && (
          <div className="mb-4 p-3 rounded-lg border border-amber-500/50 bg-amber-950/60 text-amber-200 text-xs sm:text-sm flex items-center justify-between gap-3">
            <span>{demoBlockedNotice}</span>
            <a
              href={supportWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-bold text-amber-100 shrink-0"
            >
              Falar com Suporte
            </a>
          </div>
        )}

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 py-6 border-b border-white/10 gap-6">
          <div className="flex flex-col w-full md:w-auto">
            <div className="flex gap-2 mb-4 items-center flex-wrap">
              <span className="font-barlow text-xs text-gray-500 uppercase tracking-widest mr-2">Módulos Contratados:</span>
              {([
                { key: "presenca", label: "Presença" },
                { key: "operacoes", label: "Operações" },
                { key: "retencao", label: "Retenção" },
                { key: "expansao", label: "Expansão" },
                { key: "personalizacao", label: "Personalização" },
              ] as const).map((mod) => {
                const unlocked = isModuleUnlocked(mod.key);
                const isSelectedCombo = !activeTab && adminCategory === mod.key;
                return (
                  <button
                    type="button"
                    key={mod.key}
                    onClick={() => {
                      setActiveTab(null);
                      setAdminCategory((prev) => (prev === mod.key ? "todos" : mod.key));
                    }}
                    title={
                      isSuporte
                        ? `Filtrar combo ${mod.label}`
                        : unlocked
                          ? `${mod.label} contratado — clique para ver os módulos deste combo`
                          : `${mod.label} não contratado (modo degustação) — clique para ver os módulos deste combo`
                    }
                    className={`inline-flex items-center gap-1.5 text-[10px] uppercase font-oswald tracking-widest px-2.5 py-1 rounded border transition-all cursor-pointer ${
                      isSelectedCombo
                        ? 'border-[#3b4cff] bg-[#1c1a8f] text-white font-bold'
                        : unlocked
                          ? 'border-[#3b4cff] bg-[#1c1a8f]/20 text-white hover:bg-[#1c1a8f]/35'
                          : 'border-gray-800 bg-gray-900/40 text-gray-400 hover:border-[#3b4cff]/50 hover:text-white'
                    }`}
                  >
                    {!isSuporte && (
                      <i className={`ph-fill ${unlocked ? 'ph-lock-simple-open' : 'ph-lock-simple'} text-xs`}></i>
                    )}
                    {mod.label}
                  </button>
                );
              })}
            </div>
            
            <h1 className="font-oswald md:font-alfa font-bold text-2xl md:text-3xl text-[#3b4cff] uppercase mb-3 flex items-center gap-3">
              <i className="ph-fill ph-gear"></i> PAINEL DE CONTROLES
            </h1>
            
            <p className="font-oswald text-gray-300 tracking-widest text-sm uppercase flex items-center gap-3 flex-wrap">
              Bem-vindo, {currentAdminUser?.name || username}
              <span className="flex gap-2">
                 {currentAdminUser?.role === 'admin' ? (
                    <span className="text-[#3b4cff] text-[10px] border border-[#3b4cff]/40 bg-[#1c1a8f]/15 px-2 py-1 rounded">{currentAdminUser?.roleLabel || 'Admin / Proprietário'}</span>
                 ) : (
                    currentAdminUser?.accessLevels?.map((lvl: string) => (
                       <span key={lvl} className="text-white text-[10px] border border-white/20 bg-white/5 px-2 py-1 rounded">
                         {lvl === 'operacoes' ? 'Operações' : lvl === 'servicos' ? 'Fluxos' : lvl === 'configuracoes' ? 'Configurações' : lvl === 'paginas' ? 'Páginas' : lvl}
                       </span>
                    ))
                 )}
              </span>
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="md:mt-0 border border-white/20 px-6 py-2 font-oswald uppercase tracking-widest hover:bg-red-600/20 hover:text-red-500 hover:border-red-600/50 transition-colors flex items-center gap-2 shrink-0"
          >
            <i className="ph ph-sign-out"></i> SAIR
          </button>
        </div>

        {activeTab === "comercial" ? (
          <AdminCommercialModulesConfig onBack={() => setActiveTab(null)} />
        ) : !currentAccess ? (
          <div className="flex flex-col items-center justify-center p-12 text-center border border-white/5 bg-[#0A0A0A] rounded-lg mt-8">
            <i className="ph-fill ph-lock-key text-6xl mb-6"></i>
            <h2 className="font-oswald text-3xl text-white uppercase tracking-widest mb-4">Módulo não contratado</h2>
            <p className="text-gray-400 font-barlow max-w-md mx-auto mb-8">Esta funcionalidade faz parte de um módulo adicional que não está ativo no seu plano atual.</p>
            <div className="flex gap-4">
              <button onClick={() => setActiveTab(null)} className="btn-admin-secondary">
                RETORNAR
              </button>
              <a
                href={supportWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#25D366] text-black font-oswald uppercase tracking-widest font-bold px-8 py-3 rounded-lg hover:bg-[#1ebe5d] transition-colors inline-flex items-center gap-2"
              >
                <i className="ph-fill ph-whatsapp-logo text-lg"></i>
                Falar com o Suporte no WhatsApp
              </a>
            </div>
          </div>
        ) : activeTab === "mercadopago" ? (
          <AdminMercadoPagoConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "media" ? (
          <AdminMediaLibrary onBack={() => setActiveTab(null)} />
        ) : activeTab === "emailConfig" ? (
          <AdminEmailFlowsConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "homeConfig" ? (
          <AdminHomeConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "sobreConfig" ? (
          <AdminSobreConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "galleryConfig" ? (
          <AdminGalleryConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "locationConfig" ? (
          <AdminLocationConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "interativosConfig" ? (
          <AdminInterativosConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "membersConfig" ? (
          <AdminMembersConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "eventDetailsConfig" ? (
          <AdminEventDetailsConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "events" ? (
          <AdminAgendaConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "rules" ? (
          <AdminDocumentConfig
            onBack={() => setActiveTab(null)}
            title="Regras"
            documentId="rules"
            defaultData={DEFAULT_RULES_DATA}
          />
        ) : activeTab === "compras" ? (
          <AdminDocumentConfig
            onBack={() => setActiveTab(null)}
            title="Políticas Oficiais"
            documentId="policies"
            defaultData={DEFAULT_POLICIES_DATA}
          />
        ) : activeTab === "termos" ? (
          <AdminDocumentConfig
            onBack={() => setActiveTab(null)}
            title="Termos e Privacidade"
            documentId="privacy"
            defaultData={DEFAULT_PRIVACY_DATA}
          />
        ) : activeTab?.startsWith("layout_") ? (
          <AdminLayoutConfig activeTabId={activeTab.replace("layout_", "")} onBack={() => setActiveTab(null)} />
        ) : activeTab === "bar" ? (
          <AdminBarConfig
            onBack={() => setActiveTab(null)}
          />
        ) : activeTab === "produtos" ? (
          <AdminProdutosConfig
            onBack={() => setActiveTab(null)}
          />
        ) : activeTab === "relatorios" ? (
          <PDVRelatorios
            onBack={() => setActiveTab(null)}
            onNavigateToBar={() => setActiveTab("bar")}
          />
        ) : activeTab === "storeConfig" ? (
          <AdminToysConfig
            onBack={() => setActiveTab(null)}
            isStore={true}
          />
        ) : activeTab === "shippingConfig" ? (
          <AdminShippingConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "voucherConfig" ? (
          <AdminVoucherConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "trackingConfig" ? (
          <AdminTrackingConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "pageBanners" ? (
          <AdminPageBanners onBack={() => setActiveTab(null)} />
        ) : activeTab === "guidesConfig" ? (
          <AdminGuiasConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "crm" ? (
          <AdminContatosConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "acessos" ? (
          <AdminAcessosConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "exibicao" ? (
          <AdminPageVisibility onBack={() => setActiveTab(null)} />
        ) : activeTab === "tributacaoConfig" ? (
          <AdminTributacaoConfig onBack={() => setActiveTab(null)} />
        ) : activeTab === "barbeariaConfig" ? (
          <AdminServiceModuleConfig moduleType="barbearia" onBack={() => setActiveTab(null)} />
        ) : activeTab === "massageConfig" ? (
          <AdminServiceModuleConfig moduleType="massagem" onBack={() => setActiveTab(null)} />
        ) : activeTab ? (
          <GenericCrud
            schema={SCHEMAS[activeTab]}
            onBack={() => setActiveTab(null)}
          />
        ) : (
          <div className="space-y-12">
            {/* CHIPS DE COMBOS COMERCIAIS */}
            <div className="shrink-0 custom-scrollbar overflow-x-auto pb-2 -mx-4 px-4 md:mx-0 md:px-0">
              <div className="flex gap-2 min-w-max">
                {([
                  { id: "todos", label: "TODOS OS MÓDULOS" },
                  { id: "presenca", label: "PRESENÇA" },
                  { id: "operacoes", label: "OPERAÇÕES" },
                  { id: "retencao", label: "RETENÇÃO" },
                  { id: "expansao", label: "EXPANSÃO" },
                  { id: "personalizacao", label: "PERSONALIZAÇÃO" },
                ] as const).map((cat) => {
                  const lockedChip = cat.id !== "todos" && !isModuleUnlocked(cat.id);
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setAdminCategory(cat.id)}
                      className={`min-h-[42px] px-4 py-2 rounded-xl font-oswald text-xs uppercase tracking-wider transition-all select-none active:scale-95 cursor-pointer border inline-flex items-center gap-2 ${
                        adminCategory === cat.id
                          ? "bg-[#1c1a8f] text-white border-[#3b4cff] font-bold"
                          : "bg-[#090c14] text-gray-400 hover:text-white border-[#3b4cff]/25 hover:border-[#3b4cff]/60"
                      }`}
                    >
                      {!isSuporte && cat.id !== "todos" && (
                        <i className={`ph-fill ${lockedChip ? "ph-lock-simple" : "ph-lock-simple-open"} text-xs`}></i>
                      )}
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* VISUALIZAÇÃO PADRÃO DO PAINEL (MANTÉM OS GRUPOS E BOXES ORIGINAIS) */}
            {adminCategory === "todos" && (
              <div className="space-y-12">
                {/* 1. OPERAÇÕES: Balcão PDV, Relatórios e Cadastros */}
                <div>
                  <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                    Operações
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <AdminCard
                      onClick={handleCardClick("pdv", true)}
                      title="BALCÃO PDV"
                      icon="monitor"
                      color="#3b4cff"
                      description="Controle de entrada, comandas, armários, bar e fechamentos."
                      variant="large"
                      locked={!isModuleUnlocked("operacoes")}
                    />
                    <AdminCard
                      onClick={handleCardClick("relatorios")}
                      title="RELATÓRIOS"
                      icon="chart-line-up"
                      color="#3b4cff"
                      description="Visualizações detalhadas cruzando transações e dados consolidados."
                      variant="large"
                      locked={!isModuleUnlocked("retencao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("crm")}
                      title="CADASTROS"
                      icon="users"
                      color="#3b4cff"
                      description="Visualizar e gerenciar cadastros, tags e histórico."
                      variant="large"
                      locked={!isModuleUnlocked("retencao")}
                    />
                  </div>
                </div>

                {/* 2. SERVIÇOS E CATÁLOGO */}
                <div>
                  <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                    Serviços e Catálogo
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <AdminCard
                      onClick={handleCardClick("events")}
                      title="EVENTOS"
                      icon="calendar-blank"
                      color="#3b4cff"
                      description="Gerencie a programação do clube."
                      locked={!isModuleUnlocked("operacoes")}
                    />
                    <AdminCard
                      onClick={handleCardClick("bar")}
                      title="BAR"
                      icon="brandy"
                      color="#3b4cff"
                      description="Gerencie as opções de vendas do Bar."
                      locked={!isModuleUnlocked("operacoes")}
                    />
                    <AdminCard
                      onClick={handleCardClick("produtos")}
                      title="LOJA"
                      icon="package"
                      color="#3b4cff"
                      description="Gerencie opções da Loja Oficial."
                      locked={!isModuleUnlocked("expansao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("interativosConfig")}
                      title="INTERATIVOS E DJS"
                      icon="users-three"
                      color="#3b4cff"
                      description="Casting de interativos/DJs e vinculação aos eventos."
                      locked={!isModuleUnlocked("expansao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("barbeariaConfig")}
                      title="BARBEARIA"
                      icon="scissors"
                      color="#3b4cff"
                      description="Profissional, serviços, valores, horários e agendamento."
                      locked={!isModuleUnlocked("expansao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("massageConfig")}
                      title="MASSAGEM"
                      icon="hand-heart"
                      color="#3b4cff"
                      description="Profissional, sessões, valores, horários e agendamento."
                      locked={!isModuleUnlocked("expansao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("locationConfig")}
                      title="LOCAÇÕES"
                      icon="map-pin"
                      color="#3b4cff"
                      description="Configuração de reservas, parcerias e gravação."
                      locked={!isModuleUnlocked("expansao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("shippingConfig")}
                      title="FRETE"
                      icon="truck"
                      color="#3b4cff"
                      description="Configure Correios e Entrega no local."
                      locked={!isModuleUnlocked("expansao")}
                    />
                  </div>
                </div>

                {/* 3. FLUXOS E CONFIGURAÇÕES */}
                <div>
                  <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                    Fluxos e Configurações
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <AdminCard
                      onClick={handleCardClick("voucherConfig")}
                      title="MENSAGENS"
                      icon="chats-circle"
                      color="#3b4cff"
                      description="WhatsApp, Voucher, Tags e Número Central."
                      locked={!isModuleUnlocked("retencao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("emailConfig")}
                      title="AUTOMAÇÕES"
                      icon="envelope"
                      color="#3b4cff"
                      description="Edite fluxos de automações e e-mails."
                      locked={!isModuleUnlocked("retencao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("pageBanners")}
                      title="BANNERS"
                      icon="flag"
                      color="#3b4cff"
                      description="Configure banners no topo/final das páginas."
                      locked={!isModuleUnlocked("retencao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("mercadopago")}
                      title="PAGAMENTO"
                      icon="credit-card"
                      color="#3b4cff"
                      description="Configurar chaves do Mercado Pago e Taxas."
                      locked={!isModuleUnlocked("presenca")}
                    />
                    <AdminCard
                      onClick={handleCardClick("trackingConfig")}
                      title="VINCULAÇÕES"
                      icon="trend-up"
                      color="#3b4cff"
                      description="Google Analytics, Meta, TikTok e Catálogos XML."
                      locked={!isModuleUnlocked("presenca")}
                    />
                    <AdminCard
                      onClick={handleCardClick("media")}
                      title="DRIVE"
                      icon="hard-drives"
                      color="#3b4cff"
                      description="Central de links de imagens, vídeos e limpeza de mídias sem uso."
                      locked={!isModuleUnlocked("presenca")}
                    />
                    <AdminCard
                      onClick={handleCardClick("tributacaoConfig")}
                      title="TRIBUTAÇÃO"
                      icon="receipt"
                      color="#3b4cff"
                      description="Regras fiscais e exibição para todas categorias."
                      locked={!isModuleUnlocked("operacoes")}
                    />
                    <AdminCard
                      onClick={handleCardClick("acessos")}
                      title="ACESSOS"
                      icon="users-three"
                      color="#3b4cff"
                      description="Gerenciar logins, senhas e níveis de permissão."
                      locked={!isModuleUnlocked("operacoes")}
                    />
                    {isSuporte && (
                      <AdminCard
                        onClick={handleCardClick("comercial")}
                        title="MÓDULOS COMERCIAIS"
                        icon="lock-key-open"
                        color="#3b4cff"
                        description="Liberar ou bloquear combos contratados do painel."
                      />
                    )}
                  </div>
                </div>

                {/* 4. PÁGINAS DO SITE */}
                <div>
                  <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                    Páginas do Site
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <AdminCard
                      onClick={handleCardClick("homeConfig")}
                      title="INÍCIO"
                      icon="house"
                      color="#3b4cff"
                      description="Textos, avisos (eleições/manutenção/fechado) e tela inicial."
                      locked={!isModuleUnlocked("presenca")}
                    />
                    <AdminCard
                      onClick={handleCardClick("sobreConfig")}
                      title="SOBRE"
                      icon="info"
                      color="#3b4cff"
                      description="SEO, Imagens e Textos da página sobre."
                      locked={!isModuleUnlocked("presenca")}
                    />
                    <AdminCard
                      onClick={handleCardClick("galleryConfig")}
                      title="GALERIA"
                      icon="images"
                      color="#3b4cff"
                      description="Gerencie Categorias, Fotos e Mídias."
                      locked={!isModuleUnlocked("presenca")}
                    />
                    <AdminCard
                      onClick={handleCardClick("guidesConfig")}
                      title="GUIAS"
                      icon="article"
                      color="#3b4cff"
                      description="Publique e edite conteúdos do blog."
                      locked={!isModuleUnlocked("presenca")}
                    />
                    <AdminCard
                      onClick={handleCardClick("rules")}
                      title="REGRAS"
                      icon="shield-check"
                      color="#3b4cff"
                      description="Adicione ou remova regras do clube."
                      locked={!isModuleUnlocked("presenca")}
                    />
                    <AdminCard
                      onClick={handleCardClick("membersConfig")}
                      title="PROMOÇÕES"
                      icon="tag"
                      color="#3b4cff"
                      description="Configurar promoções vigentes, benefícios, vouchers e tags."
                      locked={!isModuleUnlocked("presenca")}
                    />
                    <AdminCard
                      onClick={handleCardClick("compras")}
                      title="POLÍTICA"
                      icon="ticket"
                      color="#3b4cff"
                      description="Configurar textos da página de compras e reservas."
                      locked={!isModuleUnlocked("presenca")}
                    />
                    <AdminCard
                      onClick={handleCardClick("termos")}
                      title="PRIVACIDADE"
                      icon="file-text"
                      color="#3b4cff"
                      description="Alterar e corrigir os textos legais."
                      locked={!isModuleUnlocked("presenca")}
                    />
                    <AdminCard
                      onClick={handleCardClick("exibicao")}
                      title="EXIBIÇÃO"
                      icon="eye"
                      color="#3b4cff"
                      description="Ligar ou desligar o acesso público às páginas."
                      locked={!isModuleUnlocked("presenca")}
                    />
                  </div>
                </div>

                {/* 5. PERSONALIZAÇÃO */}
                <div className="mb-16">
                  <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2 flex items-center gap-3">
                    <i className="ph ph-paint-brush"></i>
                    Personalização
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <AdminCard
                      onClick={handleCardClick("layout_colors")}
                      title="PALETA DE CORES"
                      icon="palette"
                      color="#3b4cff"
                      description="Configurar paleta de cores primárias e secundárias."
                      locked={!isModuleUnlocked("personalizacao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("layout_fonts")}
                      title="FONTES E TÍTULOS"
                      icon="text-aa"
                      color="#3b4cff"
                      description="Configurar estilo das fontes do sistema."
                      locked={!isModuleUnlocked("personalizacao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("layout_buttons")}
                      title="ESTILO DE BOTÕES"
                      icon="rectangle"
                      color="#3b4cff"
                      description="Configurar formato e estilo dos botões."
                      locked={!isModuleUnlocked("personalizacao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("layout_icons")}
                      title="ESTILO DE ÍCONES"
                      icon="star"
                      color="#3b4cff"
                      description="Configurar estilo dos ícones."
                      locked={!isModuleUnlocked("personalizacao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("layout_boxes")}
                      title="ESTILO DE BOXES"
                      icon="bounding-box"
                      color="#3b4cff"
                      description="Configurar caixas de textos e cartões."
                      locked={!isModuleUnlocked("personalizacao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("layout_bg")}
                      title="ESTILO DE FUNDO"
                      icon="image-square"
                      color="#3b4cff"
                      description="Configurar fundo de tela."
                      locked={!isModuleUnlocked("personalizacao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("layout_anim")}
                      title="ESTILO DE ANIMAÇÕES"
                      icon="film-strip"
                      color="#3b4cff"
                      description="Configurar transições e animações."
                      locked={!isModuleUnlocked("personalizacao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("layout_panels")}
                      title="LAYOUT PAINÉIS"
                      icon="layout"
                      color="#3b4cff"
                      description="Configurar visual dos painéis de controle e cliente."
                      locked={!isModuleUnlocked("personalizacao")}
                    />
                    <AdminCard
                      onClick={handleCardClick("layout_preset")}
                      title="BANCO DE LAYOUTS"
                      icon="swatches"
                      color="#3b4cff"
                      description="Design System oficial atual e relatório para exportação."
                      locked={!isModuleUnlocked("personalizacao")}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* VISUALIZAÇÃO POR COMBO: PRESENÇA */}
            {adminCategory === "presenca" && (
            <div>
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                Combo Presença
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AdminCard
                  onClick={handleCardClick("homeConfig")}
                  title="INÍCIO"
                  icon="house"
                  color="#3b4cff"
                  description="Textos, avisos (eleições/manutenção/fechado) e tela inicial."
                  locked={!isModuleUnlocked("presenca")}
                />
                <AdminCard
                  onClick={handleCardClick("sobreConfig")}
                  title="SOBRE"
                  icon="info"
                  color="#3b4cff"
                  description="SEO, Imagens e Textos da página sobre."
                  locked={!isModuleUnlocked("presenca")}
                />
                <AdminCard
                  onClick={handleCardClick("galleryConfig")}
                  title="GALERIA"
                  icon="images"
                  color="#3b4cff"
                  description="Gerencie Categorias, Fotos e Mídias."
                  locked={!isModuleUnlocked("presenca")}
                />
                <AdminCard
                  onClick={handleCardClick("guidesConfig")}
                  title="GUIAS"
                  icon="article"
                  color="#3b4cff"
                  description="Publique e edite conteúdos do blog."
                  locked={!isModuleUnlocked("presenca")}
                />
                <AdminCard
                  onClick={handleCardClick("rules")}
                  title="REGRAS"
                  icon="shield-check"
                  color="#3b4cff"
                  description="Adicione ou remova regras do clube."
                  locked={!isModuleUnlocked("presenca")}
                />
                <AdminCard
                  onClick={handleCardClick("membersConfig")}
                  title="PROMOÇÕES"
                  icon="tag"
                  color="#3b4cff"
                  description="Configurar promoções vigentes, benefícios, vouchers e tags."
                  locked={!isModuleUnlocked("presenca")}
                />
                <AdminCard
                  onClick={handleCardClick("compras")}
                  title="POLÍTICA"
                  icon="ticket"
                  color="#3b4cff"
                  description="Configurar textos da página de compras e reservas."
                  locked={!isModuleUnlocked("presenca")}
                />
                <AdminCard
                  onClick={handleCardClick("termos")}
                  title="PRIVACIDADE"
                  icon="file-text"
                  color="#3b4cff"
                  description="Alterar e corrigir os textos legais."
                  locked={!isModuleUnlocked("presenca")}
                />
                <AdminCard
                  onClick={handleCardClick("exibicao")}
                  title="EXIBIÇÃO"
                  icon="eye"
                  color="#3b4cff"
                  description="Ligar ou desligar o acesso público às páginas."
                  locked={!isModuleUnlocked("presenca")}
                />
                <AdminCard
                  onClick={handleCardClick("mercadopago")}
                  title="PAGAMENTO"
                  icon="credit-card"
                  color="#3b4cff"
                  description="Configurar chaves do Mercado Pago e Taxas."
                  locked={!isModuleUnlocked("presenca")}
                />
                <AdminCard
                  onClick={handleCardClick("trackingConfig")}
                  title="VINCULAÇÕES"
                  icon="trend-up"
                  color="#3b4cff"
                  description="Google Analytics, Meta, TikTok e Catálogos XML."
                  locked={!isModuleUnlocked("presenca")}
                />
                <AdminCard
                  onClick={handleCardClick("media")}
                  title="DRIVE"
                  icon="hard-drives"
                  color="#3b4cff"
                  description="Central de links de imagens, vídeos e limpeza de mídias sem uso."
                  locked={!isModuleUnlocked("presenca")}
                />
              </div>
            </div>
            )}

            {/* VISUALIZAÇÃO POR COMBO: OPERAÇÕES */}
            {adminCategory === "operacoes" && (
            <div>
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                Combo Operações
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AdminCard
                  onClick={handleCardClick("pdv", true)}
                  title="BALCÃO PDV"
                  icon="monitor"
                  color="#3b4cff"
                  description="Controle de entrada, comandas, armários, bar e fechamentos."
                  variant="large"
                  locked={!isModuleUnlocked("operacoes")}
                />
                <AdminCard
                  onClick={handleCardClick("events")}
                  title="EVENTOS"
                  icon="calendar-blank"
                  color="#3b4cff"
                  description="Gerencie a programação do clube."
                  variant="large"
                  locked={!isModuleUnlocked("operacoes")}
                />
                <AdminCard
                  onClick={handleCardClick("bar")}
                  title="BAR"
                  icon="brandy"
                  color="#3b4cff"
                  description="Gerencie as opções de vendas do Bar."
                  variant="large"
                  locked={!isModuleUnlocked("operacoes")}
                />
                <AdminCard
                  onClick={handleCardClick("tributacaoConfig")}
                  title="TRIBUTAÇÃO"
                  icon="receipt"
                  color="#3b4cff"
                  description="Regras fiscais e exibição para todas categorias."
                  locked={!isModuleUnlocked("operacoes")}
                />
                <AdminCard
                  onClick={handleCardClick("acessos")}
                  title="ACESSOS"
                  icon="users-three"
                  color="#3b4cff"
                  description="Gerenciar logins, senhas e níveis de permissão."
                  locked={!isModuleUnlocked("operacoes")}
                />
              </div>
            </div>
            )}

            {/* VISUALIZAÇÃO POR COMBO: RETENÇÃO */}
            {adminCategory === "retencao" && (
            <div>
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                Combo Retenção
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AdminCard
                  onClick={handleCardClick("relatorios")}
                  title="RELATÓRIOS"
                  icon="chart-line-up"
                  color="#3b4cff"
                  description="Visualizações detalhadas cruzando transações e dados consolidados."
                  locked={!isModuleUnlocked("retencao")}
                />
                <AdminCard
                  onClick={handleCardClick("crm")}
                  title="CADASTROS"
                  icon="users"
                  color="#3b4cff"
                  description="Visualizar e gerenciar cadastros, tags e histórico."
                  locked={!isModuleUnlocked("retencao")}
                />
                <AdminCard
                  onClick={handleCardClick("voucherConfig")}
                  title="MENSAGENS"
                  icon="chats-circle"
                  color="#3b4cff"
                  description="WhatsApp, Voucher, Tags e Número Central."
                  locked={!isModuleUnlocked("retencao")}
                />
                <AdminCard
                  onClick={handleCardClick("emailConfig")}
                  title="AUTOMAÇÕES"
                  icon="envelope"
                  color="#3b4cff"
                  description="Edite fluxos de automações e e-mails."
                  locked={!isModuleUnlocked("retencao")}
                />
                <AdminCard
                  onClick={handleCardClick("pageBanners")}
                  title="BANNERS"
                  icon="flag"
                  color="#3b4cff"
                  description="Configure banners no topo/final das páginas."
                  locked={!isModuleUnlocked("retencao")}
                />
              </div>
            </div>
            )}

            {/* VISUALIZAÇÃO POR COMBO: EXPANSÃO */}
            {adminCategory === "expansao" && (
            <div>
              <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2">
                Combo Expansão
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <AdminCard
                  onClick={handleCardClick("interativosConfig")}
                  title="INTERATIVOS E DJS"
                  icon="users-three"
                  color="#3b4cff"
                  description="Casting de interativos/DJs e vinculação aos eventos."
                  locked={!isModuleUnlocked("expansao")}
                />
                <AdminCard
                  onClick={handleCardClick("barbeariaConfig")}
                  title="BARBEARIA"
                  icon="scissors"
                  color="#3b4cff"
                  description="Profissional, serviços, valores, horários e agendamento."
                  locked={!isModuleUnlocked("expansao")}
                />
                <AdminCard
                  onClick={handleCardClick("massageConfig")}
                  title="MASSAGEM"
                  icon="hand-heart"
                  color="#3b4cff"
                  description="Profissional, sessões, valores, horários e agendamento."
                  locked={!isModuleUnlocked("expansao")}
                />
                <AdminCard
                  onClick={handleCardClick("locationConfig")}
                  title="LOCAÇÕES"
                  icon="map-pin"
                  color="#3b4cff"
                  description="Configuração de reservas, parcerias e gravação."
                  locked={!isModuleUnlocked("expansao")}
                />
                <AdminCard
                  onClick={handleCardClick("produtos")}
                  title="LOJA"
                  icon="package"
                  color="#3b4cff"
                  description="Gerencie opções da Loja Oficial."
                  locked={!isModuleUnlocked("expansao")}
                />
                <AdminCard
                  onClick={handleCardClick("shippingConfig")}
                  title="FRETE"
                  icon="truck"
                  color="#3b4cff"
                  description="Configure Correios e Entrega no local."
                  locked={!isModuleUnlocked("expansao")}
                />
              </div>
            </div>
            )}

            {/* VISUALIZAÇÃO POR COMBO: PERSONALIZAÇÃO */}
            {adminCategory === "personalizacao" && (
              <div className="mb-16">
                <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl text-white uppercase mb-6 border-b border-white/10 pb-2 flex items-center gap-3">
                  <i className="ph ph-paint-brush"></i>
                  Combo Personalização
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <AdminCard
                    onClick={handleCardClick("layout_colors")}
                    title="PALETA DE CORES"
                    icon="palette"
                    color="#3b4cff"
                    description="Configurar paleta de cores primárias e secundárias."
                    locked={!isModuleUnlocked("personalizacao")}
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_fonts")}
                    title="FONTES E TÍTULOS"
                    icon="text-aa"
                    color="#3b4cff"
                    description="Configurar estilo das fontes do sistema."
                    locked={!isModuleUnlocked("personalizacao")}
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_buttons")}
                    title="ESTILO DE BOTÕES"
                    icon="rectangle"
                    color="#3b4cff"
                    description="Configurar formato e estilo dos botões."
                    locked={!isModuleUnlocked("personalizacao")}
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_icons")}
                    title="ESTILO DE ÍCONES"
                    icon="star"
                    color="#3b4cff"
                    description="Configurar estilo dos ícones."
                    locked={!isModuleUnlocked("personalizacao")}
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_boxes")}
                    title="ESTILO DE BOXES"
                    icon="bounding-box"
                    color="#3b4cff"
                    description="Configurar caixas de textos e cartões."
                    locked={!isModuleUnlocked("personalizacao")}
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_bg")}
                    title="ESTILO DE FUNDO"
                    icon="image-square"
                    color="#3b4cff"
                    description="Configurar fundo de tela."
                    locked={!isModuleUnlocked("personalizacao")}
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_anim")}
                    title="ESTILO DE ANIMAÇÕES"
                    icon="film-strip"
                    color="#3b4cff"
                    description="Configurar transições e animações."
                    locked={!isModuleUnlocked("personalizacao")}
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_panels")}
                    title="LAYOUT PAINÉIS"
                    icon="layout"
                    color="#3b4cff"
                    description="Configurar visual dos painéis de controle e cliente."
                    locked={!isModuleUnlocked("personalizacao")}
                  />
                  <AdminCard
                    onClick={handleCardClick("layout_preset")}
                    title="BANCO DE LAYOUTS"
                    icon="swatches"
                    color="#3b4cff"
                    description="Design System oficial atual e relatório para exportação."
                    locked={!isModuleUnlocked("personalizacao")}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Popup de Contratação após 5 segundos navegando em qualquer guia (logins fora do Suporte) */}
      {!isSuporte && !demoExpired && delayedUpgradePopup && (
        <div className="fixed inset-0 z-[999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl border border-[#3b4cff]/50 bg-[#090c14] p-7 text-center space-y-5 relative">
            <button
              type="button"
              onClick={() => setDelayedUpgradePopup(null)}
              aria-label="Fechar"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full border border-white/15 bg-black/50 text-gray-400 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <i className="ph ph-x text-base"></i>
            </button>
            <div className="w-14 h-14 mx-auto rounded-full bg-[#1c1a8f]/25 border border-[#3b4cff]/50 flex items-center justify-center">
              <i className="ph-fill ph-lock-simple text-2xl"></i>
            </div>
            <div className="space-y-1.5">
              <p className="text-[11px] uppercase tracking-widest text-[#3b4cff] font-oswald">
                Combo {delayedUpgradePopup.moduleLabel} • Modo Degustação
              </p>
              <h2 className="text-xl text-white uppercase">
                Ative o módulo {delayedUpgradePopup.title}
              </h2>
            </div>
            <p className="text-sm text-gray-300 leading-relaxed">
              Você está explorando este recurso em <strong>modo demonstrativo (somente leitura)</strong>. Para liberar gravação completa e ativar este combo no seu painel, fale com o Suporte no WhatsApp.
            </p>
            <div className="flex flex-col gap-2.5 pt-1">
              <a
                href={`https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
                  `Olá! Estou testando o módulo ${delayedUpgradePopup.title} (Combo ${delayedUpgradePopup.moduleLabel}) no Painel de Controles e gostaria de contratar para liberar o acesso completo.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-black font-extrabold text-sm uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
              >
                <i className="ph-fill ph-whatsapp-logo text-lg"></i>
                Contratar no WhatsApp do Suporte
              </a>
              <button
                type="button"
                onClick={() => setDelayedUpgradePopup(null)}
                className="w-full py-2.5 px-4 rounded-xl border border-white/15 text-gray-300 hover:text-white text-xs uppercase tracking-wider cursor-pointer"
              >
                Continuar Explorando ({demoMinutesStr}:{demoSecondsStr})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tag flutuante discreta de Modo Degustação (Somente Leitura) posicionada ao lado do botão de cookie */}
      {!isSuporte && (
        <div
          className="fixed bottom-4 left-16 z-40 max-w-[calc(100vw-5rem)] rounded-full border border-[#3b4cff]/50 bg-[#090c14]/95 backdrop-blur-md px-3.5 py-2 shadow-lg flex items-center gap-2.5 text-[11px] text-gray-200"
          title="Modo Degustação (Somente Leitura)"
        >
          <i className="ph-fill ph-lock-simple text-[#3b4cff] text-sm shrink-0"></i>
          <span className="truncate font-oswald uppercase tracking-wider text-white">
            Modo Degustação <span className="hidden sm:inline text-gray-400">(Somente Leitura)</span>
          </span>
          <span className="font-mono font-bold text-[#60a5fa] shrink-0">
            {demoMinutesStr}:{demoSecondsStr}
          </span>
          <a
            href={supportWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-black font-extrabold text-[10px] uppercase tracking-wider shrink-0 transition-colors"
          >
            Contratar
          </a>
        </div>
      )}

      {/* Popup de Contratação após 5 minutos de degustação (fechável para renovar por mais 5 minutos) */}
      {!isSuporte && demoExpired && (
        <div className="fixed inset-0 z-[1000] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl border border-[#3b4cff]/50 bg-[#090c14] p-8 text-center space-y-5 relative">
            <button
              type="button"
              onClick={handleExtendDemo}
              aria-label="Fechar e continuar por mais 5 minutos"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full border border-white/15 bg-black/50 text-gray-400 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <i className="ph ph-x text-base"></i>
            </button>
            <div className="w-16 h-16 mx-auto rounded-full bg-[#1c1a8f]/25 border border-[#3b4cff]/50 flex items-center justify-center">
              <i className="ph-fill ph-lock-simple text-3xl"></i>
            </div>
            <h2 className="text-2xl text-white uppercase">Tempo de Degustação Encerrado</h2>
            <p className="text-sm text-gray-300 leading-relaxed">
              Seu período demonstrativo de <strong>5 minutos</strong> chegou ao fim. Para liberar o acesso completo com gravação de dados e ativar os módulos do painel, fale com o Suporte no WhatsApp ou feche para continuar explorando por mais 5 minutos.
            </p>
            <div className="flex flex-col gap-3 pt-2">
              <a
                href={supportWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-black font-extrabold text-sm uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
              >
                <i className="ph-fill ph-whatsapp-logo text-lg"></i>
                Contratar no WhatsApp do Suporte
              </a>
              <button
                type="button"
                onClick={handleExtendDemo}
                className="w-full py-2.5 px-4 rounded-xl border border-[#3b4cff]/40 bg-[#1c1a8f]/15 hover:bg-[#1c1a8f]/30 text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
              >
                Fechar e continuar por mais 5 minutos
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2 px-4 text-gray-500 hover:text-gray-300 text-[11px] uppercase tracking-wider cursor-pointer"
              >
                Sair do Painel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminCard({
  title,
  icon,
  color,
  description,
  onClick,
  href,
  variant = "compact",
  inactive = false,
  locked = false
}: {
  title: string;
  icon: string;
  color: string;
  description: string;
  onClick?: () => void;
  href?: string;
  variant?: "large" | "compact";
  inactive?: boolean;
  locked?: boolean;
}) {
  const isLarge = variant === "large";

  const content = (
    <>
      {locked && (
        <span
          className="absolute top-3 right-3 w-7 h-7 rounded-full bg-[#1c1a8f]/30 border border-[#3b4cff]/55 text-white flex items-center justify-center z-10"
          title="Acesso restrito (modo degustação somente leitura)"
        >
          <i className="ph-fill ph-lock-simple text-sm"></i>
        </span>
      )}
      <div
        className={`${isLarge ? 'w-16 h-16 rounded-full' : 'w-12 h-12 rounded-lg'} ${inactive ? 'bg-gray-800 text-gray-500' : 'bg-[#1c1a8f]/20 border border-[#3b4cff]/30 group-hover:border-[#3b4cff]/70'} flex items-center justify-center shrink-0 transition-colors`}
      >
        <i className={`ph ph-${icon} ${isLarge ? 'text-3xl' : 'text-2xl'}`}></i>
      </div>
      <div className={isLarge ? "text-center" : "pr-6"}>
        <h3 className={`font-extrabold uppercase tracking-tight transition-colors ${inactive ? 'text-gray-500' : 'text-[#3b4cff] group-hover:text-white'} ${isLarge ? 'text-lg md:text-xl mb-2' : 'text-lg mb-1'}`}>
          {title}
        </h3>
        <p className={`font-barlow text-sm leading-tight ${inactive ? 'text-gray-600' : 'text-gray-400'}`}>
          {description}
        </p>
      </div>
    </>
  );

  const className = `relative rounded-xl border p-4 md:p-6 flex transition-all cursor-pointer group h-full select-none touch-manipulation active:scale-[0.98] ${
    inactive
      ? "bg-gray-950/20 border-gray-900 opacity-40 grayscale pointer-events-auto"
      : `bg-[#090c14] border-[#3b4cff]/25 hover:border-[#3b4cff]/70 hover:bg-[#0d1220] hover:-translate-y-0.5`
  } ${
    isLarge ? "flex-col items-center justify-center gap-4" : "items-start gap-4"
  }`;

  if (href && !inactive) {
    return (
      <a href={href} className={className}>
        {content}
      </a>
    );
  }

  return (
    <div onClick={onClick} className={className}>
      {content}
    </div>
  );
}
