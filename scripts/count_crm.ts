import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

async function count() {
  try {
    const configPath = 'firebase-applet-config.json';
    if (!fs.existsSync(configPath)) {
      console.log('No firebase configuration found!');
      process.exit(1);
    }
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    
    // Use precise configuration keys matching the JSON config
    const firebaseConfig = {
      apiKey: config.apiKey,
      authDomain: config.authDomain,
      projectId: config.projectId,
      storageBucket: config.storageBucket,
      messagingSenderId: config.messagingSenderId,
      appId: config.appId,
    };

    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app, config.firestoreDatabaseId || '(default)');
    
    console.log('Fetching contacts without auth...');
    const snap = await getDocs(collection(db, 'crm_contatos'));
    console.log(`=== DATABASE STATS ===`);
    console.log(`Total documents in crm_contatos: ${snap.size}`);

    const channels: Record<string, number> = {};
    const tagsMap: Record<string, number> = {};
    const sources: Record<string, number> = {};

    snap.forEach((doc: any) => {
      const data = doc.data();
      const canais = data.canais || [];
      const tags = data.tags || [];
      const sf = data.sourceFile || "undefined";

      canais.forEach((c: string) => {
        channels[c] = (channels[c] || 0) + 1;
      });
      tags.forEach((t: string) => {
        tagsMap[t] = (tagsMap[t] || 0) + 1;
      });
      sources[sf] = (sources[sf] || 0) + 1;
    });

    console.log(`Channels distribution:`, JSON.stringify(channels, null, 2));
    console.log(`Tags distribution:`, JSON.stringify(tagsMap, null, 2));
    console.log(`Sources distribution:`, JSON.stringify(sources, null, 2));

    console.log(`Sample document structure (first 2):`);
    let count = 0;
    snap.forEach((doc) => {
        if (count < 2) {
            console.log(`Doc ID: ${doc.id}`);
            console.log(JSON.stringify(doc.data(), null, 2));
            count++;
        }
    });

    process.exit(0);
  } catch (error) {
    console.error('Error counting:', error);
    process.exit(1);
  }
}

count();
