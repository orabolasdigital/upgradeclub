import { setDoc, doc } from 'firebase/firestore';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { adminSave } from '../../utils/adminApi';
import {
  OFFICIAL_EVENTS,
  OFFICIAL_OPERATION_DAYS,
  OFFICIAL_RADAR_SCHEDULE,
  OFFICIAL_RADAR_CLOSED_DAYS,
} from '../../data/officialSchedule';
import { DEFAULT_CLIPPING_ITEMS, ClippingItem } from '../../data/defaultClipping';
import { OFFICIAL_TESTIMONIALS, TestimonialItem } from '../../data/officialTestimonials';
import { BRAND_LOGOS } from '../../data/assets';
import { OFFICIAL_GALLERY_CATEGORIES } from '../../data/officialGallery';

export async function ensureFirebaseAdminAuth(): Promise<void> {
  if (auth.currentUser && auth.currentUser.emailVerified) {
    return;
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(auth, provider);
}

function sanitizeDocId(raw: string, fallbackPrefix: string, idx: number): string {
  const cleaned = String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 96);
  return cleaned || `${fallbackPrefix}_${String(idx + 1).padStart(2, '0')}`;
}

export async function seedAgendaEvents(): Promise<{ savedCount: number; errors: string[] }> {
  let savedCount = 0;
  const errors: string[] = [];

  for (const ev of OFFICIAL_EVENTS) {
    const payload: Record<string, any> = {
      ...ev,
      createdBy: 'admin_official_seed',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    delete payload.id;

    try {
      const res = await adminSave('events', ev.id, payload);
      if (res?.success) {
        savedCount++;
        continue;
      }
      await setDoc(doc(db, 'events', ev.id), payload, { merge: true });
      savedCount++;
    } catch (err: any) {
      errors.push(`${ev.title}: ${err?.message || String(err)}`);
    }
  }

  return { savedCount, errors };
}

export async function syncClippingCollection(items: Partial<ClippingItem>[] = DEFAULT_CLIPPING_ITEMS): Promise<number> {
  let savedCount = 0;
  const now = Date.now();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item || !item.title || !item.url) continue;
    const docId = sanitizeDocId(
      item.id || `clip_${String(i + 1).padStart(2, '0')}_${item.portal || ''}_${item.title || ''}`,
      'clip',
      i
    );
    const payload = {
      order: Number(item.order ?? i + 1),
      portal: String(item.portal || 'Mídia').slice(0, 120),
      title: String(item.title || '').slice(0, 240),
      url: String(item.url || '').slice(0, 1000),
      date: String(item.date || '').slice(0, 30),
      img: String(item.img || '').slice(0, 1500),
      desc: String(item.desc || '').slice(0, 1000),
      status: String(item.status || 'Ativo') === 'Inativo' ? 'Inativo' : 'Ativo',
      stars: Math.min(5, Math.max(1, Number(item.stars) || 5)),
      createdAt: now,
      updatedAt: now,
    };

    try {
      const res = await adminSave('clipping', docId, payload);
      if (res?.success) {
        savedCount++;
        continue;
      }
      await setDoc(doc(db, 'clipping', docId), payload, { merge: true });
      savedCount++;
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `clipping/${docId}`);
    }
  }

  return savedCount;
}

export async function syncDepoimentosCollection(items: Partial<TestimonialItem>[] = OFFICIAL_TESTIMONIALS): Promise<number> {
  let savedCount = 0;
  const now = Date.now();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item || !item.name || !item.text) continue;
    const docId = sanitizeDocId(
      item.id || `dep_${String(i + 1).padStart(2, '0')}_${item.name || ''}`,
      'dep',
      i
    );
    const payload = {
      order: Number(item.order ?? i + 1),
      name: String(item.name || '').slice(0, 120),
      role: String(item.role || 'Google Review').slice(0, 160),
      stars: Math.min(5, Math.max(1, Number(item.stars) || 5)),
      source: String(item.source || 'Google').slice(0, 60),
      text: String(item.text || '').slice(0, 2000),
      status: String(item.status || 'Ativo') === 'Inativo' ? 'Inativo' : 'Ativo',
      createdAt: now,
      updatedAt: now,
    };

    try {
      const res = await adminSave('depoimentos', docId, payload);
      if (res?.success) {
        savedCount++;
        continue;
      }
      await setDoc(doc(db, 'depoimentos', docId), payload, { merge: true });
      savedCount++;
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `depoimentos/${docId}`);
    }
  }

  return savedCount;
}

