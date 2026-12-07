import fs from 'fs';
import path from 'path';
import { Jimp } from 'jimp';

const outDir = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/public/products';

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
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    if (!res.ok) {
      console.warn(`[HTTP ${res.status}] ${filename}`);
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
  await processOne('cervejas_38_budweiser.png', 'https://carrefourbrfood.vtexassets.com/arquivos/ids/18889417/cerveja-budweiser-350ml-lata-1.jpg');
  await processOne('cervejas_41_heineken.png', 'https://carrefourbrfood.vtexassets.com/arquivos/ids/18889477/cerveja-heineken-pilsen-350ml-lata-1.jpg');
  await processOne('refrigerantes_25_coca_cola_zero.png', 'https://carrefourbrfood.vtexassets.com/arquivos/ids/18902111/refrigerante-coca-cola-sem-acucar-350ml-lata-1.jpg');
}

run();
