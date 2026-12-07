import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, setDoc, doc } from 'firebase/firestore';
import fs from 'fs';
import path from 'path';

const firebaseConfig = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const publicDrivePath = path.join(process.cwd(), 'public', 'drive');
  if (!fs.existsSync(publicDrivePath)) return;
  
  const folders = fs.readdirSync(publicDrivePath);

  // Clear existing items in firestore that start with /drive to avoid duplicates
  // Not bothering with full clear, just use deterministic ID
  for (const folder of folders) {
      const folderPath = path.join(publicDrivePath, folder);
      if (fs.statSync(folderPath).isDirectory()) {
         const files = fs.readdirSync(folderPath);
         for (const file of files) {
            const stat = fs.statSync(path.join(folderPath, file));
            const url = `/drive/${folder}/${file}`;
            const id = url.replace(/\//g, '_').replace(/\./g, '_');
            
            await setDoc(doc(db, 'drive_files', id), {
               name: file,
               url: url,
               type: 'image',
               folder: folder,
               size: stat.size,
               createdAt: new Date()
            });
            console.log(`Added config for ${url}`);
         }
      }
  }
}

run();
