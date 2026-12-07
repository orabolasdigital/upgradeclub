import React, { useState, useEffect } from "react";
import {
  onAuthStateChanged,
  signOut
} from "firebase/auth";
import { auth, db } from "../lib/firebase";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { useWhatsApp } from "../hooks/useWhatsApp";
import { addOrUpdateCRMContact, calculateAndSyncPoints, checkStrictContactDuplicate } from "../utils/crm";
import { getActiveReplayVip, isReplayUsableToday, getOfficialPromotions } from "../utils/promocoes";
import { Button } from "../components/ui/Button";
import { Input, Select } from "../components/ui/Input";
import { Tabs } from "../components/ui/Tabs";
import { Modal } from "../components/ui/Modal";
import { Table, Thead, Tbody, Tr, Th, Td } from "../components/ui/Table";
import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { SEO } from "../components/seo/SEO";
import { 
  validateName, 
  validateSobrenome, 
  validatePhone, 
  validateEmail, 
  isBlockedEmail,
  validateCPF, 
  formatPhone, 
  formatCPF,
  formatName
} from "../lib/validations";

export function ClientDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const { config: wppConfig } = useWhatsApp();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    | "profile"
    | "tickets"
    | "loyalty"
    | "purchases"
    | "reservations"
    | "consumption"
  >("loyalty");

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginCpf, setLoginCpf] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Form de Novo Cadastro
  const [regNome, setRegNome] = useState("");
  const [regSobrenome, setRegSobrenome] = useState("");
  const [regWhatsapp, setRegWhatsapp] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regCpf, setRegCpf] = useState("");
  const [regErrors, setRegErrors] = useState<any>({});
  const [vipEvents, setVipEvents] = useState<any[]>([]);
  const [realTickets, setRealTickets] = useState<any[]>([]);
  const [realProductPurchases, setRealProductPurchases] = useState<any[]>([]);
  const [allEvents, setAllEvents] = useState<any[]>([]);
  const [promocoes, setPromocoes] = useState<any[]>([]);
  const [recommendedEvents, setRecommendedEvents] = useState<any[]>([]);
  const [realReservations, setRealReservations] = useState<any[]>([]);
  const [realConsumption, setRealConsumption] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [crmContact, setCrmContact] = useState<any>(null);

  const [profileData, setProfileData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    whatsapp: "",
    cpf: "",
    address: "",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "",
    zipCode: "",
    cardNumber: "",
    cardExpiry: "",
    cardCvv: "",
    newsletter: true,
    points: 0,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user && profileData.firstName) {
      const cleanFirstName = (profileData.firstName || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
      const cleanLastName = (profileData.lastName || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
      const friendlyName = `${cleanFirstName}${cleanLastName}` || "cliente";
      const targetPath = `/membros/${friendlyName}`;
      if (location.pathname !== targetPath) {
        navigate(targetPath, { replace: true });
      }
    }
  }, [user, profileData.firstName, profileData.lastName, location.pathname, navigate]);

  useEffect(() => {
    document.title = "Painel de Membros | Upgrade Club";
  }, []);

  const fetchUserHistory = async (emailStr: string, userCpf?: string, userPhone?: string) => {
    if (!emailStr && !userCpf && !userPhone) return;
    setLoadingHistory(true);
    try {
      const cleanEmail = (emailStr || "").toLowerCase().trim();
      const cleanCpf = (userCpf || "").replace(/\D/g, "");
      const cleanPhone = (userPhone || "").replace(/\D/g, "");

      // Multi-field query for tickets (compras + orders)
      const ticketQueries: any[] = [];
      if (cleanEmail) {
        ticketQueries.push(query(collection(db, "compras"), where("email", "==", cleanEmail)));
        ticketQueries.push(query(collection(db, "compras"), where("clienteEmail", "==", cleanEmail)));
        ticketQueries.push(query(collection(db, "compras"), where("customerDetails.email", "==", cleanEmail)));
        ticketQueries.push(query(collection(db, "orders"), where("customerDetails.email", "==", cleanEmail)));
        ticketQueries.push(query(collection(db, "orders"), where("email", "==", cleanEmail)));
      }
      if (cleanCpf && cleanCpf.length >= 11) {
        ticketQueries.push(query(collection(db, "compras"), where("clienteCpf", "==", cleanCpf)));
        ticketQueries.push(query(collection(db, "compras"), where("customerDetails.document", "==", cleanCpf)));
        ticketQueries.push(query(collection(db, "orders"), where("customerDetails.document", "==", cleanCpf)));
      }
      if (cleanPhone && cleanPhone.length >= 8) {
        ticketQueries.push(query(collection(db, "compras"), where("whatsapp", "==", cleanPhone)));
        ticketQueries.push(query(collection(db, "compras"), where("clienteWhatsapp", "==", cleanPhone)));
      }

      const ticketSnaps = await Promise.all(ticketQueries.map(q => getDocs(q).catch(() => ({ docs: [] }))));
      const ticketMap = new Map<string, any>();
      
      ticketSnaps.forEach(snap => {
        (snap.docs || []).forEach((docSnap: any) => {
          const data = docSnap.data();
          
          // Segurança estrita: Garante que o documento pertence de fato ao usuário autenticado
          const docEmail = (data.email || data.clienteEmail || data.customerDetails?.email || "").toLowerCase().trim();
          const docCpf = (data.clienteCpf || data.customerDetails?.document || data.documento || data.cpf || "").replace(/\D/g, "");
          const docPhone = (data.whatsapp || data.clienteWhatsapp || data.customerDetails?.phone || data.phone || data.telefone || "").replace(/\D/g, "");

          const matchesUser = 
            (cleanEmail && docEmail === cleanEmail) ||
            (cleanCpf && cleanCpf.length >= 11 && docCpf === cleanCpf) ||
            (cleanPhone && cleanPhone.length >= 8 && docPhone.endsWith(cleanPhone.slice(-8)));

          if (!matchesUser) return;

          // Normalizar título do evento
          const titulo = data.titulo || data.eventTitle || data.ingresso?.eventoNome || data.eventoId || data.items?.title || (Array.isArray(data.items) ? data.items[0]?.title : null) || "Ingresso Site";
          // Normalizar código do voucher
          const codigoIngresso = data.codigoIngresso || data.voucherCode || data.ingresso?.codigoSite || docSnap.id;
          // Normalizar data do evento
          const eventDate = data.eventDate || data.dateStr || data.dataEvento || null;
          // Normalizar data de compra
          const dataCompra = data.dataCompra || data.createdAt || data.created_at || null;
          // Normalizar status e aprovação
          const isDocApproved = (data.statusPagamento === 'approved' || data.status === 'approved' || data.statusPagamento === 'confirmed' || data.usado === true || data.validadoNoPDV === true);
          const isDocRejected = (data.statusPagamento === 'rejected' || data.status === 'rejected' || data.statusPagamento === 'cancelled' || data.status === 'cancelled');
          const statusPagamento = isDocApproved ? 'approved' : (isDocRejected ? 'rejected' : (data.statusPagamento || data.status || 'pendente'));
          const usado = data.usado === true || data.validadoNoPDV === true || data.status === 'usado';
          
          // Chave única para desduplicação (código do voucher ou orderId)
          const dedupKey = (codigoIngresso && codigoIngresso !== docSnap.id) 
            ? codigoIngresso.trim().toUpperCase() 
            : (data.orderId || docSnap.id);

          if (ticketMap.has(dedupKey)) {
            const existing = ticketMap.get(dedupKey);
            const existingApproved = (existing.statusPagamento === 'approved' || existing.status === 'approved' || existing.statusPagamento === 'confirmed' || existing.usado === true || existing.validadoNoPDV === true);
            
            const finalApproved = existingApproved || isDocApproved;
            const finalUsado = existing.usado || usado;
            const finalStatusPagamento = finalApproved ? 'approved' : (isDocRejected ? 'rejected' : (existing.statusPagamento || statusPagamento));
            const finalStatus = finalApproved ? 'approved' : (isDocRejected ? 'rejected' : (existing.status || data.status || statusPagamento));

            ticketMap.set(dedupKey, {
              ...existing,
              ...(isDocApproved ? data : {}),
              id: isDocApproved ? docSnap.id : existing.id,
              titulo: (existing.titulo && existing.titulo !== "Ingresso Site") ? existing.titulo : titulo,
              codigoIngresso: existing.codigoIngresso || codigoIngresso,
              eventDate: isDocApproved ? (eventDate || existing.eventDate) : (existing.eventDate || eventDate),
              dataCompra: isDocApproved ? (dataCompra || existing.dataCompra) : (existing.dataCompra || dataCompra),
              statusPagamento: finalStatusPagamento,
              status: finalStatus,
              usado: finalUsado,
              clienteNome: existing.clienteNome || data.clienteNome || '',
              whatsapp: existing.whatsapp || data.whatsapp || data.clienteWhatsapp || '',
              email: existing.email || data.email || data.clienteEmail || ''
            });
          } else {
            ticketMap.set(dedupKey, { 
              id: docSnap.id, 
              ...data, 
              titulo, 
              codigoIngresso, 
              eventDate,
              dataCompra,
              statusPagamento: isDocApproved ? 'approved' : statusPagamento,
              status: isDocApproved ? 'approved' : (data.status || statusPagamento),
              usado
            });
          }
        });
      });

      // Filtrar apenas compras aprovadas ou já utilizadas (ignora tentativas rejeitadas isoladas)
      let ticketsList = Array.from(ticketMap.values()).filter(t => 
        t.statusPagamento === 'approved' || t.status === 'approved' || t.statusPagamento === 'confirmed' || t.usado === true
      );

      // Ordenar: Ingressos ativos primeiro, depois por data do evento mais recente
      ticketsList.sort((a, b) => {
        if (!a.usado && b.usado) return -1;
        if (a.usado && !b.usado) return 1;
        const dateA = a.dataCompra ? new Date(a.dataCompra).getTime() : 0;
        const dateB = b.dataCompra ? new Date(b.dataCompra).getTime() : 0;
        return dateB - dateA;
      });

      setRealTickets(ticketsList);

      // Fetch Real Product Purchases (orders_store)
      const productQueries: any[] = [];
      if (cleanEmail) {
        productQueries.push(query(collection(db, "orders_store"), where("customerDetails.email", "==", cleanEmail)));
        productQueries.push(query(collection(db, "orders_store"), where("email", "==", cleanEmail)));
      }
      if (cleanCpf && cleanCpf.length >= 11) {
        productQueries.push(query(collection(db, "orders_store"), where("customerDetails.document", "==", cleanCpf)));
      }
      const productSnaps = await Promise.all(productQueries.map(q => getDocs(q).catch(() => ({ docs: [] }))));
      const productMap = new Map<string, any>();
      productSnaps.forEach(snap => {
        (snap.docs || []).forEach((docSnap: any) => {
          productMap.set(docSnap.id, { id: docSnap.id, ...docSnap.data() });
        });
      });
      setRealProductPurchases(Array.from(productMap.values()));

      // Fetch Real Reservations from leads
      const reservationQueries: any[] = [];
      if (cleanEmail) {
        reservationQueries.push(query(collection(db, "leads"), where("email", "==", cleanEmail)));
      }
      if (cleanCpf && cleanCpf.length >= 11) {
        reservationQueries.push(query(collection(db, "leads"), where("cpf", "==", cleanCpf)));
      }
      const reservationSnaps = await Promise.all(reservationQueries.map(q => getDocs(q).catch(() => ({ docs: [] }))));
      const reservationMap = new Map<string, any>();
      reservationSnaps.forEach(snap => {
        (snap.docs || []).forEach((docSnap: any) => {
          const l = docSnap.data();
          if (l.origin && l.origin.toLowerCase().includes("reserva")) {
            reservationMap.set(docSnap.id, { id: docSnap.id, ...l });
          }
        });
      });
      setRealReservations(Array.from(reservationMap.values()));

      // Fetch Real Consumption from comandas
      const comandaQueries: any[] = [];
      if (cleanEmail) {
        comandaQueries.push(query(collection(db, "comandas"), where("clienteEmail", "==", cleanEmail)));
        comandaQueries.push(query(collection(db, "comandas"), where("email", "==", cleanEmail)));
      }
      if (cleanCpf && cleanCpf.length >= 11) {
        comandaQueries.push(query(collection(db, "comandas"), where("clienteCpf", "==", cleanCpf)));
      }
      const comandaSnaps = await Promise.all(comandaQueries.map(q => getDocs(q).catch(() => ({ docs: [] }))));
      const comandaMap = new Map<string, any>();
      comandaSnaps.forEach(snap => {
        (snap.docs || []).forEach((docSnap: any) => comandaMap.set(docSnap.id, { id: docSnap.id, ...docSnap.data() }));
      });
      setRealConsumption(Array.from(comandaMap.values()));

      // Sincronização em tempo real com o CRM contatos
      let crmData: any = null;
      let snapCrm: any = { empty: true, docs: [] };
      if (cleanEmail) {
        snapCrm = await getDocs(query(collection(db, "crm_contatos"), where("email", "==", cleanEmail), limit(1))).catch(() => ({ empty: true, docs: [] }));
      }
      if (snapCrm.empty && cleanCpf && cleanCpf.length >= 11) {
        snapCrm = await getDocs(query(collection(db, "crm_contatos"), where("documento", "==", cleanCpf), limit(1))).catch(() => ({ empty: true, docs: [] }));
      }
      if (!snapCrm.empty) {
        const crmDoc = snapCrm.docs[0];
        crmData = { id: crmDoc.id, ...crmDoc.data() };
        
        // Ensure they get the 'MEMBRO' tag because they logged in to the client dashboard
        if (!crmData.tags) crmData.tags = [];
        if (!crmData.tags.includes('MEMBRO')) {
          const updatedTags = [...crmData.tags, 'MEMBRO'];
          if (auth.currentUser?.emailVerified) {
            await updateDoc(doc(db, "crm_contatos", crmDoc.id), { tags: updatedTags }).catch(() => {});
          }
          crmData.tags = updatedTags;
        }
      } else {
        try {
          const names = (profileData.firstName ? `${profileData.firstName} ${profileData.lastName}` : emailStr.split("@")[0]).split(" ");
          const contactObj = {
            nome: names[0] || "",
            sobrenome: names.slice(1).join(" ") || "",
            email: emailStr.toLowerCase().trim(),
            whatsapp: profileData.whatsapp || "",
            tags: ['MEMBRO'],
            status: 'Ativo'
          };
          const created = await addOrUpdateCRMContact(contactObj, 'Membro', 'Cadastro automático de contato via Área de Clientes');
          if (created) {
            crmData = created;
          }
        } catch (crmErr: any) {
          console.error("Erro ao sincronizar contato automático no CRM:", crmErr);
        }
      }

      // Cálculo dinâmico do saldo de pontos com regras oficiais unificadas:
      const finalPoints = await calculateAndSyncPoints(
        emailStr,
        crmData?.whatsapp || profileData?.whatsapp,
        crmData?.nome || profileData?.firstName
      );

      if (crmData) {
        crmData.points = finalPoints;
      }

      if (user && auth.currentUser?.emailVerified && user.uid === auth.currentUser.uid) {
        const userRef = doc(db, "users", user.uid);
        await updateDoc(userRef, { points: finalPoints }).catch(e => console.error(e));
      }

      setCrmContact(crmData);

      // Enriquecer profileData com dados completos encontrados em CRM e compras
      let foundStreet = "";
      let foundNumber = "";
      let foundComplement = "";
      let foundNeighborhood = "";
      let foundCity = "";
      let foundState = "";
      let foundZipCode = "";
      let foundCardNumber = "";
      let foundCardExpiry = "";

      Array.from(productMap.values()).forEach((order: any) => {
        const del = order.delivery || order.shippingAddress || {};
        if (del.street && !foundStreet) foundStreet = del.street;
        if (del.number && !foundNumber) foundNumber = del.number;
        if (del.complement && !foundComplement) foundComplement = del.complement;
        if (del.neighborhood && !foundNeighborhood) foundNeighborhood = del.neighborhood;
        if (del.city && !foundCity) foundCity = del.city;
        if (del.state && !foundState) foundState = del.state;
        if (del.zipCode && !foundZipCode) foundZipCode = del.zipCode;

        if (order.cardNumber && !foundCardNumber) foundCardNumber = order.cardNumber;
        if (order.cardExpiry && !foundCardExpiry) foundCardExpiry = order.cardExpiry;
      });

      if (crmData) {
        if ((crmData.rua || crmData.street) && !foundStreet) foundStreet = crmData.rua || crmData.street;
        if ((crmData.numero || crmData.number) && !foundNumber) foundNumber = crmData.numero || crmData.number;
        if ((crmData.complemento || crmData.complement) && !foundComplement) foundComplement = crmData.complemento || crmData.complement;
        if ((crmData.bairro || crmData.neighborhood) && !foundNeighborhood) foundNeighborhood = crmData.bairro || crmData.neighborhood;
        if ((crmData.cidade || crmData.city) && !foundCity) foundCity = crmData.cidade || crmData.city;
        if ((crmData.estado || crmData.state) && !foundState) foundState = crmData.estado || crmData.state;
        if ((crmData.cep || crmData.zipCode) && !foundZipCode) foundZipCode = crmData.cep || crmData.zipCode;
      }

      setProfileData(prev => ({
        ...prev,
        firstName: prev.firstName || crmData?.nome || "",
        lastName: prev.lastName || crmData?.sobrenome || "",
        whatsapp: prev.whatsapp || crmData?.whatsapp || "",
        cpf: prev.cpf || crmData?.documento || crmData?.cpf || "",
        email: cleanEmail || prev.email || "",
        street: prev.street || foundStreet || "",
        number: prev.number || foundNumber || "",
        complement: prev.complement || foundComplement || "",
        neighborhood: prev.neighborhood || foundNeighborhood || "",
        city: prev.city || foundCity || "",
        state: prev.state || foundState || "",
        zipCode: prev.zipCode || foundZipCode || "",
        cardNumber: prev.cardNumber || foundCardNumber || "",
        cardExpiry: prev.cardExpiry || foundCardExpiry || "",
      }));

      // Fetch promocoes ativas
      const qPromos = query(collection(db, "promocoes"), where("status", "==", "Ativa"));
      const snapPromos = await getDocs(qPromos);
      const fetchedPromos = snapPromos.docs.map(d => ({ id: d.id, ...d.data() }));
      if (fetchedPromos.length > 0) {
         setPromocoes(fetchedPromos);
      } else {
         setPromocoes([
            {
               id: 'promo_junte_ganhe',
               nome: 'Junte e Ganhe',
               tipo: 'Pontos',
               descricao: 'Acumule pontos em suas compras no Upgrade Club. Ao atingir 100 pontos você recebe automaticamente um voucher para utilizar em qualquer evento de sábado.',
               regras: { pontosResgate: 100 },
               beneficio: { tipo: 'Ingresso VIP', diasValidos: ['Sábados'] }
            },
            {
               id: 'promo_vip_semanal',
               nome: 'VIP Semanal',
               tipo: 'Recorrencia',
               descricao: 'Venha 2 vezes na mesma semana e ganhe a 3ª entrada VIP.',
               regras: { entradasNecessarias: 2 },
               beneficio: { tipo: 'Ingresso VIP', diasValidos: ['Qualquer dia'] }
            }
         ]);
      }

    } catch (err: any) {
      console.error("Erro ao carregar histórico do cliente:", err);
    }
    setLoadingHistory(false);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser?.email && isBlockedEmail(currentUser.email)) {
        await signOut(auth).catch(() => {});
        window.localStorage.removeItem("rg_member_auth");
        setUser(null);
        setLoginError("Acesso bloqueado para este e-mail.");
        setLoading(false);
        return;
      }
      setUser(currentUser);
      if (currentUser) {
        // Fetch user data from Firestore
        const userRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          setProfileData((prev) => ({ 
            ...prev, 
            email: currentUser.email || userSnap.data().email || "", 
            ...userSnap.data() 
          }));
        } else {
          // First time login
          const names = (currentUser.displayName || "").split(" ");
          const newProfile = {
            firstName: names[0] || "",
            lastName: names.slice(1).join(" ") || "",
            email: currentUser.email || "",
            whatsapp: "",
            cpf: "",
            address: "",
            photoData: "",
            cardNumber: "",
            cardExpiry: "",
            cardCvv: "",
            newsletter: true,
            points: 0,
            createdAt: Date.now(),
          };
          await setDoc(userRef, newProfile);
          setProfileData((prev) => ({ ...prev, ...newProfile }));
        }
        // Extract CPF/WhatsApp from fetched profile data (not stale React state)
        const fetchedProfile = userSnap.exists() ? userSnap.data() : {};
        let userCpf = fetchedProfile.cpf || fetchedProfile.documento || '';
        let userWhatsapp = fetchedProfile.whatsapp || fetchedProfile.phone || '';
        let userFirstName = fetchedProfile.firstName || '';
        let userLastName = fetchedProfile.lastName || '';

        // Se o perfil users não tem dados completos, buscar do CRM e compras
        const cleanEmail = (currentUser.email || '').toLowerCase().trim();
        if (cleanEmail && (!userFirstName || !userWhatsapp || !userCpf)) {
          try {
            // 1. Buscar no crm_contatos
            const crmQ = query(collection(db, "crm_contatos"), where("email", "==", cleanEmail), limit(1));
            const crmSnap = await getDocs(crmQ).catch(() => ({ empty: true, docs: [] }));
            if (!crmSnap.empty) {
              const crmData = crmSnap.docs[0].data();
              if (!userFirstName) userFirstName = crmData.nome || '';
              if (!userLastName) userLastName = crmData.sobrenome || '';
              if (!userWhatsapp) userWhatsapp = crmData.whatsapp || '';
              if (!userCpf) userCpf = (crmData.documento || '').replace(/\D/g, '');
            }

            // 2. Se ainda faltam dados, buscar nas compras
            if (!userFirstName || !userWhatsapp || !userCpf) {
              const comprasQ = query(collection(db, "compras"), where("email", "==", cleanEmail), limit(1));
              const comprasSnap = await getDocs(comprasQ).catch(() => ({ empty: true, docs: [] }));
              let compraData: any = null;
              if (!comprasSnap.empty) {
                compraData = comprasSnap.docs[0].data();
              } else {
                const comprasQ2 = query(collection(db, "compras"), where("clienteEmail", "==", cleanEmail), limit(1));
                const comprasSnap2 = await getDocs(comprasQ2).catch(() => ({ empty: true, docs: [] }));
                if (!comprasSnap2.empty) compraData = comprasSnap2.docs[0].data();
              }
              if (compraData) {
                const nomeCompleto = compraData.clienteNome || '';
                if (!userFirstName) userFirstName = compraData.customerDetails?.firstName || nomeCompleto.split(' ')[0] || '';
                if (!userLastName) userLastName = compraData.customerDetails?.lastName || nomeCompleto.split(' ').slice(1).join(' ') || '';
                if (!userWhatsapp) userWhatsapp = compraData.whatsapp || compraData.clienteWhatsapp || compraData.customerDetails?.phone || '';
                if (!userCpf) userCpf = (compraData.clienteCpf || compraData.customerDetails?.document || '').replace(/\D/g, '');
              }
            }

            // 3. Se ainda faltam dados, buscar nos orders
            if (!userFirstName || !userWhatsapp || !userCpf) {
              const ordersQ = query(collection(db, "orders"), where("customerDetails.email", "==", cleanEmail), limit(1));
              const ordersSnap = await getDocs(ordersQ).catch(() => ({ empty: true, docs: [] }));
              if (!ordersSnap.empty) {
                const orderData = ordersSnap.docs[0].data();
                if (!userFirstName) userFirstName = orderData.customerDetails?.firstName || '';
                if (!userLastName) userLastName = orderData.customerDetails?.lastName || '';
                if (!userWhatsapp) userWhatsapp = orderData.customerDetails?.phone || '';
                if (!userCpf) userCpf = (orderData.customerDetails?.document || '').replace(/\D/g, '');
              }
            }

            // Atualizar o profileData com os dados encontrados
            setProfileData((prev) => ({
              ...prev,
              firstName: prev.firstName || userFirstName,
              lastName: prev.lastName || userLastName,
              whatsapp: prev.whatsapp || userWhatsapp,
              cpf: prev.cpf || userCpf,
              email: cleanEmail
            }));

            // Salvar os dados complementados na coleção users para próximas visitas
            if (userFirstName || userWhatsapp || userCpf) {
              const updates: any = {};
              if (userFirstName && !fetchedProfile.firstName) updates.firstName = userFirstName;
              if (userLastName && !fetchedProfile.lastName) updates.lastName = userLastName;
              if (userWhatsapp && !fetchedProfile.whatsapp) updates.whatsapp = userWhatsapp;
              if (userCpf && !fetchedProfile.cpf) updates.cpf = userCpf;
              if (Object.keys(updates).length > 0) {
                const userRef2 = doc(db, "users", currentUser.uid);
                await updateDoc(userRef2, updates).catch(() => {});
              }
            }
          } catch (enrichErr) {
            console.error("[PROFILE ENRICH ERROR]", enrichErr);
          }
        }

        if (currentUser.email) {
          fetchUserHistory(currentUser.email, userCpf, userWhatsapp);
        } else if (fetchedProfile.email) {
          fetchUserHistory(fetchedProfile.email, userCpf, userWhatsapp);
        }
      } else {
        const savedAuth = window.localStorage.getItem("rg_member_auth");
        if (savedAuth) {
          try {
            const parsed = JSON.parse(savedAuth);
            if (parsed.email && !isBlockedEmail(parsed.email)) {
              const memberUser = {
                uid: 'member_' + parsed.email.replace(/[^a-z0-9]/g, '_'),
                email: parsed.email,
                displayName: parsed.displayName || parsed.email.split('@')[0],
                isCustomAuth: true
              };
              setUser(memberUser);
              fetchUserHistory(parsed.email, parsed.cpf, parsed.whatsapp);
            } else {
              window.localStorage.removeItem("rg_member_auth");
              setUser(null);
            }
          } catch(e) {
            setUser(null);
          }
        } else {
          setUser(null);
        }
      }
      setLoading(false);
    });

    // Fetch upcoming events for VIP selection (only Saturdays or generally 4 upcoming)
    const fetchEvents = async () => {
      try {
        const q = query(collection(db, "events"));
        const snap = await getDocs(q);
        const allEvts = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as any);
        setAllEvents(allEvts);
        
        const getVipSaturdays = (eventsList: any[]) => {
          const pad = (n: number) => n.toString().padStart(2, '0');
          const monthsLocale = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
          const vips: any[] = [];
          
          const referenceDate = new Date();
          referenceDate.setHours(12, 0, 0, 0); // avoid timezone shifts
          
          let current = new Date(referenceDate);
          
          const day = current.getDay();
          // Adjust to upcoming Saturday (getDay === 6)
          if (day !== 6) {
            current.setDate(current.getDate() + (6 - day));
          }
          
          for (let i = 0; i < 5; i++) {
            const satDate = new Date(current);
            const year = satDate.getFullYear();
            const month = satDate.getMonth();
            const dateNum = satDate.getDate();
            
            const filterDate = `${year}-${pad(month+1)}-${pad(dateNum)}`;
            const dayOfWeek = "6";
            const weekOfMonth = Math.ceil(dateNum / 7).toString();
            
            // PRIORITY 1: Special event
            let selected = eventsList.find((e: any) => e.frequencyType === 'especial' && e.specificDate === filterDate);
            
            // PRIORITY 2: Selected dates
            if (!selected) {
              selected = eventsList.find((e: any) => {
                if (Array.isArray(e.selectedDates) && e.selectedDates.length > 0) {
                  return e.selectedDates.includes(filterDate);
                }
                return false;
              });
            }
            
            // PRIORITY 3: Monthly recurrent
            if (!selected) {
              selected = eventsList.find((e: any) => {
                if (e.frequencyType !== 'mensal') return false;
                if (Array.isArray(e.selectedDates) && e.selectedDates.length > 0) return false;
                if (e.dayOfWeek !== dayOfWeek) return false;
                return Array.isArray(e.weekOfMonth) ? e.weekOfMonth.includes(weekOfMonth) : e.weekOfMonth === weekOfMonth;
              });
            }
            
            // PRIORITY 4: Weekly recurrent
            if (!selected) {
              selected = eventsList.find((e: any) => {
                if (e.frequencyType !== 'semanal') return false;
                if (Array.isArray(e.selectedDates) && e.selectedDates.length > 0) return false;
                return e.dayOfWeek === dayOfWeek;
              });
            }
            
            const eventTitle = selected ? selected.title : "Festa de Sábado";
            const themeEmoji = selected ? (selected.emoji || "🔥") : "🔥";
            
            vips.push({
              id: selected ? selected.id : `sat-${filterDate}`,
              title: eventTitle,
              emoji: themeEmoji,
              date: filterDate,
              formattedDate: `${pad(dateNum)}/${pad(month+1)} - ${monthsLocale[month]}`,
              originalEvent: selected
            });
            
            current.setDate(current.getDate() + 7);
          }
          return vips;
        };

        const saturdays = getVipSaturdays(allEvts);
        setVipEvents(saturdays);
        console.log(`Buscados 5 Sábados consecutivos com temas mapeados do banco de eventos.`);
      } catch (err) {
        console.error("Erro ao buscar sábados da agenda:", err);
      }
    };
    fetchEvents();

    return unsub;
  }, []); // this was the end of the huge useEffect, adding the missing dependencies.

  useEffect(() => {
    if (loadingHistory || allEvents.length === 0) return;

    // Build user attendance history
    const attendedEventCounts: Record<string, number> = {};
    const attendedTags = new Set<string>();
    const attendedCategories = new Set<string>();

    // Analyze tickets
    realTickets.forEach((t: any) => {
      const eId = t.eventId || t.event || "";
      if (eId) {
        attendedEventCounts[eId] = (attendedEventCounts[eId] || 0) + 1;
      }
      if (t.tags && Array.isArray(t.tags)) {
        t.tags.forEach((tag: string) => attendedTags.add(tag));
      }
      if (t.category) attendedCategories.add(t.category);
    });

    // Analyze consumption/comandas
    realConsumption.forEach((c: any) => {
      const eId = c.eventId || c.festa || "";
      if (eId) {
        attendedEventCounts[eId] = (attendedEventCounts[eId] || 0) + 1;
      }
      if (c.tags && Array.isArray(c.tags)) {
        c.tags.forEach((tag: string) => attendedTags.add(tag));
      }
    });

    // Find if any event has > 3 visits
    const frequentEventIds = Object.keys(attendedEventCounts).filter(
      (eId) => attendedEventCounts[eId] > 3
    );

    let recommendations: any[] = [];

    if (frequentEventIds.length > 0) {
      // Recommend those frequent events if they are active/upcoming
      frequentEventIds.forEach((eId) => {
        const found = allEvents.find((e) => e.id === eId || e.title === eId);
        if (found) {
          recommendations.push({
            ...found,
            reason: "Você frequenta bastante este evento!"
          });
        }
      });
    }

    // Also recommend by tags / category correlation
    if (attendedTags.size > 0 || attendedCategories.size > 0) {
      const correlated = allEvents.filter((e) => {
        // Exclude already recommended
        if (recommendations.some((r) => r.id === e.id)) return false;
        
        // Check tag intersection
        const hasTagMatch = e.tags && Array.isArray(e.tags) && e.tags.some((t: string) => attendedTags.has(t));
        const hasCategoryMatch = e.category && attendedCategories.has(e.category);
        
        return hasTagMatch || hasCategoryMatch;
      });

      correlated.forEach((e) => {
        if (recommendations.length < 3) {
          recommendations.push({
            ...e,
            reason: "Com base no seu estilo de evento favorito"
          });
        }
      });
    }

    // Fallback: If not enough recommendations, fill with active/upcoming events
    if (recommendations.length < 3) {
      const upcoming = allEvents
        .filter((e) => !recommendations.some((r) => r.id === e.id))
        .slice(0, 3 - recommendations.length);

      upcoming.forEach((e) => {
        recommendations.push({
          ...e,
          reason: "Próximos eventos em destaque"
        });
      });
    }

    setRecommendedEvents(recommendations.slice(0, 3));
  }, [realTickets, realConsumption, allEvents, loadingHistory]);

  const handleEmailCpfLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    if (!loginEmail.trim() || !loginCpf.trim()) {
      setLoginError("Por favor, preencha o e-mail e a senha (CPF).");
      return;
    }

    const cleanEmail = loginEmail.trim().toLowerCase();
    const cleanCpf = loginCpf.replace(/\D/g, "");

    if (isBlockedEmail(cleanEmail)) {
      setLoginError("Acesso bloqueado para este e-mail. Por favor, entre em contato com a administração.");
      return;
    }

    if (cleanCpf.length < 5) {
      setLoginError("Digite os números do seu CPF como senha.");
      return;
    }

    setLoginLoading(true);

    try {
      // 1. Procurar no CRM Contatos primeiro (por email ou CPF)
      let snapCrm = await getDocs(query(collection(db, "crm_contatos"), where("email", "==", cleanEmail), limit(1))).catch(() => ({ empty: true, docs: [] }));
      if (snapCrm.empty && cleanCpf) {
        snapCrm = await getDocs(query(collection(db, "crm_contatos"), where("documento", "==", cleanCpf), limit(1))).catch(() => ({ empty: true, docs: [] }));
      }

      let matchedDoc: any = null;
      let matchedCrmId: string | null = null;

      if (!snapCrm.empty) {
        matchedCrmId = snapCrm.docs[0].id;
        matchedDoc = snapCrm.docs[0].data();
      } else {
        // 2. Procurar na coleção leads
        const leadsQueries = [
          query(collection(db, "leads"), where("email", "==", cleanEmail), limit(1))
        ];
        if (cleanCpf) {
          leadsQueries.push(query(collection(db, "leads"), where("cpf", "==", cleanCpf), limit(1)));
          leadsQueries.push(query(collection(db, "leads"), where("documento", "==", cleanCpf), limit(1)));
        }
        for (const qLead of leadsQueries) {
          const snapLead = await getDocs(qLead).catch(() => ({ empty: true, docs: [] }));
          if (!snapLead.empty) {
            matchedDoc = snapLead.docs[0].data();
            break;
          }
        }

        // 3. Procurar na coleção compras (por email, clienteEmail ou clienteCpf)
        if (!matchedDoc) {
          const comprasQueries = [
            query(collection(db, "compras"), where("email", "==", cleanEmail), limit(1)),
            query(collection(db, "compras"), where("clienteEmail", "==", cleanEmail), limit(1)),
            query(collection(db, "compras"), where("customerDetails.email", "==", cleanEmail), limit(1))
          ];
          if (cleanCpf) {
            comprasQueries.push(query(collection(db, "compras"), where("clienteCpf", "==", cleanCpf), limit(1)));
          }
          for (const qComp of comprasQueries) {
            const snapComp = await getDocs(qComp).catch(() => ({ empty: true, docs: [] }));
            if (!snapComp.empty) {
              matchedDoc = snapComp.docs[0].data();
              break;
            }
          }
        }

        // 4. Procurar na coleção orders se ainda não encontrou
        if (!matchedDoc) {
          const ordersQueries = [
            query(collection(db, "orders"), where("customerDetails.email", "==", cleanEmail), limit(1)),
            query(collection(db, "orders"), where("email", "==", cleanEmail), limit(1))
          ];
          if (cleanCpf) {
            ordersQueries.push(query(collection(db, "orders"), where("customerDetails.document", "==", cleanCpf), limit(1)));
          }
          for (const qOrd of ordersQueries) {
            const snapOrd = await getDocs(qOrd).catch(() => ({ empty: true, docs: [] }));
            if (!snapOrd.empty) {
              matchedDoc = snapOrd.docs[0].data();
              break;
            }
          }
        }
      }

      if (!matchedDoc) {
        setLoginError("Nenhum cadastro encontrado para este e-mail/CPF. Se ainda não possui conta, clique na aba 'NOVO CADASTRO' para se cadastrar.");
        setLoginLoading(false);
        return;
      }

      // Validar CPF
      const storedDoc = (matchedDoc.documento || matchedDoc.document || matchedDoc.cpf || matchedDoc.customerDetails?.document || "").replace(/\D/g, "");

      if (storedDoc && storedDoc !== cleanCpf) {
        setLoginError("Senha (CPF) incorreta para este e-mail. Digite o CPF cadastrado.");
        setLoginLoading(false);
        return;
      }

      // Se o CPF não estava gravado anteriormente no CRM, atualiza o documento apenas se autenticado no Firebase Auth
      if (!storedDoc && matchedCrmId && auth.currentUser?.emailVerified) {
        await updateDoc(doc(db, "crm_contatos", matchedCrmId), { documento: cleanCpf, cpf: cleanCpf }).catch(() => {});
      }

      const displayName = matchedDoc.nome 
        ? `${matchedDoc.nome} ${matchedDoc.sobrenome || ''}`.trim() 
        : (matchedDoc.name 
            ? matchedDoc.name 
            : (matchedDoc.customerDetails?.firstName 
                ? `${matchedDoc.customerDetails.firstName} ${matchedDoc.customerDetails.lastName || ''}`.trim() 
                : cleanEmail.split('@')[0]));

      const memberUser = {
        uid: 'member_' + cleanEmail.replace(/[^a-z0-9]/g, '_'),
        email: cleanEmail,
        displayName,
        isCustomAuth: true
      };

      window.localStorage.setItem("rg_member_auth", JSON.stringify({
        email: cleanEmail,
        cpf: cleanCpf,
        whatsapp: matchedDoc.whatsapp || matchedDoc.customerDetails?.phone || '',
        displayName,
        loggedAt: Date.now()
      }));

      setUser(memberUser);
      setProfileData(prev => ({
        ...prev,
        firstName: matchedDoc.nome || matchedDoc.customerDetails?.firstName || displayName.split(' ')[0] || '',
        lastName: matchedDoc.sobrenome || matchedDoc.customerDetails?.lastName || displayName.split(' ').slice(1).join(' ') || '',
        email: cleanEmail,
        whatsapp: matchedDoc.whatsapp || matchedDoc.customerDetails?.phone || prev.whatsapp || '',
        cpf: cleanCpf
      }));
      setActiveTab("loyalty");

      fetchUserHistory(cleanEmail, cleanCpf, matchedDoc.whatsapp || matchedDoc.customerDetails?.phone || '');
    } catch (err: any) {
      console.error("Erro ao realizar login por E-mail + CPF:", err);
      setLoginError("Erro de autenticação: " + (err.message || 'Falha ao conectar'));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegisterMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const errors: any = {};

    const nameValidation = validateName(regNome, 'Nome');
    if (!nameValidation.isValid) errors.nome = nameValidation.message;

    let surnameValidation = { isValid: true, message: '', formatted: regSobrenome };
    if (regSobrenome.trim()) {
      surnameValidation = validateSobrenome(regSobrenome);
      if (!surnameValidation.isValid) errors.sobrenome = surnameValidation.message;
    }

    const phoneValidation = validatePhone(regWhatsapp);
    if (!phoneValidation.isValid) errors.whatsapp = phoneValidation.message;

    const emailValidation = validateEmail(regEmail);
    if (!emailValidation.isValid) errors.email = emailValidation.message;

    const cpfValidation = validateCPF(regCpf);
    if (!cpfValidation.isValid) errors.cpf = cpfValidation.message;

    if (Object.keys(errors).length > 0) {
      setRegErrors(errors);
      return;
    }

    setRegErrors({});
    setLoginLoading(true);

    const cleanEmail = (emailValidation.formatted || regEmail).toLowerCase().trim();
    const cleanCpf = (cpfValidation.formatted || regCpf).replace(/\D/g, "");
    const cleanPhone = (phoneValidation.formatted || regWhatsapp).trim();
    const fullName = `${nameValidation.formatted} ${surnameValidation.formatted}`.trim();

    try {
      // 1. Validação estrita de não duplicidade (Email, WhatsApp e CPF) no CRM e Leads
      const dupResult = await checkStrictContactDuplicate({
        email: cleanEmail,
        whatsapp: cleanPhone,
        documento: cleanCpf
      });

      if (dupResult.hasDuplicate) {
        setLoginError(`Não é possível cadastrar: ${dupResult.reason} Se você já possui cadastro, acesse na aba 'ENTRAR' utilizando seu e-mail e CPF.`);
        setLoginLoading(false);
        return;
      }

      // 3. Salvar no CRM Contatos
      const newContactObj = {
        nome: nameValidation.formatted,
        sobrenome: surnameValidation.formatted,
        email: cleanEmail,
        whatsapp: cleanPhone,
        documento: cleanCpf,
        cpf: cleanCpf,
        tags: ['MEMBRO', 'SITE'],
        status: 'Ativo',
        createdAt: new Date().toISOString()
      };

      await addOrUpdateCRMContact(
        newContactObj,
        'Site',
        'Novo cadastro de membro realizado pelo site no Painel de Membros.'
      );

      // 4. Salvar também em leads
      const newLeadRef = doc(collection(db, "leads"));
      await setDoc(newLeadRef, {
        name: fullName,
        email: cleanEmail,
        whatsapp: cleanPhone,
        cpf: cleanCpf,
        documento: cleanCpf,
        docType: "cpf",
        tags: ['MEMBRO', 'SITE'],
        createdAt: new Date().toISOString(),
        source: 'Site'
      });

      // 5. Salvar na coleção users
      const memberUid = 'member_' + cleanEmail.replace(/[^a-z0-9]/g, '_');
      const userRef = doc(db, "users", memberUid);
      const userProfile = {
        firstName: nameValidation.formatted,
        lastName: surnameValidation.formatted,
        email: cleanEmail,
        whatsapp: cleanPhone,
        cpf: cleanCpf,
        tags: ['MEMBRO'],
        points: 0,
        createdAt: Date.now()
      };
      await setDoc(userRef, userProfile);

      // 6. Iniciar sessão do membro
      const memberUser = {
        uid: memberUid,
        email: cleanEmail,
        displayName: fullName,
        isCustomAuth: true
      };

      window.localStorage.setItem("rg_member_auth", JSON.stringify({
        email: cleanEmail,
        cpf: cleanCpf,
        whatsapp: cleanPhone,
        displayName: fullName,
        loggedAt: Date.now()
      }));

      setUser(memberUser);
      setProfileData(prev => ({
        ...prev,
        ...userProfile
      }));
      setActiveTab("loyalty");

      fetchUserHistory(cleanEmail, cleanCpf, cleanPhone);
    } catch (err: any) {
      console.error("Erro ao registrar novo membro:", err);
      setLoginError("Erro ao criar cadastro: " + (err.message || 'Tente novamente.'));
    } finally {
      setLoginLoading(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setPhotoPreview(base64String);
        setProfileData((prev) => ({ ...prev, photoData: base64String }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleResgateVip = async (promo?: any) => {
    const pontosResgate = promo?.regras?.pontosResgate || 100;
    
    const select = document.getElementById("reward-event") as HTMLSelectElement;
    if (!select || !select.value) {
      alert("Por favor, selecione uma festa primeiro.");
      return;
    }
    
    const selectedDateStr = select.value;
    const selectedSat = vipEvents.find(e => e.date === selectedDateStr);
    if (!selectedSat) {
      alert("Festa não identificada.");
      return;
    }
    
    const currentPoints = points;
    if (currentPoints < pontosResgate) {
      alert("Pontos insuficientes para resgate.");
      return;
    }
    
    const userCPF = String(profileData?.cpf || crmContact?.documento || crmContact?.cpf || "").replace(/\D/g, "");
    const first3 = userCPF.length >= 3 ? userCPF.substring(0, 3) : Math.floor(100 + Math.random() * 900).toString();
    const dtH = new Date();
    const yy = dtH.getFullYear().toString().substring(2);
    const mm = String(dtH.getMonth() + 1).padStart(2, "0");
    const dd = String(dtH.getDate()).padStart(2, "0");
    const promoId = promo?.id || "promo_junte_ganhe";
    const suffix = promoId === "promo_junte_ganhe" ? "P" : (promoId === "promo_vip_semanal" ? "R" : "V");
    const voucherCode = `RG${yy}${mm}${dd}-${first3}${suffix}`;
    const dateOfResgate = new Date().toISOString();
    
    try {
      setSaving(true);
      
      const voucherObj = {
        code: voucherCode,
        date: selectedSat.date,
        formattedDate: selectedSat.formattedDate,
        eventTitle: selectedSat.title,
        status: "Ativo",
        createdAt: dateOfResgate,
        promoId: promo?.id || 'promo_junte_ganhe',
        promoNome: promo?.nome || 'Junte e Ganhe'
      };
      
      const newPoints = Math.max(0, currentPoints - pontosResgate);
      const displayName = `${profileData.firstName || ""} ${profileData.lastName || ""}`.trim() || crmContact?.nome || (user ? user.email.split("@")[0] : "Cliente");
      const clientEmail = (user?.email || profileData?.email || crmContact?.email || "").toLowerCase().trim();
      const clientWhatsapp = profileData?.whatsapp || crmContact?.whatsapp || crmContact?.telefone || "";

      // 1. Atualizar com segurança na coleção users usando setDoc merge (evita o erro 'No document to update')
      if (user) {
        const userRef = doc(db, "users", user.uid);
        const currentProfileVouchers = (profileData as any).vouchers || [];
        const updatedProfileVouchers = [voucherObj, ...currentProfileVouchers];

        await setDoc(userRef, {
          points: newPoints,
          vouchers: updatedProfileVouchers,
          email: clientEmail,
          updatedAt: dateOfResgate
        }, { merge: true });

        setProfileData(prev => ({
          ...prev,
          points: newPoints,
          vouchers: updatedProfileVouchers
        } as any));
      }
      
      // 2. Add log entry to crm_contatos and update points
      let crmContactId = crmContact?.id;
      let finalCrmContact = crmContact;
      
      if (!crmContactId && clientEmail) {
        const qCrm = query(
          collection(db, "crm_contatos"),
          where("email", "==", clientEmail),
          limit(1)
        );
        const snapCrm = await getDocs(qCrm);
        if (!snapCrm.empty) {
          crmContactId = snapCrm.docs[0].id;
          finalCrmContact = { id: crmContactId, ...snapCrm.docs[0].data() };
        }
      }
      
      if (crmContactId) {
        const contactRef = doc(db, "crm_contatos", crmContactId);
        const currentVouchers = finalCrmContact.vouchers || [];
        const updatedVouchers = [voucherObj, ...currentVouchers];
        
        const currentHistorico = finalCrmContact.historico || [];
        const historicoEntry = {
          date: dateOfResgate,
          description: `Resgatou e validou o Voucher VIP ${voucherCode} para a festa "${selectedSat.title}" do dia ${selectedSat.formattedDate}.`,
          canal: "Clientes"
        };
        const updatedHistorico = [historicoEntry, ...currentHistorico];
        
        await setDoc(contactRef, {
          points: newPoints,
          vouchers: updatedVouchers,
          historico: updatedHistorico
        }, { merge: true });
        
        setCrmContact((prev: any) => ({
          ...prev,
          points: newPoints,
          vouchers: updatedVouchers,
          historico: updatedHistorico
        }));
      }

      // 3. Gravar na coleção "compras" como ingresso antecipado validado (reconhecido no Balcão PDV e Armários)
      await setDoc(doc(db, "compras", voucherCode), {
        orderId: voucherCode,
        codigoIngresso: voucherCode,
        voucherCode: voucherCode,
        codigoSite: voucherCode,
        clienteNome: displayName,
        clienteEmail: clientEmail,
        clienteDocumento: userCPF,
        cpf: userCPF,
        clienteTelefone: clientWhatsapp,
        telefone: clientWhatsapp,
        dataCompra: dateOfResgate,
        dataEvento: selectedSat.date,
        eventoNome: selectedSat.title,
        evento: selectedSat.title,
        status: "aprovado",
        statusPagamento: "aprovado",
        tipo: "vip",
        tipoEntrada: "vip",
        origem: "resgate_pontos_junte_ganhe",
        valor: 0,
        total: 0,
        itens: [
          {
            nome: `Ingresso VIP (Voucher Junte e Ganhe) - ${selectedSat.title}`,
            tipo: "vip",
            valor: 0,
            quantidade: 1,
            codigo: voucherCode
          }
        ],
        createdAt: dateOfResgate
      }, { merge: true });

      // Atualiza estado de pontos na tela
      setCrmContact((prev: any) => ({ ...prev, points: newPoints }));

      // 4. Montar mensagem de WhatsApp oficial do ingresso para validação com o clube
      const wppNum = (wppConfig?.centralNumber || "5511963517102").replace(/\D/g, "");
      const msgTexto = `🎟️ *RESGATE E VALIDAÇÃO DE VOUCHER VIP - RG BAR & CLUB*

Olá, acabei de gerar e validar meu Voucher VIP pelo Junte e Ganhe (100 pontos) no site!

📋 *DADOS DO BENEFICIÁRIO:*
• *Nome:* ${displayName}
• *WhatsApp:* ${clientWhatsapp || "Não informado"}
• *E-mail:* ${clientEmail}
• *CPF:* ${userCPF || "Cadastrado"}

🎫 *DADOS DO INGRESSO VIP:*
• *Código do Voucher:* ${voucherCode}
• *Evento:* ${selectedSat.title}
• *Data da Festa:* ${selectedSat.formattedDate}
• *Status:* Validado e Registrado

Por favor, confirmem meu voucher para o evento! Obrigado!`;

      const msg = encodeURIComponent(msgTexto);

      alert(
        `✅ Voucher VIP (${voucherCode}) gerado e validado com sucesso!\nOs ${pontosResgate} pontos foram debitados do seu saldo e o ingresso já foi registrado como antecipado. Você será redirecionado para o WhatsApp do clube para validação.`
      );
      
      window.open(`https://wa.me/${wppNum}?text=${msg}`, "_blank");
      
    } catch (err: any) {
      console.error(err);
      alert("Erro ao realizar o resgate do voucher: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    window.localStorage.removeItem("rg_member_auth");
    setUser(null);
    setProfileData({
      firstName: "",
      lastName: "",
      email: "",
      whatsapp: "",
      cpf: "",
      address: "",
      street: "",
      number: "",
      complement: "",
      neighborhood: "",
      city: "",
      state: "",
      zipCode: "",
      cardNumber: "",
      cardExpiry: "",
      cardCvv: "",
      newsletter: true,
      points: 0,
    });
    setRealTickets([]);
    setRealProductPurchases([]);
    setRealReservations([]);
    setRealConsumption([]);
    setCrmContact(null);
    setLoginError(null);
    try {
      await signOut(auth);
    } catch(e) {}
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const emailToSave = user.email || profileData.email;

      if (profileData.firstName) {
        const vNome = validateName(profileData.firstName, 'Nome');
        if (!vNome.isValid) {
          alert(`⚠️ ${vNome.message}`);
          setSaving(false);
          return;
        }
        profileData.firstName = vNome.formatted;
      }

      if (profileData.lastName) {
        const vSobrenome = validateSobrenome(profileData.lastName);
        if (!vSobrenome.isValid) {
          alert(`⚠️ ${vSobrenome.message}`);
          setSaving(false);
          return;
        }
        profileData.lastName = vSobrenome.formatted;
      }

      if (profileData.whatsapp && profileData.whatsapp.trim()) {
        const vPhone = validatePhone(profileData.whatsapp);
        if (!vPhone.isValid) {
          alert(`⚠️ ${vPhone.message}`);
          setSaving(false);
          return;
        }
        profileData.whatsapp = vPhone.formatted;
      }
      
      // Validar duplicidade com outros contatos
      const dupCheck = await checkStrictContactDuplicate({
        email: emailToSave,
        whatsapp: profileData.whatsapp,
        documento: profileData.cpf
      }, crmContact?.id);

      if (dupCheck.hasDuplicate) {
        alert(`⚠️ Não é possível salvar: ${dupCheck.reason}`);
        setSaving(false);
        return;
      }

      const userRef = doc(db, "users", user.uid);
      await updateDoc(userRef, { ...profileData, email: emailToSave });

      // Update the central CRM Contacts database
      await addOrUpdateCRMContact(
        {
          nome: profileData.firstName,
          sobrenome: profileData.lastName,
          email: emailToSave,
          whatsapp: profileData.whatsapp,
          documento: profileData.cpf,
        },
        "Site / Painel",
        "Atualização de Perfil de Membro",
        0,
      );

      alert("Perfil atualizado com sucesso!");
    } catch (error) {
      console.error(error);
      alert("Erro ao salvar perfil.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-[#d10a0a] font-alfa text-xl uppercase animate-pulse">
        Carregando...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen relative flex flex-col items-center justify-center text-white p-4 pt-24 pb-16 font-barlow overflow-hidden bg-black">
        {/* Fundo Desfocado (Tons Escuros e Destaque Laranja) */}
        <div className="absolute inset-0 bg-black bg-gradient-to-br from-[#d10a0a]/10 via-black to-red-600/10 pointer-events-none z-0"></div>
        <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-[#d10a0a]/10 rounded-full blur-[100px] pointer-events-none z-0"></div>
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-red-600/10 rounded-full blur-[100px] pointer-events-none z-0"></div>

        <div className="max-w-md w-full bg-[#0A0A0A]/95 backdrop-blur-xl border border-white/10 p-6 md:p-8 flex flex-col items-center shadow-2xl relative z-10 rounded-2xl">
          <div className="w-14 h-14 rounded-full bg-[#d10a0a]/10 border border-[#d10a0a]/30 flex items-center justify-center text-[#d10a0a] mb-3 shadow-[0_0_15px_rgba(209, 10, 10,0.2)]">
            <svg viewBox="0 0 24 24" className="w-7 h-7" stroke="currentColor" strokeWidth="2" fill="none"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </div>
          
          <h1 className="font-oswald font-bold text-2xl md:text-3xl text-white uppercase tracking-widest relative z-10 mb-1">
            Membros
          </h1>

          <p className="font-barlow text-gray-400 text-xs md:text-sm mb-6 relative z-10 text-center">
            Acesse seu painel com ingressos, compras, vouchers e benefícios exclusivos.
          </p>

          {/* Abas de Alternância: ENTRAR / NOVO CADASTRO */}
          <div className="w-full flex rounded-lg bg-white/5 p-1 border border-white/10 mb-6">
            <button
              type="button"
              onClick={() => { setAuthMode("login"); setLoginError(""); }}
              className={`flex-1 py-2.5 text-xs font-oswald uppercase tracking-wider font-bold rounded-md transition-all ${
                authMode === "login"
                  ? "bg-[#d10a0a] text-white shadow-md"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode("register"); setLoginError(""); }}
              className={`flex-1 py-2.5 text-xs font-oswald uppercase tracking-wider font-bold rounded-md transition-all ${
                authMode === "register"
                  ? "bg-[#d10a0a] text-white shadow-md"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Novo Cadastro
            </button>
          </div>

          {loginError && (
             <div className="w-full bg-red-950/70 border border-red-500/50 text-red-200 text-xs p-3 rounded mb-4 text-center font-medium">
                {loginError}
             </div>
          )}

          {authMode === "login" ? (
            /* FORMULÁRIO DE LOGIN (E-MAIL + CPF) */
            <form onSubmit={handleEmailCpfLogin} className="w-full text-left space-y-4 relative z-10">
               <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 font-barlow">
                     E-mail de Cadastro
                  </label>
                  <input
                     type="email"
                     required
                     value={loginEmail}
                     onChange={(e) => setLoginEmail(e.target.value)}
                     placeholder="seu@email.com"
                     className="w-full bg-black/80 border border-white/15 focus:border-[#d10a0a] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                  />
               </div>

               <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest font-barlow">
                       Senha (Seu CPF)
                    </label>
                    <span className="text-[10px] text-gray-500">Apenas números</span>
                  </div>
                  <input
                     type="password"
                     required
                     value={loginCpf}
                     onChange={(e) => setLoginCpf(e.target.value)}
                     placeholder="Digite seu CPF"
                     className="w-full bg-black/80 border border-white/15 focus:border-[#d10a0a] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                  />
               </div>

               <Button
                  disabled={loginLoading}
                  type="submit"
                  variant="primary"
                  fullWidth
                  size="lg"
                  className="mt-2 font-oswald text-xs uppercase tracking-widest !bg-[#d10a0a] hover:!bg-[#b00808] !text-white py-3.5 font-bold rounded-lg no-neon"
               >
                  {loginLoading ? "VERIFICANDO DADOS..." : "ACESSAR ÁREA DE MEMBROS"}
               </Button>

               <div className="text-center pt-3 border-t border-white/10">
                 <button
                   type="button"
                   onClick={() => { setAuthMode("register"); setLoginError(""); }}
                   className="text-xs text-gray-400 hover:text-[#d10a0a] transition-colors"
                 >
                   Não tem cadastro? <span className="text-[#d10a0a] font-bold underline">Cadastre-se gratuitamente</span>
                 </button>
               </div>
            </form>
          ) : (
            /* FORMULÁRIO DE NOVO CADASTRO */
            <form onSubmit={handleRegisterMember} className="w-full text-left space-y-3.5 relative z-10">
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                 <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1 font-barlow">
                       Nome *
                    </label>
                    <input
                       type="text"
                       required
                       value={regNome}
                       onChange={(e) => setRegNome(formatName(e.target.value))}
                       placeholder="Ex: Carlos"
                       className="w-full bg-black/80 border border-white/15 focus:border-[#d10a0a] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                    />
                    {regErrors.nome && <span className="text-[11px] text-red-400 mt-0.5 block">{regErrors.nome}</span>}
                 </div>
                 <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1 font-barlow">
                       Sobrenome
                    </label>
                    <input
                       type="text"
                       value={regSobrenome}
                       onChange={(e) => setRegSobrenome(formatName(e.target.value))}
                       placeholder="Ex: Silva"
                       className="w-full bg-black/80 border border-white/15 focus:border-[#d10a0a] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                    />
                    {regErrors.sobrenome && <span className="text-[11px] text-red-400 mt-0.5 block">{regErrors.sobrenome}</span>}
                 </div>
               </div>

               <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1 font-barlow">
                     WhatsApp *
                  </label>
                  <input
                     type="tel"
                     required
                     value={regWhatsapp}
                     onChange={(e) => setRegWhatsapp(formatPhone(e.target.value))}
                     placeholder="(11) 98029-5452"
                     className="w-full bg-black/80 border border-white/15 focus:border-[#d10a0a] rounded-lg px-3.5 py-2 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                  />
                  {regErrors.whatsapp && <span className="text-[11px] text-red-400 mt-0.5 block">{regErrors.whatsapp}</span>}
               </div>

               <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1 font-barlow">
                     E-mail (Seu Login) *
                  </label>
                  <input
                     type="email"
                     required
                     value={regEmail}
                     onChange={(e) => {
                       setRegEmail(e.target.value);
                       if (regErrors.email) {
                         setRegErrors((prev: any) => {
                           const n = { ...prev };
                           delete n.email;
                           return n;
                         });
                       }
                     }}
                     onBlur={() => {
                       if (regEmail.trim()) {
                         const v = validateEmail(regEmail);
                         if (!v.isValid) {
                           setRegErrors((prev: any) => ({ ...prev, email: v.message }));
                         }
                       }
                     }}
                     placeholder="seu@gmail.com"
                     className={`w-full bg-black/80 border ${regErrors.email ? 'border-red-500 bg-red-500/5' : 'border-white/15'} focus:border-[#d10a0a] rounded-lg px-3.5 py-2 text-sm text-white placeholder-gray-500 outline-none transition-colors`}
                  />
                  {regErrors.email && <span className="text-[11px] text-red-400 mt-0.5 block font-medium">{regErrors.email}</span>}
               </div>

               <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest font-barlow">
                       CPF (Sua Senha) *
                    </label>
                    <span className="text-[10px] text-gray-500">Validação obrigatória</span>
                  </div>
                  <input
                     type="text"
                     required
                     value={regCpf}
                     onChange={(e) => setRegCpf(formatCPF(e.target.value))}
                     placeholder="000.000.000-00"
                     className="w-full bg-black/80 border border-white/15 focus:border-[#d10a0a] rounded-lg px-3.5 py-2 text-sm text-white placeholder-gray-500 outline-none transition-colors"
                  />
                  {regErrors.cpf && <span className="text-[11px] text-red-400 mt-0.5 block">{regErrors.cpf}</span>}
               </div>

               <Button
                  disabled={loginLoading}
                  type="submit"
                  variant="primary"
                  fullWidth
                  size="lg"
                  className="mt-3 font-oswald text-xs uppercase tracking-widest !bg-[#d10a0a] hover:!bg-[#b00808] !text-white py-3.5 font-bold rounded-lg no-neon"
               >
                  {loginLoading ? "CADASTRANDO..." : "CRIAR CADASTRO DE MEMBRO"}
               </Button>

               <div className="text-center pt-3 border-t border-white/10">
                 <button
                   type="button"
                   onClick={() => { setAuthMode("login"); setLoginError(""); }}
                   className="text-xs text-gray-400 hover:text-[#d10a0a] transition-colors"
                 >
                   Já tem cadastro? <span className="text-[#d10a0a] font-bold underline">Acesse aqui</span>
                 </button>
               </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Mock reservations & recommendations
  const mockTickets = [
    {
      id: "1",
      event: "Festa da Cabine",
      date: "30/12/2026",
      type: "Antecipado VIP",
    },
    { id: "2", event: "Noite Neon", date: "15/01/2027", type: "Antecipado" },
  ];

  const mockRecommendations = [
    { title: "Dark Room Especial", match: "95% de compatibilidade" },
    { title: "Festa do Branco", match: "80% de compatibilidade" },
  ];

  const points = crmContact?.points !== undefined ? Number(crmContact.points) : ((profileData as any).points !== undefined ? Number((profileData as any).points) : 150);

  // Unified customer history linked to email/CPF/whatsapp
  const unifiedHistory: any[] = [];

  // Vouchers
  let crmVouchers = crmContact?.vouchers || (profileData as any).vouchers || [];
  if (crmContact?.codigoVoucher) {
     const isVoucherActive = (validadeStr: string) => {
       if (!validadeStr) return false;
       const parts = validadeStr.split('/');
       if (parts.length === 3) {
         const d = parseInt(parts[0], 10);
         const m = parseInt(parts[1], 10) - 1;
         const y = parseInt(parts[2], 10);
         const validDate = new Date(y, m, d, 23, 59, 59);
         return validDate.getTime() >= Date.now();
       }
       return false;
     };

     const active = isVoucherActive(crmContact.validadeVoucher);
     const statusStr = crmContact.voucherStatus === 'Utilizado' ? 'Utilizado' : (active ? 'Ativo' : 'Expirado');

     if (!crmVouchers.some((v: any) => v.code === crmContact.codigoVoucher)) {
       crmVouchers = [{
         code: crmContact.codigoVoucher,
         eventTitle: 'R$30 Consumação Bar (Cliente Novo)',
         formattedDate: `Vence em: ${crmContact.validadeVoucher}`,
         status: statusStr,
         isConsumacao: true,
         createdAt: new Date().toISOString()
       }, ...crmVouchers];
     }
  }

  if (crmVouchers && Array.isArray(crmVouchers)) {
    crmVouchers.forEach((v: any) => {
      unifiedHistory.push({
        type: "Voucher",
        code: v.code,
        title: v.eventTitle || "Voucher VIP / Desconto",
        date: v.formattedDate || v.date || "Sem data",
        status: v.status || "Ativo",
        createdAt: v.createdAt || Date.now()
      });
    });
  }

  // Purchases (Tickets)
  realTickets.forEach((t: any) => {
    unifiedHistory.push({
      type: "Ingresso Online",
      code: t.codigoIngresso || t.id,
      title: t.titulo || t.eventTitle || "Ingresso Site",
      date: t.dataCompra ? new Date(t.dataCompra).toLocaleDateString("pt-BR") : "Data indisponível",
      status: t.statusPagamento === "approved" || t.statusPagamento === "confirmed" ? "Confirmado" : "Aguardando",
      createdAt: t.dataCompra || Date.now()
    });
  });

  // Product Purchases
  realProductPurchases.forEach((p: any) => {
    unifiedHistory.push({
      type: "Compra na Loja",
      code: p.id,
      title: (p.items || []).map((i: any) => `${i.title} (x${i.quantity})`).join(", ") || "Itens da Loja",
      date: p.createdAt ? new Date(p.createdAt).toLocaleDateString("pt-BR") : "Data indisponível",
      status: p.status === "approved" || p.status === "confirmed" ? "Aprovado" : "Aguardando",
      createdAt: p.createdAt || Date.now()
    });
  });

  // Consumption / Comandas
  realConsumption.forEach((c: any) => {
    unifiedHistory.push({
      type: "Consumo PDV",
      code: c.id,
      title: (c.itens || c.items || []).map((i: any) => `${i.nome || i.title || 'Item'} (x${i.quantidade || i.quantity || 1})`).join(", ") || "Consumo no Bar",
      date: c.dataFechamento || (c.createdAt ? new Date(c.createdAt).toLocaleDateString("pt-BR") : "Data indisponível"),
      status: c.status === "paga" || c.status === "fechada" ? "Pago" : "Pendente",
      createdAt: c.createdAt || Date.now()
    });
  });

  // Sort unifiedHistory by date/createdAt descending
  unifiedHistory.sort((a, b) => {
    const timeA = typeof a.createdAt === 'number' ? a.createdAt : new Date(a.createdAt).getTime();
    const timeB = typeof b.createdAt === 'number' ? b.createdAt : new Date(b.createdAt).getTime();
    return timeB - timeA;
  });

  const isEmailMissing = !user?.email && (!profileData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileData.email));

  return (
    <>
      <SEO title="Painel de Membros | Upgrade Club" description="Painel de membros exclusivo do Upgrade Club com ingressos, vouchers, compras e benefícios." noindex />
    <div className="min-h-screen bg-black text-white pt-24 pb-20 font-barlow">
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        
        {/* Alerta de Cadastro Incompleto */}
        {isEmailMissing && (
          <div className="bg-red-950/40 border-2 border-red-600 text-red-500 p-5 mb-8 rounded-sm font-barlow flex items-start gap-4 shadow-[0_0_20px_rgba(255,0,0,0.15)] animate-pulse">
            <i className="ph ph-warning-circle text-4xl text-red-500 flex-shrink-0 mt-0.5"></i>
            <div>
              <h3 className="font-oswald font-bold uppercase tracking-widest text-lg text-white mb-1">Aviso de Segurança</h3>
              <p className="text-gray-300 text-sm sm:text-base">
                Para concluir seu cadastro e acessar todos os benefícios, informe um e-mail válido.
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-white/10 pb-6 mb-8 gap-4">
          <div className="flex items-center gap-4">
            <div className="relative group cursor-pointer">
              {photoPreview || user.photoURL ? (
                <img
                  src={photoPreview || user.photoURL || null}
                  alt="User"
                  className="w-16 h-16 rounded-full border-2 border-[#d10a0a] object-cover"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-white/10 border-2 border-[#d10a0a] flex items-center justify-center text-2xl uppercase">
                  {user.email?.charAt(0)}
                </div>
              )}
              <label className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                <i className="ph ph-camera text-white text-xl"></i>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
              </label>
            </div>
            <div>
              <h1 className="font-oswald md:font-alfa font-bold text-3xl md:text-4xl text-white uppercase tracking-widest bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                {user.displayName ||
                  (profileData.firstName
                    ? `${profileData.firstName} ${profileData.lastName}`
                    : "Membro VIP")}
              </h1>
              <p className="text-[#d10a0a] font-oswald tracking-widest uppercase mt-1">
                {user.email}
              </p>
            </div>
          </div>
          <Button
            onClick={handleLogout}
            variant="outline"
            icon={<i className="ph ph-sign-out"></i>}
          >
            Sair
          </Button>
        </div>

        {/* Navigation App Bar */}
        <div className="w-full bg-[#121212] border border-white/10 rounded-2xl p-1.5 md:p-2 mb-8 shadow-xl">
          <div className="grid grid-cols-6 gap-1 md:gap-2">
            {[
              { id: "loyalty", label: "RESGATES", icon: "ph-gift" },
              { id: "tickets", label: "INGRESSOS", icon: "ph-ticket" },
              { id: "purchases", label: "COMPRAS", icon: "ph-shopping-bag" },
              { id: "reservations", label: "RESERVAS", icon: "ph-calendar-check" },
              { id: "consumption", label: "CONSUMO", icon: "ph-beer-stein" },
              { id: "profile", label: "CADASTRO", icon: "ph-user" },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (isEmailMissing && tab.id !== "profile") {
                      alert("Para concluir seu cadastro e acessar todos os benefícios, informe um e-mail válido no Cadastro e salve!");
                      setActiveTab("profile");
                      return;
                    }
                    setActiveTab(tab.id as any);
                  }}
                  title={tab.label}
                  className={`flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 py-2.5 md:py-3 px-1 md:px-3 rounded-xl transition-all duration-200 ${
                    isActive
                      ? "bg-[#d10a0a] text-white shadow-[0_0_15px_rgba(209,10,10,0.35)] font-bold"
                      : "text-gray-400 hover:text-white hover:bg-white/5 font-medium"
                  }`}
                >
                  <i className={`ph-fill ${tab.icon} text-2xl md:text-lg shrink-0`}></i>
                  <span className="hidden md:inline font-oswald text-xs uppercase tracking-wider">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {activeTab === "profile" && (
          <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8">
            <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl uppercase tracking-widest mb-6">
              Informações Pessoais
            </h2>
            <form
              onSubmit={handleSaveProfile}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              <Input
                label="Nome"
                type="text"
                value={profileData.firstName}
                onChange={(e) =>
                  setProfileData({
                    ...profileData,
                    firstName: formatName(e.target.value),
                  })
                }
                required
              />
              <Input
                label="Sobrenome"
                type="text"
                value={profileData.lastName}
                onChange={(e) =>
                  setProfileData({ ...profileData, lastName: formatName(e.target.value) })
                }
                required
              />
              <Input
                label="WhatsApp"
                type="tel"
                value={profileData.whatsapp}
                onChange={(e) =>
                  setProfileData({ ...profileData, whatsapp: formatPhone(e.target.value) })
                }
                placeholder="(11) 98029-5452"
              />
              {user.email ? (
                <Input
                  label="E-mail"
                  type="email"
                  value={user.email}
                  disabled
                  className="opacity-50"
                  inputClassName="cursor-not-allowed"
                />
              ) : (
                <Input
                  label="E-mail (Preenchimento Obrigatório)"
                  type="email"
                  value={profileData.email || ""}
                  onChange={(e) =>
                    setProfileData({ ...profileData, email: e.target.value })
                  }
                  required
                  className={isEmailMissing ? "border-red-600 border-2" : ""}
                  inputClassName={isEmailMissing ? "border-red-600 focus:border-red-600 focus:ring-red-600 text-red-500" : ""}
                />
              )}
              <Input
                label="CPF"
                type="text"
                value={profileData.cpf}
                onChange={(e) => {
                  let val = e.target.value.replace(/\D/g, "");
                  if (val.length > 3)
                    val = val.substring(0, 3) + "." + val.substring(3);
                  if (val.length > 7)
                    val = val.substring(0, 7) + "." + val.substring(7);
                  if (val.length > 11)
                    val = val.substring(0, 11) + "-" + val.substring(11, 13);
                  setProfileData({ ...profileData, cpf: val });
                }}
                maxLength={14}
              />
              {/* Endereço Separado */}
              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-6">
                  <Input
                    label="Endereço / Logradouro"
                    type="text"
                    value={profileData.street || ""}
                    onChange={(e) =>
                      setProfileData({ ...profileData, street: e.target.value })
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    label="Número"
                    type="text"
                    value={profileData.number || ""}
                    onChange={(e) =>
                      setProfileData({ ...profileData, number: e.target.value })
                    }
                  />
                </div>
                <div className="md:col-span-4">
                  <Input
                    label="Complemento"
                    type="text"
                    value={profileData.complement || ""}
                    onChange={(e) =>
                      setProfileData({ ...profileData, complement: e.target.value })
                    }
                  />
                </div>

                <div className="md:col-span-4">
                  <Input
                    label="Bairro"
                    type="text"
                    value={profileData.neighborhood || ""}
                    onChange={(e) =>
                      setProfileData({ ...profileData, neighborhood: e.target.value })
                    }
                  />
                </div>
                <div className="md:col-span-4">
                  <Input
                    label="Cidade"
                    type="text"
                    value={profileData.city || ""}
                    onChange={(e) =>
                      setProfileData({ ...profileData, city: e.target.value })
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    label="Estado"
                    type="text"
                    value={profileData.state || ""}
                    onChange={(e) =>
                      setProfileData({ ...profileData, state: e.target.value })
                    }
                    maxLength={2}
                    placeholder="UF"
                  />
                </div>
                <div className="md:col-span-2">
                  <Input
                    label="CEP"
                    type="text"
                    value={profileData.zipCode || ""}
                    onChange={(e) => {
                      let val = e.target.value.replace(/\D/g, "");
                      if (val.length > 5) {
                        val = val.substring(0, 5) + "-" + val.substring(5, 8);
                      }
                      setProfileData({ ...profileData, zipCode: val.slice(0, 9) });
                    }}
                    placeholder="00000-000"
                  />
                </div>
              </div>

              {/* Método de Pagamento */}
              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-6 border border-white/10 p-6 bg-black/50 mt-2">
                <div className="md:col-span-3 mb-2">
                  <h3 className="font-oswald uppercase tracking-widest text-[#d10a0a] flex items-center gap-2">
                    <i className="ph-fill ph-lock-key"></i> Método de Pagamento
                    (Seguro)
                  </h3>
                  <p className="text-xs text-gray-400 font-oswald uppercase tracking-widest mt-1">
                    Apenas tokens encriptados são salvos no sistema. O CPF e
                    código de segurança não são armazenados (Conformidade PCI).
                  </p>
                </div>

                <div className="md:col-span-3">
                  <Input
                    label="Cartão de Crédito"
                    type="text"
                    value={profileData.cardNumber}
                    onChange={(e) => {
                      let val = e.target.value.replace(/\D/g, "");
                      if (val.length > 0)
                        val = val.match(/.{1,4}/g)?.join(" ") || val;
                      setProfileData({
                        ...profileData,
                        cardNumber: val.slice(0, 19),
                      });
                    }}
                    placeholder={
                      profileData.cardNumber
                        ? "Cartão salvo seguro"
                        : "0000 0000 0000 0000"
                    }
                    inputClassName={`font-mono tracking-widest ${profileData.cardNumber && profileData.cardNumber.includes("final") ? "text-green-500 bg-white/5 cursor-not-allowed" : ""}`}
                    disabled={profileData.cardNumber.includes("final")}
                  />
                </div>

                <div className="md:col-span-2">
                  <Input
                    label="Validade"
                    type="text"
                    value={profileData.cardExpiry || ""}
                    onChange={(e) => {
                      let val = e.target.value.replace(/\D/g, "");
                      if (val.length > 2) {
                        val = val.substring(0, 2) + "/" + val.substring(2, 4);
                      }
                      setProfileData({
                        ...profileData,
                        cardExpiry: val,
                      });
                    }}
                    placeholder="MM/AA"
                    maxLength={5}
                  />
                </div>

                <div className="md:col-span-1">
                  <Input
                    label="CVC"
                    type="password"
                    value={profileData.cardCvv || ""}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "");
                      setProfileData({
                        ...profileData,
                        cardCvv: val.slice(0, 4),
                      });
                    }}
                    placeholder="***"
                    maxLength={4}
                  />
                </div>

                <div className="md:col-span-3">
                  {profileData.cardNumber &&
                    !profileData.cardNumber.includes("final") && (
                      <p className="text-xs text-[#d10a0a] font-oswald uppercase">
                        *O cartão será convertido para token na primeira compra.
                      </p>
                    )}
                  <p className="text-[10px] text-gray-500 font-oswald uppercase mt-1">
                    *Nota: Os dados sensíveis do cartão devem ser processados de forma segura via SDK/Gateway do Mercado Pago. O armazenamento local destina-se puramente ao preenchimento automático estático de checkouts futuros (em conformidade com regras PCI).
                  </p>
                </div>
              </div>

              <div className="md:col-span-2 border-t border-white/10 pt-6 mt-2 flex items-center gap-3">
                <input
                  type="checkbox"
                  id="newsletter"
                  checked={profileData.newsletter}
                  onChange={(e) =>
                    setProfileData({
                      ...profileData,
                      newsletter: e.target.checked,
                    })
                  }
                  className="w-5 h-5 accent-[#d10a0a]"
                />
                <label
                  htmlFor="newsletter"
                  className="text-gray-300 font-oswald tracking-widest uppercase cursor-pointer"
                >
                  Receber por E-mail atualizações automáticas e a agenda semanal
                  de eventos
                </label>
              </div>

              <div className="md:col-span-2 mt-4">
                <Button
                  type="submit"
                  disabled={saving}
                  variant="primary"
                  size="lg"
                  className="px-8"
                >
                  {saving ? "Salvando..." : "Salvar Alterações"}
                </Button>
              </div>
            </form>
          </div>
        )}

        {activeTab === "tickets" && (
          <div className="w-full max-w-4xl mx-auto space-y-4 text-left">
            <h2 className="font-oswald font-bold text-xl md:text-2xl uppercase tracking-widest mb-6 border-b border-white/10 pb-4">
              Ingressos Ativos
            </h2>
            {loadingHistory ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center font-oswald text-[#d10a0a] animate-pulse uppercase tracking-widest">
                Carregando Seus Ingressos...
              </div>
            ) : realTickets.length === 0 ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center">
                <p className="text-gray-500 uppercase tracking-widest font-oswald">
                  Você ainda não comprou ingressos.
                </p>
              </div>
            ) : (
              realTickets.map((t) => {
                const isAlreadyUsed = t.usado === true || t.validadoNoPDV === true || t.status === "usado";

                // Parse da data do evento
                let evDate: Date | null = null;
                if (t.eventDate) {
                  if (typeof t.eventDate === 'string' && t.eventDate.includes('-')) {
                    const parts = t.eventDate.split('T')[0].split('-');
                    if (parts.length === 3) evDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 23, 59, 59);
                  } else if (typeof t.eventDate === 'string' && t.eventDate.includes('/')) {
                    const parts = t.eventDate.split('/');
                    if (parts.length === 3) evDate = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]), 23, 59, 59);
                  } else {
                    const d = new Date(t.eventDate);
                    if (!isNaN(d.getTime())) evDate = d;
                  }
                }

                const CUTOFF_DATE = new Date(2026, 9, 11, 0, 0, 0); // 11/10/2026
                const now = new Date();

                const isUtilizado = isAlreadyUsed || (!evDate || evDate < CUTOFF_DATE);

                let statusLabel = "Ativo";
                let statusVariant: "success" | "warning" | "danger" | "secondary" = "success";
                let canValidateWhatsapp = false;

                if (isUtilizado) {
                  statusLabel = "Ingresso Utilizado";
                  statusVariant = "danger";
                  canValidateWhatsapp = false;
                } else {
                  // Data do evento posterior ou igual a 11/10/2026
                  // Tolerância de 7 dias após a data do evento se não tiver baixa no PDV
                  const toleranceEnd = new Date(evDate.getTime() + 7 * 24 * 60 * 60 * 1000);
                  if (now <= toleranceEnd) {
                    statusLabel = now > evDate ? "Expirado" : "Ativo";
                    statusVariant = "success";
                    canValidateWhatsapp = true;
                  } else {
                    statusLabel = "Voucher Expirado";
                    statusVariant = "danger";
                    canValidateWhatsapp = false;
                  }
                }

                // Formatar data do evento para exibição
                let eventDateDisplay = "Data não informada";
                if (t.eventDate) {
                  if (typeof t.eventDate === 'string' && t.eventDate.includes('-')) {
                    const [y, m, d] = t.eventDate.split('T')[0].split('-');
                    eventDateDisplay = `${d}/${m}/${y}`;
                  } else if (typeof t.eventDate === 'string' && t.eventDate.includes('/')) {
                    eventDateDisplay = t.eventDate;
                  } else {
                    eventDateDisplay = t.eventDate;
                  }
                }

                // Formatar data da compra
                let purchaseDateDisplay = "";
                if (t.dataCompra) {
                  try {
                    purchaseDateDisplay = new Date(t.dataCompra).toLocaleDateString("pt-BR");
                  } catch { purchaseDateDisplay = ""; }
                }

                const voucherCode = t.codigoIngresso || t.id;
                const whatsappNum = (wppConfig?.centralNumber || "5511963517102").replace(/\D/g, "");
                
                // Nome do cliente para a mensagem
                const customerName = t.clienteNome || 
                  (t.customerDetails?.firstName ? `${t.customerDetails.firstName} ${t.customerDetails.lastName || ''}`.trim() : '') || 
                  (profileData.firstName ? `${profileData.firstName} ${profileData.lastName || ''}`.trim() : 'Cliente');
                
                const customerPhone = t.whatsapp || t.clienteWhatsapp || t.customerDetails?.phone || profileData.whatsapp || '';
                const customerEmail = t.email || t.clienteEmail || t.customerDetails?.email || profileData.email || user?.email || '';

                // Template oficial de mensagem de compra de ingresso
                let rawTemplate = wppConfig?.msgIngresso || 'Oi Rick,\nFiz uma compra de ingresso antecipado pelo site, pode confirmar?\n\n- Nome: {nome}\n- Whatsapp: {whatsapp}\n- Email: {email}\n- Evento: {evento}\n- Data: {data}\n- Voucher: {codigo}';
                if (!rawTemplate.includes('Orientações') && !rawTemplate.includes('portaria')) {
                  rawTemplate += '\n\n*Orientações para o cliente:*\n- Apresente esta mensagem na entrada para validação na portaria.\n- O ingresso é pessoal, intransferível e é válido exclusivamente na data do evento.';
                }

                const formattedWhatsappMsg = rawTemplate
                  .replace(/{nome}/gi, customerName)
                  .replace(/{whatsapp}/gi, customerPhone)
                  .replace(/{email}/gi, customerEmail)
                  .replace(/{evento}/gi, t.titulo)
                  .replace(/{data}/gi, eventDateDisplay)
                  .replace(/{codigo}/gi, String(voucherCode));

                const whatsappMsg = encodeURIComponent(formattedWhatsappMsg);

                return (
                  <div
                    key={t.id}
                    className={`border-y border-y-white/5 border-r border-r-white/5 p-6 transition-all rounded-r-lg ${
                      isUtilizado
                        ? 'bg-[#070707] border-l-4 border-l-gray-600 opacity-50 hover:opacity-75'
                        : 'bg-[#0A0A0A] border-l-4 border-l-[#d10a0a] hover:bg-white/5'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      {/* Informações do ingresso */}
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          {isUtilizado ? (
                            <span className="bg-red-500/20 text-red-500 border border-red-500/40 text-xs px-2.5 py-1 rounded font-oswald uppercase tracking-wider font-bold">
                              Ingresso Utilizado
                            </span>
                          ) : (
                            <Badge variant={statusVariant}>
                              {statusLabel}
                            </Badge>
                          )}
                          {purchaseDateDisplay && (
                            <span className="text-xs text-gray-500 font-mono">
                              Compra: {purchaseDateDisplay}
                            </span>
                          )}
                        </div>
                        <h3 className={`font-oswald md:font-alfa font-bold text-lg md:text-xl uppercase mb-2 ${isUtilizado ? 'text-gray-400' : 'text-white'}`}>
                          🎫 {t.titulo}
                        </h3>
                        <div className="space-y-1">
                          <p className={`text-sm font-barlow flex items-center gap-2 ${isUtilizado ? 'text-gray-500' : 'text-gray-300'}`}>
                            <span className={isUtilizado ? 'text-gray-500' : 'text-[#d10a0a]'}>📅</span>
                            <span className="font-semibold">Data do Evento:</span> {eventDateDisplay}
                          </p>
                          <p className={`text-sm font-barlow flex items-center gap-2 ${isUtilizado ? 'text-gray-500' : 'text-gray-300'}`}>
                            <span className={isUtilizado ? 'text-gray-500' : 'text-[#d10a0a]'}>🎟️</span>
                            <span className="font-semibold">Voucher:</span> 
                            <span className={`font-mono px-2 py-0.5 rounded text-xs tracking-wider ${isUtilizado ? 'bg-white/5 text-gray-400' : 'bg-white/10 text-white'}`}>{voucherCode}</span>
                          </p>
                        </div>
                      </div>

                      {/* QR Code */}
                      <div className={`flex flex-col items-center gap-2 ${isUtilizado ? 'opacity-40 grayscale' : ''}`}>
                        <div className="bg-white p-2 rounded">
                          <img 
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${voucherCode}`} 
                            alt="QR Code do Ingresso"
                            className="w-20 h-20"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <span className="text-[10px] text-gray-500 font-mono">{voucherCode}</span>
                      </div>
                    </div>

                    {/* Botão WhatsApp para Validar Voucher somente se ativo */}
                    {canValidateWhatsapp && (
                      <div className="mt-4 pt-4 border-t border-white/5">
                        <a
                          href={`https://wa.me/${whatsappNum}?text=${whatsappMsg}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 bg-[#25D366]/20 hover:bg-[#25D366]/30 border border-[#25D366]/40 text-[#25D366] font-oswald text-xs uppercase tracking-widest font-bold px-5 py-3 rounded transition-all duration-300 shadow-[0_0_15px_rgba(37,211,102,0.15)]"
                        >
                          <i className="ph-fill ph-whatsapp-logo text-base"></i>
                          Validar Voucher por WhatsApp
                        </a>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === "purchases" && (
          <div className="grid grid-cols-1 gap-6 text-left">
            <h2 className="font-oswald md:font-alfa font-bold text-xl md:text-2xl uppercase tracking-widest mb-6 border-b border-white/10 pb-4">
              Minhas Compras na Loja
            </h2>
            {loadingHistory ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center font-oswald text-[#d10a0a] animate-pulse uppercase tracking-widest">
                Carregando Suas Compras...
              </div>
            ) : realProductPurchases.length === 0 ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 text-center min-h-[300px] flex items-center justify-center">
                <div>
                  <i className="ph ph-shopping-bag text-4xl text-gray-600 mb-4 block"></i>
                  <p className="text-gray-500 uppercase tracking-widest font-oswald text-lg">
                    Nenhuma compra de produto em nossa loja registrada no momento.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {realProductPurchases.map((p) => (
                  <div
                    key={p.id}
                    className="bg-[#0A0A0A] border border-white/10 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-white/5 transition-all"
                  >
                    <div>
                      <span className="text-[#d10a0a] font-oswald tracking-widest uppercase text-xs block mb-1">
                        ID do Pedido: #{p.id}
                      </span>
                      <h3 className="font-oswald font-bold text-lg text-white uppercase">
                        {(p.items || []).map((i: any) => `${i.title} (x${i.quantity})`).join(", ") || "Itens da Loja"}
                      </h3>
                      <p className="text-xs text-gray-400 mt-1 uppercase font-oswald tracking-wider">
                        Pagamento via ID: {p.paymentId || "Direto"}
                      </p>
                    </div>
                    <div className="flex flex-col md:items-end gap-2 text-left md:text-right w-full md:w-auto">
                      <span className="font-mono text-[#d10a0a] font-bold text-sm">
                        R$ {Number(p.totalAmount || p.total || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </span>
                      <Badge variant={p.status === "approved" || p.status === "confirmed" ? "success" : "warning"}>
                        {p.status === "approved" || p.status === "confirmed" ? "Aprovado" : "Aguardando"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "reservations" && (
          <div className="grid grid-cols-1 gap-6 text-left">
            <h2 className="font-oswald font-bold text-xl md:text-2xl uppercase tracking-widest mb-6 border-b border-white/10 pb-4">
              Minhas Reservas
            </h2>
            {loadingHistory ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center font-oswald text-[#d10a0a] animate-pulse uppercase tracking-widest">
                Carregando Suas Reservas...
              </div>
            ) : realReservations.length === 0 ? (
              <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 text-center min-h-[300px] flex items-center justify-center w-full">
                <div>
                  <i className="ph ph-calendar-check text-4xl text-gray-600 mb-4 block text-center"></i>
                  <p className="text-gray-500 uppercase tracking-widest font-oswald text-lg">
                    Nenhuma reserva localizada para o seu e-mail/contato.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 w-full">
                {realReservations.map((res) => (
                  <div
                    key={res.id}
                    className="bg-[#0A0A0A] border border-white/10 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-white/5 transition-all"
                  >
                    <div>
                      <span className="text-[#d10a0a] font-oswald tracking-widest uppercase text-xs block mb-1">
                        Origem: {res.origin || "Reserva"}
                      </span>
                      <h3 className="font-oswald font-bold text-lg text-white uppercase">
                        Agendamento para o dia: {res.reservationDate || res.data || "Data não disponível"}
                      </h3>
                      <p className="text-sm text-gray-400 mt-1 uppercase font-oswald tracking-wider">
                        Horário: {res.reservationTime || res.hora || "Horário não especificado"}
                      </p>
                    </div>
                    <div className="flex flex-col md:items-end gap-2 text-left md:text-right w-full md:w-auto">
                      <Badge variant="success">Confirmado</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "consumption" && (() => {
          const totalConsumidoGeral = realConsumption.reduce((acc: number, c: any) => {
            const val = Number(c.totalPago || c.totalPaid || c.total || c.totalAmount || 0);
            if (val > 0) return acc + val;
            const items = c.itens || c.items || [];
            const itemsSum = items.reduce((s: number, it: any) => s + (Number(it.preco || it.price || 0) * Number(it.qtd || it.quantidade || 1)), 0);
            return acc + itemsSum;
          }, 0);

          const totalVisitasConsumo = realConsumption.length;
          const mediaConsumoPorEvento = totalVisitasConsumo > 0 ? (totalConsumidoGeral / totalVisitasConsumo) : 0;

          return (
            <div className="w-full text-left space-y-6">
              <div className="border-b border-white/10 pb-4">
                <h2 className="font-oswald font-bold text-xl md:text-2xl uppercase tracking-widest text-white">
                  Extrato de Consumo
                </h2>
                <p className="font-barlow text-sm text-gray-400 mt-1">
                  Demonstrativo consolidado de consumos e fechamentos de comandas do clube.
                </p>
              </div>

              {/* Top Cards de Métricas - Ordem Solicitada: Eventos Frequentados, Média por Evento, Total Consumido */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. EVENTOS FREQUENTADOS */}
                <div className="bg-[#0A0A0A] border border-white/10 rounded-xl p-5 flex items-center gap-4 shadow-lg">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 text-2xl shrink-0">
                    <i className="ph-fill ph-calendar-check"></i>
                  </div>
                  <div>
                    <span className="font-oswald text-xs uppercase tracking-widest text-gray-400 block">Eventos Frequentados</span>
                    <span className="font-alfa text-2xl text-white">
                      {totalVisitasConsumo} {totalVisitasConsumo === 1 ? 'visita' : 'visitas'}
                    </span>
                  </div>
                </div>

                {/* 2. MÉDIA POR EVENTO */}
                <div className="bg-[#0A0A0A] border border-white/10 rounded-xl p-5 flex items-center gap-4 shadow-lg">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-2xl shrink-0">
                    <i className="ph-fill ph-chart-line-up"></i>
                  </div>
                  <div>
                    <span className="font-oswald text-xs uppercase tracking-widest text-gray-400 block">Média por Evento</span>
                    <span className="font-alfa text-2xl text-white">
                      R$ {mediaConsumoPorEvento.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {/* 3. TOTAL CONSUMIDO */}
                <div className="bg-[#0A0A0A] border border-white/10 rounded-xl p-5 flex items-center gap-4 shadow-lg">
                  <div className="w-12 h-12 rounded-xl bg-[#d10a0a]/15 border border-[#d10a0a]/30 flex items-center justify-center text-[#d10a0a] text-2xl shrink-0">
                    <i className="ph-fill ph-wallet"></i>
                  </div>
                  <div>
                    <span className="font-oswald text-xs uppercase tracking-widest text-gray-400 block">Total Consumido</span>
                    <span className="font-alfa text-2xl text-white">
                      R$ {totalConsumidoGeral.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {loadingHistory ? (
                <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center font-oswald text-[#d10a0a] animate-pulse uppercase tracking-widest rounded-xl">
                  Carregando Seu Consumo...
                </div>
              ) : realConsumption.length === 0 ? (
                <div className="bg-[#0A0A0A] border border-white/10 p-8 text-center min-h-[250px] flex items-center justify-center rounded-xl">
                  <div>
                    <i className="ph ph-beer-stein text-4xl text-gray-600 mb-3 block text-center"></i>
                    <p className="text-gray-500 uppercase tracking-widest font-oswald text-base">
                      Nenhum consumo registrado em comandas físicas de bar.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {realConsumption.map((c: any) => {
                    const comandaTotal = (() => {
                      const val = Number(c.totalPago || c.totalPaid || c.total || c.totalAmount || 0);
                      if (val > 0) return val;
                      const items = c.itens || c.items || [];
                      return items.reduce((s: number, it: any) => s + (Number(it.preco || it.price || 0) * Number(it.qtd || it.quantidade || 1)), 0);
                    })();

                    const itensList = c.itens || c.items || [];
                    const isPago = c.status === "paga" || c.status === "fechada";
                    const dataFormatada = c.data || c.dataFechamento || (c.createdAt ? new Date(c.createdAt).toLocaleDateString("pt-BR") : (c.horaEntrada ? new Date(c.horaEntrada).toLocaleDateString("pt-BR") : "Data não disponível"));
                    
                    // Buscar o nome real do evento do dia correspondente à comanda
                    const eventoNome = (() => {
                      const direto = (c.eventoNome || c.evento || c.festa || c.nomeEvento || c.eventTitle || c.tituloEvento || c.event || c.turno || '').trim();
                      if (direto && !direto.toLowerCase().includes('visita rg') && !direto.toLowerCase().includes('sem evento')) {
                        return direto;
                      }

                      let dateStr = '';
                      if (c.data && typeof c.data === 'string') {
                        if (c.data.includes('/')) {
                          const p = c.data.split('/');
                          if (p.length === 3) dateStr = `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
                        } else if (c.data.includes('-')) {
                          dateStr = c.data.split('T')[0];
                        }
                      }
                      if (!dateStr) {
                        const raw = c.horaEntrada || c.createdAt || c.dataFechamento || c.timestamp;
                        if (raw) {
                          try {
                            const d = new Date(raw);
                            if (!isNaN(d.getTime())) {
                              dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                            }
                          } catch {}
                        }
                      }

                      if (dateStr && allEvents && allEvents.length > 0) {
                        const esp = allEvents.find((e: any) => e.frequencyType === 'especial' && e.specificDate?.startsWith(dateStr));
                        if (esp?.title) return esp.title;

                        const sel = allEvents.find((e: any) => Array.isArray(e.selectedDates) && e.selectedDates.some((sd: string) => sd?.startsWith(dateStr)));
                        if (sel?.title) return sel.title;

                        const [y, m, d] = dateStr.split('-');
                        const dt = new Date(Number(y), Number(m) - 1, Number(d));
                        const dayOfWeek = String(dt.getDay());
                        const weekOfMonth = Math.ceil(Number(d) / 7).toString();

                        const sem = allEvents.find((e: any) => e.frequencyType === 'semanal' && String(e.dayOfWeek) === dayOfWeek);
                        if (sem?.title) return sem.title;

                        const men = allEvents.find((e: any) => {
                          if (e.frequencyType !== 'mensal') return false;
                          if (String(e.dayOfWeek) !== dayOfWeek) return false;
                          return Array.isArray(e.weekOfMonth) ? e.weekOfMonth.includes(weekOfMonth) : e.weekOfMonth === weekOfMonth;
                        });
                        if (men?.title) return men.title;
                      }

                      if (dateStr) {
                        const [y, m, d] = dateStr.split('-');
                        const dt = new Date(Number(y), Number(m) - 1, Number(d));
                        const dow = dt.getDay();
                        if (dow === 0) return 'Hard Play';
                        if (dow === 3) return 'Quarta Hot';
                        if (dow === 4) return 'Quinta Kink';
                        if (dow === 5) return 'Sexta Bear';
                        if (dow === 6) return 'Festa de Sábado';
                      }

                      return 'Evento Oficial RG';
                    })();

                    const metodoPagamento = c.formaPagamento || c.paymentMethod || "Não informado";

                    return (
                      <div key={c.id} className="bg-[#0A0A0A] border border-white/10 rounded-xl overflow-hidden shadow-lg">
                        {/* Header da comanda / evento */}
                        <div className="bg-white/5 border-b border-white/10 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-oswald text-xs uppercase tracking-widest text-[#d10a0a] font-bold">
                                📅 {dataFormatada}
                              </span>
                              <span className="text-gray-500 text-xs">•</span>
                              <span className="text-gray-400 font-mono text-xs">
                                Comanda #{c.id.substring(0, 8)}
                              </span>
                            </div>
                            <h3 className="font-oswald font-bold text-lg md:text-xl text-white uppercase mt-0.5 tracking-wide">
                              {eventoNome}
                            </h3>
                          </div>
                          <div className="flex items-center gap-3 flex-wrap">
                            {/* Número do armário destacado */}
                            <div className="flex items-center gap-1.5 bg-[#d10a0a]/15 border border-[#d10a0a]/40 px-3.5 py-1.5 rounded-lg text-white shadow-sm">
                              <i className="ph-fill ph-lock-key text-[#d10a0a] text-sm"></i>
                              <span className="font-oswald text-xs uppercase tracking-wider text-gray-400 font-bold">
                                Armário:
                              </span>
                              <span className="font-oswald text-sm uppercase text-[#d10a0a] font-black tracking-wider">
                                {c.armarioNumero || c.locker || "Balcão"}
                              </span>
                            </div>
                            <Badge variant={isPago ? "success" : "warning"}>
                              {isPago ? "Pago" : "Em Aberto"}
                            </Badge>
                          </div>
                        </div>

                        {/* Tabela de itens estilo planilha */}
                        <div className="overflow-x-auto scroller custom-scrollbar">
                          <table className="w-full text-left text-sm font-barlow">
                            <thead className="bg-black/60 text-gray-400 font-oswald uppercase text-xs tracking-wider border-b border-white/5">
                              <tr>
                                <th className="px-5 py-3">Item / Produto</th>
                                <th className="px-5 py-3 text-center">Qtd</th>
                                <th className="px-5 py-3 text-right">Valor Unit.</th>
                                <th className="px-5 py-3 text-right">Subtotal</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {itensList.length > 0 ? (
                                itensList.map((item: any, idx: number) => {
                                  const qtd = Number(item.qtd || item.quantidade || 1);
                                  const precoUnit = Number(item.preco || item.price || 0);
                                  const subtotal = precoUnit * qtd;

                                  return (
                                    <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                                      <td className="px-5 py-3 text-gray-200 font-medium">
                                        {item.nome || item.title || item.name || "Item de Consumo"}
                                      </td>
                                      <td className="px-5 py-3 text-center text-gray-400 font-mono">
                                        {qtd}
                                      </td>
                                      <td className="px-5 py-3 text-right text-gray-400 font-mono">
                                        R$ {precoUnit.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </td>
                                      <td className="px-5 py-3 text-right text-white font-mono font-bold">
                                        R$ {subtotal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </td>
                                    </tr>
                                  );
                                })
                              ) : (
                                <tr>
                                  <td className="px-5 py-3 text-gray-400 italic">Entrada / Consumo Balcão</td>
                                  <td className="px-5 py-3 text-center text-gray-400 font-mono">1</td>
                                  <td className="px-5 py-3 text-right text-gray-400 font-mono">
                                    R$ {comandaTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                  <td className="px-5 py-3 text-right text-white font-mono font-bold">
                                    R$ {comandaTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>

                        {/* Rodapé da Comanda com Total e Forma de Pagamento */}
                        <div className="bg-black/40 border-t border-white/10 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-barlow">
                          <div className="flex items-center gap-2 text-gray-400">
                            <i className="ph-fill ph-credit-card text-base text-[#d10a0a]"></i>
                            <span>Método de Pagamento:</span>
                            <span className="text-white font-semibold font-oswald uppercase">{metodoPagamento}</span>
                          </div>
                          <div className="flex items-center gap-2 sm:justify-end">
                            <span className="text-gray-400 font-oswald uppercase tracking-wider text-xs">Total da Comanda:</span>
                            <span className="font-mono text-[#d10a0a] font-bold text-lg">
                              R$ {comandaTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {activeTab === "loyalty" && (() => {
          const activeReplay = getActiveReplayVip(crmContact);
          const replayUsableToday = isReplayUsableToday(activeReplay);

          const whatsappNum = (wppConfig?.centralNumber || "5511963517102").replace(/\D/g, "");
          const customerName = profileData.firstName ? `${profileData.firstName} ${profileData.lastName || ''}`.trim() : (user?.displayName || 'Membro');
          const customerPhone = profileData.whatsapp || '';
          const officialPromos = getOfficialPromotions(whatsappNum);

          return (
            <div>
              <div className="mb-10 text-left">
                <h2 className="font-oswald font-bold text-2xl md:text-4xl uppercase tracking-widest text-[#d10a0a] mb-2">
                  Promoções & Resgates
                </h2>
                <p className="font-barlow text-gray-400 text-sm md:text-base">
                  Acompanhe seu VIP Replay automático, seus pontos do Junte e Ganhe e todas as promoções vigentes vinculadas ao seu cadastro.
                </p>
              </div>

              <div className="space-y-8 mb-12 text-left">
                {/* DESTAQUE 1: PROMOÇÃO REPLAY (EM EVIDÊNCIA) */}
                <div className="bg-gradient-to-br from-[#16070d] via-[#0A0A0A] to-black border-2 border-[#d10a0a] p-6 md:p-8 rounded-xl shadow-[0_0_30px_rgba(209, 10, 10,0.18)]">
                  <div className="text-left mb-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="bg-[#d10a0a] text-white font-oswald text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded">
                          EM EVIDÊNCIA
                        </span>
                        <h3 className="font-alfa text-2xl uppercase tracking-wider text-[#d10a0a]">
                          Promoção Replay
                        </h3>
                      </div>
                      <div className="inline-block bg-[#d10a0a]/15 border border-[#d10a0a]/40 rounded px-3 py-1 self-start sm:self-auto">
                        <span className="font-oswald text-xs uppercase tracking-widest text-[#d10a0a] font-bold">
                          VIP AUTOMÁTICO NA SEGUNDA-FEIRA
                        </span>
                      </div>
                    </div>
                    <p className="font-barlow text-gray-300 mt-3 text-sm leading-relaxed">
                      Comprou ingresso pelo site ou no balcão (com cadastro) para <strong className="text-white">Sexta, Sábado ou Domingo</strong>? Você ganha automaticamente <strong className="text-[#d10a0a]">1 entrada VIP</strong> para usar na próxima <strong className="text-white">Segunda-feira</strong>! Não é cumulativo, após a segunda-feira, o benefício expira.
                    </p>
                  </div>

                  {activeReplay ? (() => {
                    const replayCode = activeReplay.code;
                    const replayMsg = encodeURIComponent(
                      `Oi! Estou confirmando meu VIP da Promoção Replay para segunda-feira (${activeReplay.validade}):\n\n- Nome: ${customerName}\n- Telefone: ${customerPhone}\n- Código Replay: ${replayCode}\n- Validade: Segunda-feira, ${activeReplay.validade}`
                    );

                    return (
                      <div className="bg-[#0A0A0A] border-l-4 border-l-[#3b4cff] border-y border-y-white/10 border-r border-r-white/10 p-6 rounded-r-lg shadow-lg">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2 flex-wrap">
                              <Badge variant="success">
                                {replayUsableToday ? "LIBERADO PARA HOJE (SEGUNDA)" : "VIP REPLAY ATIVO"}
                              </Badge>
                              <span className="text-xs text-gray-300 font-mono">
                                Válido em: Segunda-feira, {activeReplay.validade}
                              </span>
                            </div>
                            <h4 className="font-oswald md:font-alfa font-bold text-lg md:text-xl uppercase text-white mb-2">
                              🔥 1 Entrada VIP Replay Garantida no seu Cadastro
                            </h4>
                            <div className="space-y-1.5">
                              <p className="text-sm text-gray-300 font-barlow flex items-center gap-2">
                                <span className="text-[#3b4cff]">⚡</span>
                                <span><strong className="text-white">Ativação Automática:</strong> Ao chegar na segunda-feira, informe seu cadastro no balcão PDV, seu VIP já aparece ativo automaticamente!</span>
                              </p>
                              <p className="text-sm text-gray-300 font-barlow flex items-center gap-2">
                                <span className="text-[#d10a0a]">🎟️</span>
                                <span className="font-semibold">Código:</span>
                                <span className="font-mono bg-white/10 px-2 py-0.5 rounded text-[#3b4cff] text-xs tracking-wider font-bold">{replayCode}</span>
                              </p>
                              {activeReplay.origemEvento && (
                                <p className="text-xs text-gray-400 font-barlow">
                                  Origem: {activeReplay.origemEvento} ({activeReplay.origemCanal === 'site' ? 'Site' : 'Balcão'}) • Não cumulativo
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-center gap-2">
                            <div className="bg-white p-2 rounded">
                              <img
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(replayCode)}`}
                                alt="QR Code do VIP Replay"
                                className="w-20 h-20"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                            <span className="text-[10px] text-gray-400 font-mono">{replayCode}</span>
                          </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                          <span className="text-xs text-emerald-400 font-oswald uppercase tracking-wider">
                            ✓ E-mail de confirmação enviado automaticamente • Sem necessidade de resgate manual
                          </span>
                          <a
                            href={`https://wa.me/${whatsappNum}?text=${replayMsg}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 bg-[#25D366]/20 hover:bg-[#25D366]/30 border border-[#25D366]/40 text-[#25D366] font-oswald text-xs uppercase tracking-widest font-bold px-4 py-2.5 rounded transition-all"
                          >
                            <i className="ph-fill ph-whatsapp-logo text-base"></i>
                            Dúvidas no WhatsApp
                          </a>
                        </div>
                      </div>
                    );
                  })() : (
                    <div className="bg-black/60 border border-white/10 p-5 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div>
                        <p className="font-oswald text-sm uppercase tracking-wider text-white font-bold mb-1">
                          Nenhum VIP Replay ativo para a próxima segunda-feira
                        </p>
                        <p className="font-barlow text-gray-400 text-xs leading-relaxed">
                          Assim que você comprar um ingresso (pelo site ou no balcão) para Sexta, Sábado ou Domingo, seu VIP Replay para a próxima Segunda-feira aparecerá aqui automaticamente e você receberá a confirmação por e-mail.
                        </p>
                      </div>
                      <Button
                        href="/agenda"
                        variant="primary"
                        className="!bg-[#d10a0a] hover:!bg-[#b00808] !text-white font-oswald font-bold uppercase text-xs tracking-widest shrink-0 no-neon"
                      >
                        Ver Eventos do Fim de Semana
                      </Button>
                    </div>
                  )}
                </div>

                {/* CAMPANHA 2: JUNTE E GANHE */}
                {(() => {
                  const promoJG = promocoes.find((p: any) => p.tipo === 'Pontos') || {
                    id: 'promo_junte_ganhe',
                    nome: 'Junte e Ganhe',
                    descricao: 'Acumule pontos em suas compras no Upgrade Club (20 pts antecipado / 10 pts balcão). Ao atingir 100 pontos você ganha 1 ingresso VIP para utilizar em qualquer sábado.',
                    regras: { pontosResgate: 100 },
                    beneficio: { tipo: 'Ingresso VIP (Qualquer Sábado)', diasValidos: ['Sábados'] }
                  };
                  const metaPontos = promoJG.regras?.pontosResgate || 100;
                  const faltam = Math.max(0, metaPontos - points);
                  const progressPct = Math.min(100, (points / metaPontos) * 100);

                  return (
                    <div className="bg-gradient-to-br from-[#0A0A0A] to-black border border-[#06B6D4]/30 p-6 md:p-8 rounded-xl shadow-lg">
                      <div className="flex flex-col lg:flex-row gap-8 items-center lg:items-start">
                        <div className="relative w-32 h-32 flex-shrink-0">
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="font-alfa text-4xl text-white">
                              {points.toLocaleString()}
                            </span>
                            <span className="font-oswald uppercase text-[#06B6D4] tracking-widest text-[10px] mt-1">
                              Pontos
                            </span>
                          </div>
                          <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 100 100">
                            <defs>
                              <linearGradient id="grad-jg" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#06B6D4" />
                                <stop offset="100%" stopColor="#0284c7" />
                              </linearGradient>
                            </defs>
                            <circle cx="50" cy="50" r="48" fill="transparent" stroke="#ffffff10" strokeWidth="4" />
                            <circle cx="50" cy="50" r="48" fill="transparent" stroke="url(#grad-jg)" strokeWidth="5" strokeDasharray="301.59" strokeDashoffset={301.59 - (301.59 * progressPct) / 100} className="transition-all duration-1000" style={{ filter: "drop-shadow(0px 0px 4px rgba(6, 182, 212, 0.5))" }} />
                          </svg>
                        </div>
                        <div className="flex-1 text-center lg:text-left">
                          <h3 className="font-oswald font-bold text-2xl uppercase tracking-widest text-white mb-2">{promoJG.nome}</h3>
                          <p className="font-barlow text-gray-400 mb-4">{promoJG.descricao}</p>
                          <p className="font-oswald uppercase tracking-widest text-xs text-gray-300 mb-6">
                            Faltam <strong className="text-[#06B6D4] text-lg">{faltam}</strong> pontos para ganhar 1 VIP em qualquer sábado.
                          </p>
                          
                          {faltam === 0 ? (
                            <div className="bg-[#06B6D4]/10 border border-[#06B6D4]/30 p-5 rounded-lg text-left">
                              <h4 className="font-oswald font-bold uppercase text-[#06B6D4] mb-2 flex items-center gap-2">
                                <i className="ph-fill ph-ticket"></i> Benefício Liberado: VIP para Qualquer Sábado
                              </h4>
                              <p className="text-sm font-barlow text-gray-300 mb-4">
                                Parabéns! Você alcançou {metaPontos} pontos e pode gerar seu voucher agora. Válido para qualquer sábado.
                              </p>
                              
                              <div className="space-y-4 mb-4">
                                <label className="block font-oswald text-gray-400 uppercase tracking-widest text-xs">Selecione o Evento de Sábado:</label>
                                <Select id="reward-event" options={[{ value: "", label: "Selecione uma festa..." }, ...vipEvents.map((evt) => ({ value: evt.date, label: `${evt.emoji} ${evt.title} (${evt.formattedDate})` }))]} />
                              </div>
                              
                              <Button onClick={() => handleResgateVip(promoJG)} variant="primary" fullWidth className="!bg-[#d10a0a] hover:!bg-[#b00808] !text-white no-neon" icon={<i className="ph-fill ph-whatsapp-logo"></i>}>
                                Gerar e Validar o Voucher
                              </Button>
                            </div>
                          ) : (
                            <div className="bg-white/5 border border-white/10 p-4 rounded-lg text-center flex flex-col items-center">
                              <i className="ph-duotone ph-lock-key text-3xl text-gray-600 mb-2"></i>
                              <span className="font-oswald uppercase text-gray-500 text-sm tracking-widest">Resgate Bloqueado (Necessário {metaPontos} Pontos)</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* RESUMO DAS DEMAIS PROMOÇÕES VIGENTES DO CLUBE */}
                <div className="bg-[#0A0A0A] border border-white/10 p-6 md:p-8 rounded-xl shadow-lg">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                    <div>
                      <h3 className="font-oswald font-bold text-xl uppercase tracking-widest text-white">
                        Outras Promoções Vigentes
                      </h3>
                      <p className="font-barlow text-xs text-gray-400 mt-1">
                        Consulte os benefícios ativos no site e no balcão PDV.
                      </p>
                    </div>
                    <Button href="/promocoes" variant="secondary" className="text-xs font-oswald uppercase tracking-widest">
                      Ver Página de Promoções
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {officialPromos
                      .filter((p) => p.id !== 'promo_replay' && p.id !== 'promo_junte_ganhe')
                      .map((p) => (
                        <div
                          key={p.id}
                          className="bg-black border rounded-lg p-4 flex flex-col justify-between gap-3"
                          style={{ borderColor: `${p.color}40` }}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <h4 className="font-alfa text-base uppercase" style={{ color: p.color }}>
                                {p.nome}
                              </h4>
                              <span
                                className="font-oswald text-[10px] font-bold uppercase px-2 py-0.5 rounded"
                                style={{ backgroundColor: `${p.color}18`, color: p.color }}
                              >
                                {p.tag}
                              </span>
                            </div>
                            <p className="font-barlow text-xs text-gray-300 leading-relaxed">
                              {p.descricaoPDV}
                            </p>
                          </div>
                          {p.id === 'promo_upgrade_boy' && (
                            <a
                              href={p.buttonLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded font-oswald text-[11px] uppercase tracking-wider font-bold text-black bg-[#A855F7] hover:bg-white transition-colors"
                            >
                              <i className="ph-fill ph-whatsapp-logo text-sm"></i>
                              Cadastrar via WhatsApp
                            </a>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              {/* HISTÓRICO DE VOUCHERS: Todos os vouchers legados/emitidos constam como Expirado */}
              <div className="h-full bg-white/5 border border-white/10 p-6 md:p-8 text-left mt-8 rounded-xl shadow-lg">
                <h3 className="font-oswald font-bold text-lg md:text-xl uppercase mb-6 flex items-center gap-3 text-[#d10a0a]">
                  <i className="ph-fill ph-ticket text-[#d10a0a]"></i> Histórico de Vouchers
                </h3>

                <div className="space-y-4">
                  {unifiedHistory && unifiedHistory.filter((i: any) => i.type === "Voucher").length > 0 ? (
                    unifiedHistory.filter((i: any) => i.type === "Voucher").map((item: any, index: number) => {
                      return (
                        <div key={item.code || index} className="border-l-4 border-l-red-500 bg-black p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 rounded-r">
                          <div>
                            <span className="text-xs font-oswald text-gray-500 uppercase tracking-widest block mb-1">
                              VOUCHER • GERADO EM: {item.date}
                            </span>
                            <h4 className="font-oswald font-bold uppercase text-white tracking-wide">
                              CÓDIGO: {item.code}
                            </h4>
                            <p className="text-sm font-barlow text-gray-400 mt-1">
                              {item.title}
                            </p>
                          </div>
                          <Badge variant="danger">
                            Expirado
                          </Badge>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-12 text-gray-500 font-oswald uppercase tracking-widest text-sm border border-white/5 bg-black/40 rounded border-dashed">
                      Você ainda não possui nenhum voucher no histórico.
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
    </>
  );
}
