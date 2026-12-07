import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import sharp from 'sharp';

const ASSETS_MAP = {
  'c9a924fb8b264b11acdba8b2e5c5cde2': '@rgbarclub-geral-logo.webp',
  '828fd01433ce4d5bb2d182d97e1da38b': '@rgbarclub-geral-favicon.webp',
  '1977bb9aaf1b4eddb9806e72ca2bdcb5': '@rgbarclub-geral-banner.webp',
  '13129f3ee51543ca8cdc823611a952e3': '@rgbarclub-galeria-banner.webp',
  '9576a965f6384942802f0b0205e961f5': '@rgbarclub-agenda-stankgear.webp',
  '0fec8ce8eb9d45f89d3eaf93178ecdfd': '@rgbarclub-agenda-hotmen.webp',
  'dce67a0a8ec34c01ba34a89a2661161a': '@rgbarclub-agenda-hotmen-alt.webp',
  'd418f3d22a2247038bfa14a75eb3ab1c': '@rgbarclub-agenda-fullfisters.webp',
  'a4090525057640618db8853369efec4f': '@rgbarclub-agenda-pigrush.webp',
  'ecaa628ca6a74aa883f5e23204a9a24b': '@rgbarclub-agenda-blindcontrol.webp',
  'b80a4b15c87048089d9ac4a5b031c94d': '@rgbarclub-agenda-fistingnight.webp',
  '71023937154447e6bb18413719d38cc0': '@rgbarclub-agenda-truckbeer.webp',
  '24b3567a82094963bec57ddc376feafd': '@rgbarclub-agenda-hardplay.webp',
  'ad2cd01c17114d93aaed3f7880d65d0d': '@rgbarclub-agenda-thehunters.webp',
  'bc56b0500f434b3c83f8a0e3f0bfb143': '@rgbarclub-agenda-pissparty.webp',
  '5db20ea4bfff41b38e0f6c2dc28abac9': '@rgbarclub-sobre-entrada.webp',
  '677eb9d13e004cc79fb2beec9df2252a': '@rgbarclub-sobre-barsocial.webp',
  '60a3bb31eaf847cb8f0b784aa94e82d7': '@rgbarclub-sobre-loungeprive.webp',
  'b026ae462d7c48f8aa4fa4bed0123cb1': '@rgbarclub-sobre-arenasling.webp',
  '8eec7bf2db9645f78cde727c087961b7': '@rgbarclub-sobre-arenahard.webp',
  'cdfe50de4ee8490a880ab02a11b66802': '@rgbarclub-sobre-anderson.webp',
  '611eaf9ea33e4f71a74d754b2fc5d5d8': '@rgbarclub-sobre-marcelo.webp',
  '5d5b7a1dfa0b41c69c6ac9041a0e9805': '@rgbarclub-sobre-rick.webp',
  '81be3184fe70431095ba6d6100713ea3': '@rgbarclub-sobre-anderson-avatar.webp',
  '47958aeb77974790b407fb4e8dbc991e': '@rgbarclub-sobre-marcelo-avatar.webp',
  '00bf771362cf4af1a8dfe92399626435': '@rgbarclub-sobre-rick-avatar.webp',
  '8ae87e6a29f241dd8404b42d4bea499f': '@rgbarclub-sobre-fachada.webp',
  '721825a8629b47ab9605890832545426': '@rgbarclub-sobre-entrada-antigo.webp',
  '569ca6e10a9a426e9514fc8035ce7fae': '@rgbarclub-sobre-barsocial-antigo.webp',
  'fb337c9f2d8b43b1a06fddf27a3f6fc6': '@rgbarclub-sobre-vestiario.webp',
  '0e82c4232b4d48bc998c61ba880452a1': '@rgbarclub-sobre-arenahard-antigo.webp',
  'aab9a0ac7cee49f9871f231f7d1963c0': '@rgbarclub-sobre-arenasling-antigo.webp',
  'baec63469d9944b18e3b186e895a8355': '@rgbarclub-sobre-loungeprive-antigo.webp',
  'e6ce056eb2e4436ebc1e75ce08a02cd3': '@rgbarclub-sobre-corredorpiss.webp',
  '4b3b3167aeeb48bcba5b9601da67dadf': '@rgbarclub-sobre-banho.webp',
  'd67fd8e16aa64dcf896bce8673dbafa3': '@rgbarclub-sobre-fumodromo.webp',
  '1fecd3b8757b418fbee50f42bde7a601': '@rgbarclub-combo-hot.webp',
  '1f4eb550d742439dac829bac02492b83': '@rgbarclub-combo-dom.webp',
  '2015fccdc39d4f01aa413e7dafc84140': '@rgbarclub-combo-sub.webp',
  'c1ff552d8bb9443dbe3691148376ee05': '@rgbarclub-combo-piss.webp',
  '381dbae36aaf416fb4b854bb7c955182': '@rgbarclub-combo-fist.webp',
  '0bbffe34d5bd48979e5bf25986c1b0bd': '@rgbarclub-combo-hard.webp',
  '16307c78b6e542cc95814f31d2c78dbf': '@rgbarclub-agenda-stankgear-avatar.webp',
  'e60a2bb834894462aef8f4697432bd04': '@rgbarclub-agenda-fullfisters-avatar.webp',
  '0f142ffee2444f7f965df7fca76b71d3': '@rgbarclub-agenda-blindcontrol-avatar.webp',
  '4b6ceef1140349a8b32d6275d2dcbc25': '@rgbarclub-agenda-allleather.webp',
  '68a62aa018cc4b1fa6a65442b4043639': '@rgbarclub-agenda-thehunters-avatar.webp',
  '7d8df224e8ab4d4a896ca6b81b9b6a23': '@rgbarclub-agenda-gangbang.webp',
  'c8446ec1fc734362a0c76e26d4daee74': '@rgbarclub-agenda-allleather-alt.webp'
};

