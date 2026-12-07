import fs from 'fs';
import path from 'path';
import { Jimp } from 'jimp';
import Papa from 'papaparse';

const outDir = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/public/products';
const csvContent = fs.readFileSync('C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/produtos_pdv_1793206263692.csv', 'utf8');
const parsed = Papa.parse(csvContent, { header: true, skipEmptyLines: true });
const activeRows = parsed.data.filter(r => (r.categoria || '').trim().toUpperCase() !== 'EXCLUIR');

function removeBorderWhiteBackground(image, threshold = 230) {
  const width = image.bitmap.width;
  const height = image.bitmap.height;
  const data = image.bitmap.data;

  const visited = new Uint8Array(width * height);
  const queue = [];

  function isWhiteOrTransparent(x, y) {
    const idx = (y * width + x) * 4;
    const a = data[idx + 3];
    if (a < 30) return true;
    const r = data[idx + 0];
    const g = data[idx + 1];
    const b = data[idx + 2];
    return r >= threshold && g >= threshold && b >= threshold;
  }

  for (let x = 0; x < width; x++) {
    if (isWhiteOrTransparent(x, 0)) { queue.push(0 * width + x); visited[0 * width + x] = 1; }
    if (isWhiteOrTransparent(x, height - 1)) { queue.push((height - 1) * width + x); visited[(height - 1) * width + x] = 1; }
  }
  for (let y = 0; y < height; y++) {
    if (isWhiteOrTransparent(0, y)) { queue.push(y * width + 0); visited[y * width + 0] = 1; }
    if (isWhiteOrTransparent(width - 1, y)) { queue.push(y * width + (width - 1)); visited[y * width + (width - 1)] = 1; }
  }

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    const cx = curr % width;
    const cy = Math.floor(curr / width);

    const idx = (cy * width + cx) * 4;
    data[idx + 3] = 0;

    const neighbors = [
      [cx + 1, cy], [cx - 1, cy],
      [cx, cy + 1], [cx, cy - 1]
    ];

    for (const [nx, ny] of neighbors) {
      if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
        const npos = ny * width + nx;
        if (!visited[npos] && isWhiteOrTransparent(nx, ny)) {
          visited[npos] = 1;
          queue.push(npos);
        }
      }
    }
  }
}

async function processFromUrl(filename, url) {
  const filePath = path.join(outDir, filename);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    const img = await Jimp.read(buf);

    removeBorderWhiteBackground(img, 230);

    let minX = img.bitmap.width, maxX = 0, minY = img.bitmap.height, maxY = 0;
    let hasPixels = false;

    for (let y = 0; y < img.bitmap.height; y++) {
      for (let x = 0; x < img.bitmap.width; x++) {
        const idx = (y * img.bitmap.width + x) * 4;
        if (img.bitmap.data[idx + 3] > 20) {
          hasPixels = true;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (hasPixels && minX < maxX && minY < maxY) {
      img.crop({ x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 });
    }

    const targetSize = 256;
    const padding = 16;
    const maxInner = targetSize - (padding * 2);

    img.scaleToFit({ w: maxInner, h: maxInner });

    const canvas = new Jimp({ width: targetSize, height: targetSize, color: 0x00000000 });
    const posX = Math.floor((targetSize - img.bitmap.width) / 2);
    const posY = Math.floor((targetSize - img.bitmap.height) / 2);

    canvas.composite(img, posX, posY);

    await canvas.write(filePath);
    console.log(`[DOWNLOAD SUCCESS] ${filename}`);
    return true;
  } catch (e) {
    console.warn(`[DOWNLOAD FAIL] ${filename}: ${e.message}`);
    return false;
  }
}

const copyFallbacks = {
  'cervejas_1062_eisenbahn.png': 'cervejas_1063_eisenbahn_long_neck.png',
  'cervejas_39_budweiser_long_neck.png': 'cervejas_38_budweiser.png',
  'cervejas_44_heineken_zero.png': 'cervejas_42_heineken_long_neck.png',
  'doses_1020_gin_eternity.png': 'doses_1078_gin_nacional.png',
  'doses_1016_campari.png': 'doses_78_st_raphael.png',
  'doses_1021_gin_beefeater.png': 'doses_1022_gin_tanqueray.png',
  'drinks_1012_catuaba.png': 'drinks_73_vinho.png',
  'drinks_69_ousadia.png': 'coqueteis_1050_aperol_spritz.png',
  'drinks_1013_lambe_lambe.png': 'cervejas_1069_bohemia.png',
  'drinks_71_smirnoff_ice.png': 'doses_84_vodka_smirnoff.png',
  'drinks_74_xeque_mate.png': 'refrigerantes_31_schweppes.png',
  'energeticos_13_gatorade.png': 'energeticos_14_guaraviton.png',
  'energeticos_16_red_bull_zero.png': 'energeticos_15_red_bull.png',
  'refrigerantes_26_fanta_laranja.png': 'refrigerantes_27_fanta_uva.png',
  'toys_1058_calcas_couro.png': 'toys_1059_jaquetas_couro.png'
};

async function run() {
  await processFromUrl('cervejas_47_stella_artois.png', 'https://images.openfoodfacts.org/images/products/789/199/100/0826/front_pt.15.400.jpg');

  for (const [target, source] of Object.entries(copyFallbacks)) {
    const targetPath = path.join(outDir, target);
    const sourcePath = path.join(outDir, source);

    if (!fs.existsSync(targetPath) && fs.existsSync(sourcePath)) {
      fs.copyFileSync(sourcePath, targetPath);
      console.log(`[COPY SUCCESS] ${source} -> ${target}`);
    }
  }

  // Now verify that EVERY SINGLE active product has its file in public/products
  const existingFiles = new Set(fs.readdirSync(outDir));
  let missingCount = 0;
  const imageMapping = {};

  activeRows.forEach(row => {
    const cat = (row.categoria || '').trim();
    const code = (row.codigo || '').trim();
    const nome = (row.nome || '').trim();

    const slug = (cat + '_' + (code ? code + '_' : '') + nome)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '') + '.png';

    if (existingFiles.has(slug)) {
      imageMapping[code || nome] = `/products/${slug}`;
    } else {
      missingCount++;
      console.error(`STILL MISSING: ${slug} (${nome})`);
    }
  });

  const mapPath = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/scripts/generated_product_images_map.json';
  fs.writeFileSync(mapPath, JSON.stringify(imageMapping, null, 2), 'utf8');

  console.log(`\n===========================================`);
  console.log(`Total active products: ${activeRows.length}`);
  console.log(`Total verified image files: ${Object.keys(imageMapping).length}`);
  console.log(`Missing count: ${missingCount}`);
  console.log(`Map file saved to: ${mapPath}`);
  console.log(`===========================================`);
}

run();
