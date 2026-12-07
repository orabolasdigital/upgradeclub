import { initializeApp } from 'firebase/app';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { getFirestore, collection, getDocs, addDoc, doc, updateDoc } from 'firebase/firestore';
import fs from 'fs';
import path from 'path';

// Parse config directly from firebase-applet-config.json
const raw = fs.readFileSync('firebase-applet-config.json', 'utf8');
const config = JSON.parse(raw);

const app = initializeApp(config);
const db = getFirestore(app);
const storage = getStorage(app);

async function downloadWixImageAsBuffer(url: string) {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch image");
    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
}

async function run() {
    console.log("Starting Wix images migration...");

    // Find all hardcoded occurrences in source code
    const wixUrlRegex = /https:\/\/static\.wixstatic\.com\/media\/[a-zA-Z0-9_~]+\.(jpeg|jpg|png|gif|webp)/g;
    
    const tsFiles = [
        'src/lib/homeLogic.ts',
        'src/lib/homeLogic2.ts',
        'src/components/layout/Header.tsx',
        'src/components/layout/Layout.tsx'
    ];

    const urlMap = new Map<string, string>(); // Original Wix URL to new Storage URL
    let uploadedCount = 0;

    for (const file of tsFiles) {
        if (!fs.existsSync(file)) continue;
        const content = fs.readFileSync(file, 'utf8');
        const matches = content.match(wixUrlRegex);
        
        if (matches) {
            for (const url of Array.from(new Set(matches))) {
                if (urlMap.has(url)) continue;
                
                try {
                    console.log("Downloading", url);
                    const buf = await downloadWixImageAsBuffer(url);
                    const ext = url.split('.').pop() || 'webp';
                    const fileName = `media/wix_${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;
                    const sRef = storageRef(storage, fileName);
                    
                    console.log("Uploading to Storage:", fileName);
                    await uploadBytes(sRef, new Uint8Array(buf), { contentType: `image/${ext}` });
                    const newUrl = await getDownloadURL(sRef);
                    urlMap.set(url, newUrl);
                    
                    // Add to Drive
                    await addDoc(collection(db, 'drive_files'), {
                        name: `wix_${Date.now()}.${ext}`,
                        url: newUrl,
                        storagePath: fileName,
                        createdAt: Date.now(),
                        folder: 'Início',
                        size: buf.length,
                        type: `image/${ext}`
                    });
                    
                    uploadedCount++;
                } catch (e: any) {
                    console.error("Failed to migrate URL:", url, e.message);
                }
            }
        }
    }

    if (uploadedCount > 0) {
        console.log("Rewriting source files...");
        for (const file of tsFiles) {
            if (!fs.existsSync(file)) continue;
            let content = fs.readFileSync(file, 'utf8');
            let modified = false;
            for (const [oldUrl, newUrl] of Array.from(urlMap.entries())) {
                if (content.includes(oldUrl)) {
                    content = content.replace(new RegExp(oldUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), newUrl);
                    modified = true;
                }
            }
            if (modified) {
                fs.writeFileSync(file, content);
                console.log("Updated", file);
            }
        }
    } else {
        console.log("No new Wix images found to migrate.");
    }

    console.log("Wix migration completed.");
    process.exit(0);
}

run();
