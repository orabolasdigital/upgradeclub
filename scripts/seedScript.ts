import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, setDoc } from 'firebase/firestore';

const app = initializeApp({
  projectId: "gen-lang-client-0089905952",
  appId: "1:458369863669:web:08a366eab59b2cc7dcdabc",
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "gen-lang-client-0089905952.firebaseapp.com",
  storageBucket: "gen-lang-client-0089905952.firebasestorage.app",
  messagingSenderId: "458369863669"
});
const db = getFirestore(app, "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6");

import { EVENTS_DB } from './src/data/events.js';

async function seed() {
  console.log("Seeding Events into Firebase...");
  const eventsCollection = collection(db, 'events');
  let count = 0;
  for (const [key, item] of Object.entries(EVENTS_DB)) {
    const defaultEvent = {
        title: item.name,
        frequencyType: 'semanal',
        dayOfWeek: '5',
        weekOfMonth: ['1'],
        selectedDates: [],
        specificDate: '',
        startTime: item.time.split(' às ')[0].replace('h', ':00'),
        endTime: item.time.includes('às') ? item.time.split(' às ')[1].replace('h', ':00') : '23:00',
        priceAdvance: item.sitePrice?.toString() || '60',
        priceDoor: item.doorPrice?.toString() || '70',
        promo: item.promo || '',
        estimatedAudience: '40',
        color: item.color || '#ff4d00',
        description: item.description || '',
        emoji: item.emoji || '🔥',
        imageUrl: item.image || '',
        highlight: item.highlight || '',
        audience: item.audience || '',
        hashtags: '#rgbarclub #evento',
        tags: (item.tags || []).join(', '),
        createdAt: Date.now()
    };
    
    // Configura regras para dia da semana e semana do mês
    const lowerKey = key.toLowerCase();
    if(key === 'Hot Men') { defaultEvent.dayOfWeek = '3'; }
    else if(key === 'Stank Gear') { defaultEvent.dayOfWeek = '4'; }
    else if(key === 'Hard Play') { defaultEvent.dayOfWeek = '0'; }
    else if(lowerKey.includes('full fisters')) { defaultEvent.dayOfWeek = '5'; defaultEvent.weekOfMonth = ['1']; }
    else if(lowerKey.includes('blind control')) { defaultEvent.dayOfWeek = '5'; defaultEvent.weekOfMonth = ['2']; }
    else if(lowerKey.includes('all leather')) { defaultEvent.dayOfWeek = '5'; defaultEvent.weekOfMonth = ['3']; }
    else if(lowerKey.includes('truck beer')) { defaultEvent.dayOfWeek = '5'; defaultEvent.weekOfMonth = ['4']; }
    else if(lowerKey.includes('gang bang')) { defaultEvent.dayOfWeek = '5'; defaultEvent.weekOfMonth = ['5']; }
    
    // Sabados
    else if(lowerKey.includes('the hunters')) { defaultEvent.dayOfWeek = '6'; defaultEvent.weekOfMonth = ['1']; }
    else if(lowerKey.includes('piss party')) { defaultEvent.dayOfWeek = '6'; defaultEvent.weekOfMonth = ['2']; }
    else if(lowerKey.includes('fisting night')) { defaultEvent.dayOfWeek = '6'; defaultEvent.weekOfMonth = ['3']; }
    else if(lowerKey.includes('pig rush')) { defaultEvent.dayOfWeek = '6'; defaultEvent.weekOfMonth = ['4']; }
    else if(lowerKey.includes('scat raw')) { defaultEvent.dayOfWeek = '6'; defaultEvent.weekOfMonth = ['4']; }
    else if(lowerKey.includes('red night')) { defaultEvent.dayOfWeek = '6'; defaultEvent.weekOfMonth = ['5']; }
    
    await setDoc(doc(eventsCollection, key.replace(/\s+/g, '')), defaultEvent);
    console.log(`Inserted: ${key}`);
    count++;
  }
  console.log(`Successfully seeded ${count} events.`);
  process.exit(0);
}

seed();
