import fs from 'fs';
import path from 'path';
import { Jimp } from 'jimp';

const outDir = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/public/products';
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const remainingUrls = {
  'cervejas_38_budweiser.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/2281-cerveja-budweiser-lata-350ml.jpg',
  'cervejas_1062_eisenbahn.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/1529-cerveja-eisenbahn-pilsen-lata-350ml.jpg',
  'cervejas_47_stella_artois.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/2823-cerveja-stella-artois-lata-350ml.jpg',
  'cervejas_41_heineken.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/1806-cerveja-heineken-lata-350ml.jpg',
  'cervejas_39_budweiser_long_neck.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/2280-cerveja-budweiser-long-neck-330ml.jpg',
  'cervejas_44_heineken_zero.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/85918-cerveja-heineken-0-0-alcool-long-neck-330ml.jpg',
  
  'coqueteis_1047_soda_italiana.png': 'https://cdn-icons-png.flaticon.com/512/2405/2405479.png',
  'coqueteis_1049_caipiros_ka_vodka.png': 'https://cdn-icons-png.flaticon.com/512/920/920623.png',
  'coqueteis_70_cuba_libre.png': 'https://cdn-icons-png.flaticon.com/512/2405/2405524.png',

  'doses_1020_gin_eternity.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/86594-gin-eternity-morango-900ml.jpg',
  'doses_1016_campari.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/1154-aperitivo-campari-bitter-998ml.jpg',
  'doses_1021_gin_beefeater.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/2471-gin-beefeater-london-dry-750ml.jpg',

  'drinks_1012_catuaba.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/1592-catuaba-selvagem-1l.jpg',
  'drinks_69_ousadia.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/87062-coquetel-ousadia-maca-verde-500ml.jpg',
  'drinks_1013_lambe_lambe.png': 'https://images.tcdn.com.br/img/img_prod/1099308/bebida_mista_lambe_lambe_tangerina_e_manga_lata_355ml_1863_1_48e77df19d08e5a7b6cfcb6ba3f619b0.jpg',
  'drinks_71_smirnoff_ice.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/2088-ice-smirnoff-garrafa-275ml.jpg',
  'drinks_74_xeque_mate.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/88450-bebida-mista-xeque-mate-lata-362ml.jpg',

  'energeticos_13_gatorade.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/1350-isotonico-gatorade-limao-500ml.jpg',
  'energeticos_16_red_bull_zero.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/2569-energetico-red-bull-sugar-free-lata-250ml.jpg',

  'refrigerantes_26_fanta_laranja.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/1881-refrigerante-fanta-laranja-lata-350ml.jpg',
  'refrigerantes_25_coca_cola_zero.png': 'https://www.imigrantesbebidas.com.br/bebida/images/produtos/full/1879-refrigerante-coca-cola-sem-acucar-lata-350ml.jpg',

  'servicos_11_cafe_expresso.png': 'https://cdn-icons-png.flaticon.com/512/924/924514.png',
  'toys_1052_dildos_m.png': 'https://cdn-icons-png.flaticon.com/512/3050/3050239.png',
  'toys_1058_calcas_couro.png': 'https://pngimg.com/uploads/leather_pants/leather_pants_PNG.png'
};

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

async function processOne(filename, url) {
  const filePath = path.join(outDir, filename);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      signal: AbortSignal.timeout(12000)
    });

    if (!res.ok) {
      console.warn(`[HTTP ${res.status}] ${filename} -> ${url}`);
      return false;
    }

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
    console.log(`[SUCCESS] ${filename} (${fs.statSync(filePath).size} bytes)`);
    return true;
  } catch (e) {
    console.error(`[ERROR] ${filename}:`, e.message);
    return false;
  }
}

async function run() {
  const entries = Object.entries(remainingUrls);
  console.log(`Processing ${entries.length} remaining images...`);
  let successCount = 0;

  for (const [filename, url] of entries) {
    const ok = await processOne(filename, url);
    if (ok) successCount++;
  }

  console.log(`Completed ${successCount}/${entries.length} remaining images!`);
}

run();
