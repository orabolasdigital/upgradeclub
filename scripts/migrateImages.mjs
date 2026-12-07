import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import sharp from 'sharp';

// Hardcoded known URLs from the project
const eventsImages = [
  "https://static.wixstatic.com/media/02c8e0_dce67a0a8ec34c01ba34a89a2661161a~mv2.jpeg",
  "https://static.wixstatic.com/media/02c8e0_16307c78b6e542cc95814f31d2c78dbf~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_e60a2bb834894462aef8f4697432bd04~mv2.jpg",
  "https://static.wixstatic.com/media/02c8e0_0f142ffee2444f7f965df7fca76b71d3~mv2.jpeg",
  "https://static.wixstatic.com/media/02c8e0_4b6ceef1140349a8b32d6275d2dcbc25~mv2.jpeg",
  "https://static.wixstatic.com/media/02c8e0_c8446ec1fc734362a0c76e26d4daee74~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_68a62aa018cc4b1fa6a65442b4043639~mv2.jpeg",
  "https://static.wixstatic.com/media/02c8e0_7d8df224e8ab4d4a896ca6b81b9b6a23~mv2.jpeg",
  "https://static.wixstatic.com/media/02c8e0_9576a965f6384942802f0b0205e961f5~mv2.jpeg",
  "https://static.wixstatic.com/media/02c8e0_0fec8ce8eb9d45f89d3eaf93178ecdfd~mv2.jpeg",
  "https://static.wixstatic.com/media/02c8e0_d418f3d22a2247038bfa14a75eb3ab1c~mv2.jpg",
  "https://static.wixstatic.com/media/02c8e0_a4090525057640618db8853369efec4f~mv2.jpg",
  "https://static.wixstatic.com/media/02c8e0_ecaa628ca6a74aa883f5e23204a9a24b~mv2.jpeg",
  "https://static.wixstatic.com/media/02c8e0_b80a4b15c87048089d9ac4a5b031c94d~mv2.jpeg"
];

const generalAssets = [
  "https://static.wixstatic.com/media/02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_828fd01433ce4d5bb2d182d97e1da38b~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_1977bb9aaf1b4eddb9806e72ca2bdcb5~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_81be3184fe70431095ba6d6100713ea3~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_47958aeb77974790b407fb4e8dbc991e~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_00bf771362cf4af1a8dfe92399626435~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_8ae87e6a29f241dd8404b42d4bea499f~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_721825a8629b47ab9605890832545426~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_569ca6e10a9a426e9514fc8035ce7fae~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_fb337c9f2d8b43b1a06fddf27a3f6fc6~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_0e82c4232b4d48bc998c61ba880452a1~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_aab9a0ac7cee49f9871f231f7d1963c0~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_baec63469d9944b18e3b186e895a8355~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_e6ce056eb2e4436ebc1e75ce08a02cd3~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_4b3b3167aeeb48bcba5b9601da67dadf~mv2.jpg",
  "https://static.wixstatic.com/media/02c8e0_d67fd8e16aa64dcf896bce8673dbafa3~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_1fecd3b8757b418fbee50f42bde7a601~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_1f4eb550d742439dac829bac02492b83~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_2015fccdc39d4f01aa413e7dafc84140~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_c1ff552d8bb9443dbe3691148376ee05~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_381dbae36aaf416fb4b854bb7c955182~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_0bbffe34d5bd48979e5bf25986c1b0bd~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_315abb343fa74b1dae3922ea8364d6af~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_22d67b31907e4feea645409b7d37dfad~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_92e66290349d407f8d4ba326b0c5e04e~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_1c69752008da4d7881259c144517fb82~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_2fb0db76e43c4895a48a66a2f3b5aa6e~mv2.png"
];

const combosImages = [
  "https://static.wixstatic.com/media/02c8e0_6b432159620c47b0bd7ae48457fae42a~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_ee15f3ef427a46449b5bdafdbc4a96a0~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_08a16f3d2aa54bc895968b8c9b9f3c90~mv2.png",
  "https://static.wixstatic.com/media/02c8e0_96a5f3a26eca42e49905a9d2000b9ffc~mv2.png"
];

async function downloadAndConvert(url, folderName, index) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Status " + res.status);
    const buffer = await res.buffer();
    
    // Hash url or use index to name file
    const match = url.match(/([^/]+)\~mv2\.(png|jpeg|jpg|webp)/);
    let name = match ? match[1] : `image_${index}`;
    // Simplify name
    name = name.replace('02c8e0_', '');

    const finalPath = path.join(process.cwd(), 'public', 'drive', folderName, `${name}.webp`);
    
    // Ensure dir exists
    fs.mkdirSync(path.dirname(finalPath), { recursive: true });

    // Use Sharp to convert
    await sharp(buffer).webp({ quality: 85 }).toFile(finalPath);
    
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
    // Array to set to remove duplicates
    const uniqueList = Array.from(new Set(list));
    for (let i = 0; i < uniqueList.length; i++) {
       const u = uniqueList[i];
       const r = await downloadAndConvert(u, folder, i);
       if (r) urlMap[r.url] = r.newUrl;
    }
  };

  await processList(eventsImages, 'Eventos');
  await processList(generalAssets, 'Geral');
  await processList(combosImages, 'Produtos');

  console.log("Replacing URLs in source files...");

  const filesToReplace = [
     'src/data/events.ts',
     'src/data/assets.ts',
     'src/data/defaultCombos.ts',
     'src/lib/homeLogic.ts',
     'src/lib/homeLogic2.ts'
  ];

  for (const f of filesToReplace) {
     const fp = path.join(process.cwd(), f);
     if (fs.existsSync(fp)) {
        let content = fs.readFileSync(fp, 'utf8');
        for (const [oldUrl, newUrl] of Object.entries(urlMap)) {
           // Replace global
           content = content.split(oldUrl).join(newUrl);
        }
        // Also just directly replace any missed old format
        fs.writeFileSync(fp, content);
     }
  }

  console.log("Migration complete!");
}

run();
