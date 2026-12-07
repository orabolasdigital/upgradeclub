import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import sharp from 'sharp';

const galleryImages = [
  'https://static.wixstatic.com/media/02c8e0_d67fd8e16aa64dcf896bce8673dbafa3~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_104389c1e58b41a2a07cade755dd9126~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_0e82c4232b4d48bc998c61ba880452a1~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_3011c3c7d9b8473382dd70ca4d031d9e~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_5be76fb4f64c4e5b93544775b7bcae2c~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_1f886ed12ad44899a8cae02545780faa~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_c6519a5f7615441dbcdf1bea3ef1de2f~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_dc249d11226f42909527b4a06ef24328~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_aab9a0ac7cee49f9871f231f7d1963c0~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_46ccb5b37e894dfcb2fe3780c4e89daf~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_13129f3ee51543ca8cdc823611a952e3~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_d0d66f490157441fbcca589f3af59500~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_0ca00bc2a3c74746a6e0067fe9fdcf86~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_e6ce056eb2e4436ebc1e75ce08a02cd3~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_9e336cc9de3c4af59b0745fb3d9aedbf~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_1d58054e22a448209812c26c2ce32e4b~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_d9ef7ebad6824d78aa37470068e725db~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_3e9646fd5e484b26af84b63b189a6dad~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_267d974c9b5249eb928728c125c0f4e1~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_c3fa0fe030f94e5fa04b754eecd3221e~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_a7410c7cc14b4aed8c3c7a3a9427b16f~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_7015e4ae42cc4c1f8039f7e03f43080a~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_c30174535e184b948c2e19308f081809~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_baec63469d9944b18e3b186e895a8355~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_5c544a4128a24e0d8da7194afd87f6d8~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_89dc26bbe478438dbd4c5b3d99af5a1a~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_d551d79cf2a54c72b618fa70b6e4196c~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_3debce5cf89d44e4aa8fa9f9d962ac27~mv2.png'
];

const aboutImages = [
  'https://images.unsplash.com/photo-1544254881-224422204cc1?q=80&w=800&auto=format&fit=crop',
  'https://static.wixstatic.com/media/02c8e0_5db20ea4bfff41b38e0f6c2dc28abac9~mv2.jpg'
];

const homeImages = [
  'https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png',
  'https://static.wixstatic.com/media/02c8e0_c854629dfb254da99b483fbb44330349~mv2.png/v1/fill/w_1200,h_1200,al_c,q_90/orabolasdigital-logo-sem-fundo.png'
];

async function downloadAndConvert(url, folderName, index) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Status " + res.status);
    const buffer = await res.arrayBuffer();
    
    // Hash url or use index to name file
    const match = url.match(/([^/]+)\~mv2\.(png|jpeg|jpg|webp)/);
    let name = match ? match[1] : `image_${index}_${Math.random().toString(36).substring(7)}`;
    // Simplify name
    name = name.replace('02c8e0_', '');
    if (url.includes('unsplash')) name = `unsplash_${index}`;

    const finalPath = path.join(process.cwd(), 'public', 'drive', folderName, `${name}.webp`);
    
    // Ensure dir exists
    fs.mkdirSync(path.dirname(finalPath), { recursive: true });

    // Use Sharp to convert
    await sharp(Buffer.from(buffer)).webp({ quality: 85 }).toFile(finalPath);
    
    console.log(`Saved: /drive/${folderName}/${name}.webp`);
    
    return { url, newUrl: `/drive/${folderName}/${name}.webp` };
  } catch(e) {
    console.error("Failed to download", url, e);
    return null;
  }
}

async function run() {
  const urlMap = {};

  const processList = async (list, folder) => {
    const uniqueList = Array.from(new Set(list));
    for (let i = 0; i < uniqueList.length; i++) {
       const u = uniqueList[i];
       const r = await downloadAndConvert(u, folder, i);
       if (r) urlMap[r.url] = r.newUrl;
    }
  };

  await processList(galleryImages, 'Gallery');
  await processList(aboutImages, 'About');
  await processList(homeImages, 'Home');

  console.log("Replacing URLs in source files...");

  const filesToReplace = [
     'src/components/admin/AdminGalleryConfig.tsx',
     'src/components/admin/AdminHomeConfig.tsx',
     'src/components/layout/Layout.tsx',
     'src/components/admin/automations/AutomationsFlowEditor.tsx',
     'src/components/layout/Header.tsx',
     'src/components/layout/Footer.tsx',
     'src/pages/Sobre.tsx'
  ];

  for (const f of filesToReplace) {
     const fp = path.join(process.cwd(), f);
     if (fs.existsSync(fp)) {
        let content = fs.readFileSync(fp, 'utf8');
        for (const [oldUrl, newUrl] of Object.entries(urlMap)) {
           content = content.split(oldUrl).join(newUrl);
        }
        fs.writeFileSync(fp, content);
     }
  }

  console.log("Migration 2 complete!");
}

run();