export async function seedOfficialHomeConfig(): Promise<boolean> {
  const payload = {
    operationTitle: 'FUNCIONAMENTO',
    operationDays: OFFICIAL_OPERATION_DAYS,
    radarClosedDays: OFFICIAL_RADAR_CLOSED_DAYS,
    radarWeeklySchedule: OFFICIAL_RADAR_SCHEDULE,
    testimonialsTitle: 'DEPOIMENTOS',
    testimonials: OFFICIAL_TESTIMONIALS,
    mediaTitle: 'NA MÍDIA',
    mediaLinks: DEFAULT_CLIPPING_ITEMS,
    logo: BRAND_LOGOS.horizontalWhite,
    footerLogo: BRAND_LOGOS.horizontalWhite,
    ageGateLogo: BRAND_LOGOS.squareColor,
    footerText: 'Somos o melhor e maior Cruising Bar de São Paulo há 17 Anos, só para homens 18+. Ambiente seguro, climatizado e com discrição absoluta.',
    footerSocials: [
      { id: '1', type: 'instagram', link: 'https://www.instagram.com/upgradeclub/' },
      { id: '2', type: 'twitter', link: 'https://x.com/upgradesxclub' },
      { id: '3', type: 'whatsapp', link: 'https://wa.me/5511963517102' },
      { id: '4', type: 'google', link: 'https://www.google.com/search?q=upgrade+club&rlz=1C1ONGR_enBR1143BR1143&oq=upgrade+club&gs_lcrp=EgZjaHJvbWUqBggAEEUYOzIGCAAQRRg7MhUIARAuGEMYrwEYxwEYgAQYigUYjgUyBwgCEAAYgAQyDAgDEAAYFBiHAhiABDIHCAQQABiABDIGCAUQRRg8MgYIBhBFGDwyBggHEEUYPNIBCDI4NTZqMGo3qAIIsAIB&sourceid=chrome&source=chrome.ob&ie=UTF-8#lrd=0x94ce591b68ff1461:0x4e0472854980fed2,3,,,,' },
    ],
    footerHoursText: 'Sexta-feira: 21:00 às 05:00\nSábado: 21:00 às 05:00\nDomingo: 16:00 às 23:00\nSegunda-feira: 16:00 às 23:00\nTerça-feira: Fechado\nQuarta-feira: Fechado\nQuinta-feira: Fechado',
    footerAddress: 'Upgrade Club\nR. Santa Isabel, 198, Vila Buarque, São Paulo, SP, 01221-010\nTelefone: (11) 5469-1960\nWhatsApp: (11) 96351-7102',
    maintenanceText: 'TERÇA, QUARTA E QUINTA FECHADOS PARA DESCANSO',
    maintenanceNotice: {
      enabled: false,
      mode: 'days_of_week',
      daysOfWeek: [2, 3, 4],
      badgeDate: 'COMUNICADO • TERÇA, QUARTA E QUINTA',
      badgeStatus: 'CLUBE FECHADO HOJE',
      title: 'FECHADO PARA',
      highlightWord: 'DESCANSO',
      message: 'Funcionamos às Sextas e Sábados (21h às 05h) e Domingos e Segundas (16h às 23h).',
      returnBadge: 'ABRIMOS SEXTA ÀS 21H',
      agendaButtonText: 'VER AGENDA DA SEMANA →',
      whatsappButtonText: 'DÚVIDAS NO WHATSAPP',
      whatsappNumber: '+5511963517102',
      agendaUrl: '/agenda',
      footerLine1: 'SEXTA E SÁBADO: 21H ÀS 05H • DOMINGO E SEGUNDA: 16H ÀS 23H',
      footerLine2: 'AGUARDAMOS VOCÊ A TODO VAPOR!',
    },
    updatedAt: Date.now(),
  };

  try {
    const res = await adminSave('settings', 'home_config', payload);
    if (res?.success) return true;
  } catch {
    // fallback direct write
  }

  try {
    await setDoc(doc(db, 'settings', 'home_config'), payload, { merge: true });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/home_config');
    return false;
  }
}

export async function seedOfficialClippingAndTestimonials(): Promise<{ clippingCount: number; depoimentosCount: number }> {
  const clippingCount = await syncClippingCollection(DEFAULT_CLIPPING_ITEMS);
  const depoimentosCount = await syncDepoimentosCollection(OFFICIAL_TESTIMONIALS);
  return { clippingCount, depoimentosCount };
}

export async function syncGalleryConfig(): Promise<boolean> {
  const payload = {
    categories: OFFICIAL_GALLERY_CATEGORIES,
    updatedAt: Date.now(),
  };

  try {
    const res = await adminSave('settings', 'gallery_config', payload);
    if (res?.success) return true;
  } catch {
    // fallback direct write
  }

  try {
    await setDoc(doc(db, 'settings', 'gallery_config'), payload, { merge: true });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/gallery_config');
    return false;
  }
}
