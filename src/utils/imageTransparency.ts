/**
 * Utilitário de Inteligência para Remoção Automática de Fundo de Imagens no Balcão PDV
 * - Remove fundos brancos, claros ou sólidos através de algoritmo de inundação (flood-fill) pelas bordas
 * - Recorta a caixa delimitadora (bounding box) do produto
 * - Enquadra e centraliza em canvas quadrado com fundo 100% transparente
 * - Suporta processamento local no navegador (Canvas) e processamento robusto no servidor via API (/api/pdv/processar-imagem-transparente)
 */

export interface ProcessImageResult {
  success: boolean;
  url: string;
  dataUrl?: string;
  error?: string;
}

/**
 * Remove o fundo branco/claro de uma imagem usando HTML5 Canvas no navegador
 */
export async function removeImageBackgroundClient(imageSource: string | File | Blob, threshold = 220): Promise<string> {
  return new Promise((resolve, reject) => {
    let srcUrl = '';
    let shouldRevoke = false;

    if (typeof imageSource === 'string') {
      srcUrl = imageSource;
    } else {
      srcUrl = URL.createObjectURL(imageSource);
      shouldRevoke = true;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        if (!ctx) {
          if (shouldRevoke) URL.revokeObjectURL(srcUrl);
          return resolve(srcUrl);
        }

        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, width, height);
        const data = imgData.data;

        const visited = new Uint8Array(width * height);
        const queue: number[] = [];

        function isBg(x: number, y: number): boolean {
          const idx = (y * width + x) * 4;
          const a = data[idx + 3];
          if (a < 30) return true; // Já transparente
          const r = data[idx + 0];
          const g = data[idx + 1];
          const b = data[idx + 2];

          // Fundo branco ou quase branco
          if (r >= threshold && g >= threshold && b >= threshold) return true;
          // Fundo cinza bem claro
          if (r > 200 && g > 200 && b > 200 && Math.abs(r - g) < 15 && Math.abs(g - b) < 15) return true;
          return false;
        }

        // Borda superior e inferior
        for (let x = 0; x < width; x++) {
          if (isBg(x, 0)) { queue.push(0 * width + x); visited[0 * width + x] = 1; }
          if (isBg(x, height - 1)) { queue.push((height - 1) * width + x); visited[(height - 1) * width + x] = 1; }
        }
        // Borda esquerda e direita
        for (let y = 0; y < height; y++) {
          if (isBg(0, y)) { queue.push(y * width + 0); visited[y * width + 0] = 1; }
          if (isBg(width - 1, y)) { queue.push(y * width + (width - 1)); visited[y * width + (width - 1)] = 1; }
        }

        let head = 0;
        while (head < queue.length) {
          const curr = queue[head++];
          const cx = curr % width;
          const cy = Math.floor(curr / width);

          const idx = (cy * width + cx) * 4;
          data[idx + 3] = 0; // Transparente

          const neighbors = [
            [cx + 1, cy], [cx - 1, cy],
            [cx, cy + 1], [cx, cy - 1]
          ];

          for (const [nx, ny] of neighbors) {
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const npos = ny * width + nx;
              if (!visited[npos] && isBg(nx, ny)) {
                visited[npos] = 1;
                queue.push(npos);
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);

        // Bounding Box
        let minX = width, maxX = 0, minY = height, maxY = 0;
        let hasPixels = false;

        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const idx = (y * width + x) * 4;
            if (data[idx + 3] > 20) {
              hasPixels = true;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        const outCanvas = document.createElement('canvas');
        const targetSize = 256;
        outCanvas.width = targetSize;
        outCanvas.height = targetSize;
        const outCtx = outCanvas.getContext('2d');

        if (!outCtx || !hasPixels || minX >= maxX || minY >= maxY) {
          if (shouldRevoke) URL.revokeObjectURL(srcUrl);
          return resolve(canvas.toDataURL('image/png'));
        }

        const cropW = maxX - minX + 1;
        const cropH = maxY - minY + 1;

        const padding = 12;
        const maxInner = targetSize - (padding * 2);
        const scale = Math.min(maxInner / cropW, maxInner / cropH);

        const destW = cropW * scale;
        const destH = cropH * scale;
        const destX = (targetSize - destW) / 2;
        const destY = (targetSize - destH) / 2;

        outCtx.clearRect(0, 0, targetSize, targetSize);
        outCtx.drawImage(canvas, minX, minY, cropW, cropH, destX, destY, destW, destH);

        if (shouldRevoke) URL.revokeObjectURL(srcUrl);
        resolve(outCanvas.toDataURL('image/png'));
      } catch (err) {
        if (shouldRevoke) URL.revokeObjectURL(srcUrl);
        reject(err);
      }
    };

    img.onerror = (err) => {
      if (shouldRevoke) URL.revokeObjectURL(srcUrl);
      reject(err);
    };

    img.src = srcUrl;
  });
}

/**
 * Inteligência Híbrida: Processa a imagem no servidor (se for URL externa ou para persistir no backend)
 * ou via canvas local como fallback instantâneo
 */
export async function processProductImageAutoTransparent(
  imageSource: string | File,
  productName: string = 'produto'
): Promise<ProcessImageResult> {
  const slug = productName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || `prod_${Date.now()}`;

  // Se já for uma imagem interna e transparente de /products/, não precisa reprocessar
  if (typeof imageSource === 'string' && imageSource.startsWith('/products/')) {
    return { success: true, url: imageSource };
  }

  // Se for File do computador, podemos converter para Base64 e enviar ao servidor
  let base64Data: string | undefined;
  let imageUrl: string | undefined;

  if (typeof imageSource === 'string') {
    if (imageSource.startsWith('data:')) {
      base64Data = imageSource;
    } else {
      imageUrl = imageSource;
    }
  } else if (imageSource instanceof File) {
    base64Data = await new Promise<string>((res, rej) => {
      const reader = new FileReader();
      reader.onload = () => res(reader.result as string);
      reader.onerror = rej;
      reader.readAsDataURL(imageSource);
    });
  }

  // Tenta processar via Endpoint do Servidor (Node sharp/jimp com flood-fill de borda)
  try {
    const res = await fetch('/api/pdv/processar-imagem-transparente', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageUrl,
        base64: base64Data,
        nome: productName,
        slug
      })
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.url) {
        return { success: true, url: json.url, dataUrl: json.dataUrl };
      }
    }
  } catch (eServer) {
    console.warn('[AutoTransparent] Falha na API do servidor, usando fallback de Canvas local:', eServer);
  }

  // Fallback: processamento local no navegador via Canvas
  try {
    const targetSource = base64Data || imageUrl;
    if (targetSource) {
      const transparentDataUrl = await removeImageBackgroundClient(targetSource);
      return { success: true, url: transparentDataUrl, dataUrl: transparentDataUrl };
    }
  } catch (eCanvas) {
    console.error('[AutoTransparent] Falha no Canvas local:', eCanvas);
  }

  return { success: false, url: typeof imageSource === 'string' ? imageSource : '', error: 'Falha ao processar fundo da imagem.' };
}
