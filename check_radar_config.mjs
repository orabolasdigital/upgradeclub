import { initializeApp } from 'firebase/app';
import { initializeFirestore, doc, getDoc } from 'firebase/firestore';

const firebaseConfig = {
  projectId: 'rgbarclub',
  appId: '1:dummy:web:dummy'
};
const app = initializeApp(firebaseConfig);
const db = initializeFirestore(app, { experimentalForceLongPolling: true }, 'rgbarclub');

async function test() {
  const s = await getDoc(doc(db, 'settings', 'home_config'));
  if (s.exists()) {
    const d = s.data();
    console.log('Keys in settings/home_config:', Object.keys(d));
    if (d.radarWeeklySchedule) {
      console.log('radarWeeklySchedule keys (DOWs):', Object.keys(d.radarWeeklySchedule));
      console.log('Sample DOW 6 (Sabado):', JSON.stringify(d.radarWeeklySchedule['6'] || []));
      console.log('Sample DOW 5 (Sexta):', JSON.stringify(d.radarWeeklySchedule['5'] || []));
    }
  } else {
    console.log('Doc settings/home_config not found');
  }
}
test().catch(console.error);
