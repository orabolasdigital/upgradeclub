import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import * as fs from 'fs';

async function run() {
  try {
    const configPath = './firebase-applet-config.json';
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    
    // Check if we can use admin-like get/set but on client SDK
    const apps = getApps();
    const app = apps.length ? apps[0] : initializeApp(config);
    const db = getFirestore(app);
    
    console.log("Fallback db initialized. Attempting to read crm_config/settings...");
    
    const docRef = doc(db, "crm_config", "settings");
    try {
      const snap = await getDoc(docRef);
      console.log("Read successful!");
      console.log("Document data exists:", snap.exists());
      if (snap.exists()) {
        console.log("Data:", snap.data());
      }
    } catch (err: any) {
      console.error("Read failed with error:", err.message);
    }
  } catch (err: any) {
    console.error("Initialization / run error:", err);
  }
}

run();