const rootDir = process.cwd();
const targetImagesDir = path.join(rootDir, 'public', 'images');

// Ensure target directory exists
if (!fs.existsSync(targetImagesDir)) {
  fs.mkdirSync(targetImagesDir, { recursive: true });
}

// Find local file recursively under public/drive/
function findLocalWebp(hash) {
  const driveDir = path.join(rootDir, 'public', 'drive');
  if (!fs.existsSync(driveDir)) return null;

  function traverse(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      if (fs.statSync(fullPath).isDirectory()) {
        const found = traverse(fullPath);
        if (found) return found;
      } else if (file === `${hash}.webp`) {
        return fullPath;
      }
    }
    return null;
  }

  return traverse(driveDir);
}

// Extract hash from Wix URL
function extractHash(url) {
  const match = url.match(/02c8e0_([a-f0-9]+)(\~|\/|\?)/i);
  return match ? match[1] : null;
}

// Fetch helper with User-Agent to avoid Wix block blocks
async function fetchWithUA(url) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
  });
  if (!response.ok) {
    throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function processWixUrl(url) {
  if (url.includes('video.wixstatic.com')) {
    const destName = '@rgbarclub-inicio-video.mp4';
    const destPath = path.join(targetImagesDir, destName);
    if (fs.existsSync(destPath)) {
      console.log(`[Video] Cache Hit: ${destName}`);
      return `/images/${destName}`;
    }
    try {
      console.log(`[Video] Baixando: ${url}`);
      const buffer = await fetchWithUA(url);
      fs.writeFileSync(destPath, buffer);
      console.log(`[Video] Salvo: ${destName}`);
      return `/images/${destName}`;
    } catch (e) {
      console.error(`[Video] Falha no download do video: ${url}`, e);
      return null;
    }
  }

  const hash = extractHash(url);
  if (!hash) {
    console.warn(`[Image] Sem hash extraído para URL: ${url}`);
    return null;
  }

  const destName = ASSETS_MAP[hash] || `@rgbarclub-geral-${hash}.webp`;
  const destPath = path.join(targetImagesDir, destName);

  if (fs.existsSync(destPath)) {
    console.log(`[Image] Cache Hit: ${destName}`);
    return `/images/${destName}`;
  }

  // Look up locally first
  const localSource = findLocalWebp(hash);
  if (localSource) {
    console.log(`[Image] Local Hit: Copiando ${localSource} -> ${destName}`);
    fs.copyFileSync(localSource, destPath);
    return `/images/${destName}`;
  }

  // Download from Wix
  try {
    console.log(`[Image] Wix Fetch: ${url}`);
    const buffer = await fetchWithUA(url);
    await sharp(buffer)
      .webp({ quality: 85 })
      .toFile(destPath);
    console.log(`[Image] Wix Convertido e Salvo: ${destName}`);
    return `/images/${destName}`;
  } catch (e) {
    console.error(`[Image] Falha no download da imagem Wix: ${url}`, e);
    // Fallback: search for any webp in drive as placeholder, or generate black image
    try {
      console.log(`[Image] Fallback: Criando imagem vazia preta para ${destName}`);
      await sharp({
        create: {
          width: 800,
          height: 600,
          channels: 4,
          background: { r: 5, g: 5, b: 5, alpha: 1 }
        }
      })
      .webp()
      .toFile(destPath);
      return `/images/${destName}`;
    } catch (fallbackErr) {
      console.error(`[Image] Falha no fallback:`, fallbackErr);
      return null;
    }
  }
}

// Walk files recursively and collect Wix URLs, then replace
async function run() {
  console.log('=== INICIANDO MIGRAÇÃO DE MÍDIAS WIX PARA WEBP LOCAL ===');

  const wixUrls = new Set();

  function scanDir(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      if (fs.statSync(fullPath).isDirectory()) {
        if (file !== 'node_modules' && file !== 'dist' && file !== '.git' && file !== '.next') {
          scanDir(fullPath);
        }
      } else {
        const ext = path.extname(file);
        if (['.ts', '.tsx', '.json', '.html', '.css', '.js', '.md'].includes(ext)) {
          const content = fs.readFileSync(fullPath, 'utf8');
          
          // Match http/https wixstatic links
          const regex = /https?:\/\/(static|video)\.wixstatic\.com\/[^\s'"`]+/g;
          let match;
          while ((match = regex.exec(content)) !== null) {
            let cleanUrl = match[0];
            // Remove trailing commas, parents, brackets
            cleanUrl = cleanUrl.replace(/[,)'"\]]+$/, '');
            wixUrls.add(cleanUrl);
          }
        }
      }
    }
  }

  scanDir(rootDir);

  console.log(`Encontradas ${wixUrls.size} URLs Wix únicas no código.`);

  const replacementMap = {};
  for (const url of wixUrls) {
    const localUrl = await processWixUrl(url);
    if (localUrl) {
      replacementMap[url] = localUrl;
    }
  }

  // Also replace some wixstatic relative path links or any references
  console.log('Substituindo referências de URLs do Wix por caminhos locais...');

  function replaceInDir(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      if (fs.statSync(fullPath).isDirectory()) {
        if (file !== 'node_modules' && file !== 'dist' && file !== '.git' && file !== '.next') {
          replaceInDir(fullPath);
        }
      } else {
        const ext = path.extname(file);
        if (['.ts', '.tsx', '.json', '.html', '.css', '.js'].includes(ext)) {
          let content = fs.readFileSync(fullPath, 'utf8');
          let changed = false;

          for (const [wixUrl, localPath] of Object.entries(replacementMap)) {
            if (content.includes(wixUrl)) {
              content = content.split(wixUrl).join(localPath);
              changed = true;
            }
          }

          if (changed) {
            fs.writeFileSync(fullPath, content, 'utf8');
            console.log(`Atualizado: ${path.relative(rootDir, fullPath)}`);
          }
        }
      }
    }
  }

  replaceInDir(rootDir);

  console.log('=== MIGRAÇÃO CONCLUÍDA COM SUCESSO ===');
}

run();
