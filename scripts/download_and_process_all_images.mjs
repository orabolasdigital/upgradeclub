import fs from 'fs';
import path from 'path';
import Papa from 'papaparse';
import { Jimp } from 'jimp';

const csvContent = fs.readFileSync('C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/produtos_pdv_1793206263692.csv', 'utf8');
const parsed = Papa.parse(csvContent, { header: true, skipEmptyLines: true });
const activeRows = parsed.data.filter(r => (r.categoria || '').trim().toUpperCase() !== 'EXCLUIR');

const outDir = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/public/products';
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const manualFallbacks = {
  // Coquetéis
  '1047': 'https://w7.pngwing.com/pngs/237/690/png-transparent-fizzy-drinks-liqueur-lemon-lime-drink-cola-italian-soda-blueberry-syrup-distilled-beverage-cola-infusion.png', // SODA ITALIANA
  '1049': 'https://w7.pngwing.com/pngs/482/825/png-transparent-caipiroska-energy-drink-vodka-cocktail-drink-recipe-veja-tableware.png', // CAIPIROSKA VODKA
  '70': 'https://p7.hiclipart.com/preview/61/246/474/rum-and-coke-cocktail-daiquiri-mojito-vodka-drink.jpg', // CUBA LIBRE

  // Doses & Drinks
  '1016': 'https://images.tcdn.com.br/img/img_prod/602464/campari_998ml_2731_1_20200828114402.jpg', // CAMPARI
  '1012': 'https://images.tcdn.com.br/img/img_prod/602464/catuaba_selvagem_tradicional_1l_3859_1_20200828114402.jpg', // CATUABA
  '1013': 'https://images.tcdn.com.br/img/img_prod/602464/bebida_mista_lambe_lambe_tangerina_e_manga_lata_355ml_8731_1_419ebcb03bf903fc051f678e7855fa11.png', // LAMBE LAMBE
  '74': 'https://images.tcdn.com.br/img/img_prod/602464/xeque_mate_bebida_mista_de_rum_cha_mate_e_guarana_lata_362ml_8451_1_ae9bc315998a7a22eb287e07ebbfd836.png', // XEQUE MATE
  '1020': 'https://images.tcdn.com.br/img/img_prod/602464/gin_eternity_pink_edition_pessego_e_framboesa_900ml_8727_1_1df83ffcbe09c31b81640fa8be8466ce.jpg', // GIN ETERNITY
  '69': 'https://images.tcdn.com.br/img/img_prod/602464/coquetel_alcoolico_ousadia_maca_verde_garrafa_500ml_8739_1_41c099bfa2129e1957591632734190c7.png', // OUSADIA

  // Cervejas
  '38': 'https://images.tcdn.com.br/img/img_prod/602464/cerveja_budweiser_lata_350ml_4495_1_20200828114402.jpg', // BUDWEISER
  '1062': 'https://images.tcdn.com.br/img/img_prod/602464/cerveja_eisenbahn_pilsen_lata_350ml_4523_1_20200828114402.jpg', // EISENBAHN
  '47': 'https://images.tcdn.com.br/img/img_prod/602464/cerveja_stella_artois_pure_gold_sem_gluten_lata_350ml_8717_1_864dbcf51e224e77519ff0f670f5926b.png', // STELLA ARTOIS
  '39': 'https://images.tcdn.com.br/img/img_prod/602464/cerveja_budweiser_long_neck_330ml_4493_1_20200828114402.jpg', // BUDWEISER LONG NECK

  // Energéticos & Refris
  '13': 'https://images.tcdn.com.br/img/img_prod/602464/isotonico_gatorade_limao_garrafa_500ml_3751_1_20200828114402.jpg', // GATORADE
  '16': 'https://images.tcdn.com.br/img/img_prod/602464/energetico_red_bull_sugarfree_lata_250ml_3723_1_20200828114402.jpg', // RED BULL ZERO
  '26': 'https://images.tcdn.com.br/img/img_prod/602464/refrigerante_fanta_laranja_lata_350ml_3807_1_20200828114402.jpg', // FANTA LARANJA
  '25': 'https://images.tcdn.com.br/img/img_prod/602464/refrigerante_coca_cola_sem_acucar_lata_350ml_3783_1_20200828114402.jpg', // COCA-COLA ZERO

  // Toys
  '1087': 'https://pngimg.com/uploads/gloves/gloves_PNG8323.png', // LUVAS COURO
  '1051': 'https://assets.stickpng.com/images/5aaea09c7603fc558cffc069.png', // CHICOTES / FLOGGERS
  '1057': 'https://pngimg.com/uploads/boots/boots_PNG7809.png', // BOTAS
  '1055': 'https://www.nicepng.com/png/detail/268-2684396_day-of-the-dead-womens-sleeveless-work-shirt.png', // COLETES COURO
  '1052': 'http://acdn-us.mitiendanube.com/stores/002/202/506/products/img_8953-6d8619aa313118f93617273810835869-640-0.webp', // DILDOS M
  '1053': 'https://www.youlikeitstore.com/wp-content/uploads/2025/02/img_89683_cc86678c068c8e290ff6d587db01646d_1-1.png', // DILDOS G
  '1058': 'https://pngpix.com/images/hd/black-leather-pants-png-06252024-gxbs1vlxha9ekabo.webp', // CALÇAS COURO
  '1059': 'https://pngimg.com/uploads/leather_jacket/leather_jacket_PNG32.png', // JAQUETAS COURO
  '1056': 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60' // HARNESS / JOCKS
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
    data[idx + 3] = 0; // set alpha = 0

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

async function processImage(rawUrl, targetFilename) {
  const filePath = path.join(outDir, targetFilename);
  if (fs.existsSync(filePath) && fs.statSync(filePath).size > 1000) {
    console.log(`[EXISTS] ${targetFilename}`);
    return `/products/${targetFilename}`;
  }

  try {
    const res = await fetch(rawUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      signal: AbortSignal.timeout(12000)
    });

    if (!res.ok) {
      console.warn(`[WARN HTTP ${res.status}] ${rawUrl}`);
      return null;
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
    console.log(`[SUCCESS] ${targetFilename} (${fs.statSync(filePath).size} bytes)`);
    return `/products/${targetFilename}`;
  } catch (err) {
    console.error(`[ERROR] ${targetFilename} (${rawUrl}):`, err.message);
    return null;
  }
}

async function run() {
  console.log(`Processing ${activeRows.length} active products...`);
  const imageMapping = {};

  for (let i = 0; i < activeRows.length; i++) {
    const row = activeRows[i];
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

    const rawUrl = manualFallbacks[code] || row.imagem;
    if (!rawUrl) continue;

    console.log(`[${i + 1}/${activeRows.length}] Processing ${nome}...`);
    const finalUrl = await processImage(rawUrl, slug);
    if (finalUrl) {
      imageMapping[code || nome] = finalUrl;
    }
  }

  fs.writeFileSync('scripts/generated_product_images_map.json', JSON.stringify(imageMapping, null, 2), 'utf8');
  console.log(`Finished processing! Saved ${Object.keys(imageMapping).length} mappings to scripts/generated_product_images_map.json`);
}

run().catch(console.error);
