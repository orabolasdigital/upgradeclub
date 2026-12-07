import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:714023951034:web:90fd7f32d3fc148f0dc083",
  measurementId: "G-5MN6Q706MV"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "rgbarclub");

async function main() {
  console.log('Fetching guides...');
  const guidesSnap = await getDocs(collection(db, 'guides'));
  const guides = [];
  guidesSnap.forEach(d => {
    guides.push({ id: d.id, ...d.data() });
  });

  console.log(`Fetched ${guides.length} guides.`);
  fs.writeFileSync('scripts/firestore_guides_dump.json', JSON.stringify(guides, null, 2), 'utf8');

  console.log('Fetching events...');
  const eventsSnap = await getDocs(collection(db, 'events'));
  const events = [];
  eventsSnap.forEach(d => {
    events.push({ id: d.id, ...d.data() });
  });
  console.log(`Fetched ${events.length} events.`);
  fs.writeFileSync('scripts/firestore_events_dump.json', JSON.stringify(events, null, 2), 'utf8');

  console.log('Done!');
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
