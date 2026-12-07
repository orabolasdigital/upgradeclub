import fs from 'fs';
import path from 'path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

// Setup admin
process.env.FIREBASE_PROJECT_ID = 'ai-studio-2ef709c0-b960-4288-948f-13cd703217a6';
const serviceAccount = JSON.parse(process.env.FIREBASE_PRIVATE_KEY || '{}');

initializeApp({
  credential: cert(serviceAccount),
  storageBucket: `${process.env.FIREBASE_PROJECT_ID}.appspot.com` // might need firebasestorage.app
});

const db = getFirestore();
const bucket = getStorage().bucket();

async function uploadFile(localPath: string, folder: string, originalUrl?: string): Promise<string> {
    const fileName = path.basename(localPath);
    const destination = `media/${Date.now()}_${fileName}`;
    await bucket.upload(localPath, { destination, metadata: { contentType: 'image/jpeg' } });
    
    // Make public
    const file = bucket.file(destination);
    await file.makePublic();
    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${destination}`;

    await db.collection('drive_files').add({
        name: fileName,
        url: publicUrl,
        storagePath: destination,
        createdAt: Date.now(),
        folder: folder,
        type: 'image/jpeg',
    });
    return publicUrl;
}

// We will scan src/lib/homeLogic.ts and src/lib/homeLogic2.ts
const tsFiles = [
    { file: 'src/lib/homeLogic.ts', folder: 'Início' }, 
    { file: 'src/lib/homeLogic2.ts', folder: 'Início' }
];

async function scanAndUpload() {
    let urlMap = new Map<string, string>();
    for (const item of tsFiles) {
        if (!fs.existsSync(item.file)) continue;
        let content = fs.readFileSync(item.file, 'utf8');
        
        // Find URLs that look like /media/... or https://static.wix...
        const regex = /(?:\/media\/wix|https:\/\/static\.wixstatic\.com\/media\/)[a-zA-Z0-9_~.\-]+/g;
        const matches = content.match(regex);
        
        if (matches) {
            for (const match of Array.from(new Set(matches))) {
                if (urlMap.has(match)) continue;
                
                try {
                    let publicUrl = "";
                    if (match.startsWith('/media/')) {
                        const localPath = path.join(process.cwd(), 'public', match);
                        console.log("Uploading local file", localPath);
                        publicUrl = await uploadFile(localPath, item.folder, match);
                    } else if (match.startsWith('https://')) {
                        // Download from wix
                        const res = await fetch(match);
                        const buffer = await res.arrayBuffer();
                        const tmpPath = `/tmp/temp_${Date.now()}.jpg`;
                        fs.writeFileSync(tmpPath, Buffer.from(buffer));
                        publicUrl = await uploadFile(tmpPath, item.folder, match);
                    }
                    console.log("Uploaded to", publicUrl);
                    urlMap.set(match, publicUrl);
                } catch(err) {
                    console.error("Error migrating", match, err);
                }
            }
        }
    }
    
    for (const item of tsFiles) {
        if (!fs.existsSync(item.file)) continue;
        let content = fs.readFileSync(item.file, 'utf8');
        let modified = false;
        urlMap.forEach((newUrl, oldUrl) => {
            if (content.includes(oldUrl)) {
                content = content.replaceAll(oldUrl, newUrl);
                modified = true;
            }
        });
        if (modified) {
            fs.writeFileSync(item.file, content);
            console.log("Updated", item.file);
        }
    }
}

scanAndUpload().then(() => console.log("Done")).catch(console.error);
