import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, writeBatch, deleteDoc, Timestamp } from 'firebase/firestore';
import https from 'https';
import fs from 'fs';
import * as cheerio from 'cheerio';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || '',
  authDomain: "rgbarclub.firebaseapp.com",
  projectId: "rgbarclub",
  storageBucket: "rgbarclub.firebasestorage.app",
  messagingSenderId: "714023951034",
  appId: "1:714023951034:web:90fd7f32d3fc148f0dc083",
  measurementId: "G-5MN6Q706MV"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "rgbarclub");

const urls = [
  "https://orabolasdigital.wixsite.com/rgbarclub/post/trocatrocadecuecas",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/codigohankydorgbar",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/grupos-de-whatsapp-do-brasil",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/scat-raw-o-que-voc%C3%AA-precisa-saber",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/aluguel-de-toys-e-acess%C3%B3rios-no-rg",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/benef%C3%ADcios-membros-do-rg-bar-club",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/sabado-rgbarclub",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/sextas-rgbarclub",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/semana-rgbarclub",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/blindbottomrgbarclub",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/como-funciona-o-rg-bar-club-o-guia-completo-para-sua-primeira-experi%C3%AAncia",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/melhoresdiasnorgbarclub",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/o-p%C3%BAblico-do-rg-bar-club-diversidade-e-fraternidade",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/o-universo-do-fetiche-e-bdsm-para-o-p%C3%BAblico-gay-em-s%C3%A3o-paulo",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/compara%C3%A7%C3%A3o-entre-fetiches-no-mundo-heterossexual-liberal-e-no-mundo-lgbtqiapn",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/o-que-%C3%A9-fetiche-origem-ramifica%C3%A7%C3%B5es-e-rela%C3%A7%C3%A3o-com-o-mundo-bdsm"
];

function fetchPage(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

function normalizeSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase();
}

const HANKY_TABLE_HTML = `
<div class="overflow-x-auto my-6 border border-gray-800 rounded-lg">
  <table class="w-full border-collapse text-left text-sm md:text-base">
    <thead>
      <tr class="bg-gray-900 border-b border-gray-800">
        <th class="p-4 font-bold text-orange-500 border-r border-gray-800">Cor do Lenço</th>
        <th class="p-4 font-bold text-orange-500 border-r border-gray-800">Fetiche / Preferência Comum</th>
        <th class="p-4 font-bold text-orange-500 border-r border-gray-800">Bolso Esquerdo (Ativo)</th>
        <th class="p-4 font-bold text-orange-500">Bolso Direito (Passivo)</th>
      </tr>
    </thead>
    <tbody class="divide-y divide-gray-800 text-gray-300">
      <tr class="hover:bg-gray-900/30">
        <td class="p-4 border-r border-gray-800 font-bold text-blue-400">Azul Marinho</td>
        <td class="p-4 border-r border-gray-800">Sexo Anal</td>
        <td class="p-4 border-r border-gray-800">Deseja ser Ativo</td>
        <td class="p-4">Deseja ser Passivo</td>
      </tr>
      <tr class="hover:bg-gray-900/30">
        <td class="p-4 border-r border-gray-800 font-bold text-red-500">Vermelho</td>
        <td class="p-4 border-r border-gray-800 font-bold text-red-500">Fisting</td>
        <td class="p-4 border-r border-gray-800">Deseja ser Ativo</td>
        <td class="p-4">Deseja ser Passivo</td>
      </tr>
      <tr class="hover:bg-gray-900/30">
        <td class="p-4 border-r border-gray-800 font-bold text-gray-400">Preto</td>
        <td class="p-4 border-r border-gray-800">S&M / Sadomasoquismo</td>
        <td class="p-4 border-r border-gray-800">Deseja Dominar</td>
        <td class="p-4">Deseja ser Submisso</td>
      </tr>
      <tr class="hover:bg-gray-900/30">
        <td class="p-4 border-r border-gray-800 font-bold text-emerald-500">Verde Esmeralda</td>
        <td class="p-4 border-r border-gray-800">Cruising</td>
        <td class="p-4 border-r border-gray-800">Procura Cruising</td>
        <td class="p-4">Disponível para Cruising</td>
      </tr>
      <tr class="hover:bg-gray-900/30">
        <td class="p-4 border-r border-gray-800 font-bold text-yellow-400">Amarelo</td>
        <td class="p-4 border-r border-gray-800">Pissplay / Golden Shower</td>
        <td class="p-4 border-r border-gray-800">Deseja dar Chuva Dourada</td>
        <td class="p-4">Deseja receber Chuva Dourada</td>
      </tr>
      <tr class="hover:bg-gray-900/30">
        <td class="p-4 border-r border-gray-800 font-bold text-white border-b-0">Branco</td>
        <td class="p-4 border-r border-gray-800 border-b-0">Master/Slave &amp; Limpeza</td>
        <td class="p-4 border-r border-gray-800 border-b-0">Deseja Dominação/Limpeza</td>
        <td class="p-4 border-b-0">Deseja Servir/Ser Limpo</td>
      </tr>
    </tbody>
  </table>
</div>
`;

const OCCUPANCY_CHART_HTML = `
<div class="my-6 p-4 md:p-6 bg-gray-900/40 border border-gray-800 rounded-xl">
  <h4 class="font-bold text-orange-500 text-center mb-6 uppercase tracking-wider text-base md:text-lg">Radar de Lotação e Movimentação Semanal</h4>
  <div class="space-y-4">
    <div>
      <div class="flex justify-between text-xs md:text-sm font-semibold mb-1">
        <span class="text-gray-300">Quartas, Quintas &amp; Domingos (18h às 00h)</span>
        <span class="text-orange-400">Pico: 21h às 23h (60%)</span>
      </div>
      <div class="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
        <div class="bg-gradient-to-r from-emerald-500 to-orange-500 h-full rounded-full" style="width: 60%"></div>
      </div>
    </div>
    <div>
      <div class="flex justify-between text-xs md:text-sm font-semibold mb-1">
        <span class="text-gray-300">Sextas-feiras (18h às 00h)</span>
        <span class="text-red-500">Pico: 21h às 23h (90%)</span>
      </div>
      <div class="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
        <div class="bg-gradient-to-r from-emerald-500 via-orange-500 to-red-500 h-full rounded-full" style="width: 90%"></div>
      </div>
    </div>
    <div>
      <div class="flex justify-between text-xs md:text-sm font-semibold mb-1">
        <span class="text-gray-300">Sábados (18h às 02h)</span>
        <span class="text-red-600 font-bold">Pico: 22h às 01h (100%)</span>
      </div>
      <div class="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
        <div class="bg-gradient-to-r from-emerald-500 via-orange-500 to-red-600 h-full rounded-full" style="width: 100%"></div>
      </div>
    </div>
  </div>
  <div class="mt-4 flex flex-wrap justify-center gap-4 text-[11px] md:text-xs text-gray-400 border-t border-gray-800/60 pt-4">
    <div class="flex items-center gap-1">
      <span class="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span> <span>18h-19h (Tranquilo)</span>
    </div>
    <div class="flex items-center gap-1">
      <span class="w-2.5 h-2.5 bg-orange-500 rounded-full"></span> <span>19h-21h (Moderado)</span>
    </div>
    <div class="flex items-center gap-1">
      <span class="w-2.5 h-2.5 bg-red-500 rounded-full"></span> <span>21h-23h (Intenso)</span>
    </div>
  </div>
</div>
`;

async function run() {
  console.log(`=== INICIANDO RASPAGEM E IMPORTAÇÃO DOS TEXTOS CRUS DO WIX ===`);
  const guidesToImport = [];
  const errors = [];

  for (const url of urls) {
    console.log(`\nBuscando: ${url}...`);
    try {
      const html = await fetchPage(url);
      const $ = cheerio.load(html);

      // Extract metadata from JSON-LD BlogPosting
      let blogMetadata: any = null;
      $('script[type="application/ld+json"]').each((i, el) => {
        try {
          const json = JSON.parse($(el).text());
          if (json['@type'] === 'BlogPosting') {
            blogMetadata = json;
          }
        } catch (e) {}
      });

      if (!blogMetadata) {
        console.warn(`Aviso: BlogPosting JSON-LD não encontrado para ${url}.`);
      }

      // Title
      const rawTitle = blogMetadata?.headline || $('[data-hook="post-title"]').first().text().trim() || $('h1').first().text().trim();
      const title = rawTitle ? rawTitle.replace(/\s+/g, ' ').trim() : 'Sem Título';
      
      // Dates
      const pubDateStr = blogMetadata?.datePublished || new Date().toISOString();
      const modDateStr = blogMetadata?.dateModified || pubDateStr;
      const dataPublicacaoOriginal = new Date(pubDateStr).getTime();
      const dataUltimaAtualizacao = new Date(modDateStr).getTime();

      // Image
      const imageUrl = blogMetadata?.image?.url || $('img').first().attr('src') || '';

      // Post Description Element
      const descElement = $('[data-hook="post-description"]');
      if (descElement.length === 0) {
        throw new Error(`Elemento [data-hook="post-description"] não encontrado.`);
      }

      // Clean the HTML structure inside the description element to keep it highly semantic and styled with tailwind
      const rawContentHtml = descElement.html() || '';
      
      // Parse with Cheerios to clean up nested wrapper divs
      const $content = cheerio.load(rawContentHtml);
      
      // Remove unwanted elements
      $content('script, style, button, svg').remove();

      // We will build clean HTML content paragraph by paragraph, heading by heading
      let cleanHtmlArr: string[] = [];

      // We can iterate over the blocks of wix content
      $content('h2, h3, p, blockquote, ul, ol').each((i, el) => {
        const tagName = el.tagName.toLowerCase();
        const $el = $content(el);
        const text = $el.text().replace(/\s+/g, ' ').trim();
        if (!text && tagName !== 'blockquote') return;

        if (tagName === 'h2') {
          cleanHtmlArr.push(`<h2 class="font-oswald text-xl md:text-2xl text-orange-500 uppercase tracking-wide mt-8 mb-4">${text}</h2>`);
        } else if (tagName === 'h3') {
          cleanHtmlArr.push(`<h3 class="font-oswald text-lg md:text-xl text-orange-400 uppercase tracking-wider mt-6 mb-3">${text}</h3>`);
        } else if (tagName === 'blockquote') {
          cleanHtmlArr.push(`<blockquote class="border-l-4 border-orange-500 pl-4 py-2 my-6 italic text-gray-400 text-sm md:text-base">${text}</blockquote>`);
        } else if (tagName === 'ul') {
          const listItems: string[] = [];
          $el.find('li').each((j, li) => {
            const liText = $content(li).text().trim();
            if (liText) {
              listItems.push(`<li class="mb-2 pl-1">${liText}</li>`);
            }
          });
          if (listItems.length > 0) {
            cleanHtmlArr.push(`<ul class="list-disc list-inside space-y-2 text-gray-300 my-4 text-sm md:text-base">${listItems.join('\n')}</ul>`);
          }
        } else if (tagName === 'ol') {
          const listItems: string[] = [];
          $el.find('li').each((j, li) => {
            const liText = $content(li).text().trim();
            if (liText) {
              listItems.push(`<li class="mb-2 pl-1">${liText}</li>`);
            }
          });
          if (listItems.length > 0) {
            cleanHtmlArr.push(`<ol class="list-decimal list-inside space-y-2 text-gray-300 my-4 text-sm md:text-base">${listItems.join('\n')}</ol>`);
          }
        } else if (tagName === 'p') {
          // If the element has links, we want to preserve them!
          let innerHtml = $el.html() || '';
          // Let's load the paragraph html to extract clean links
          const $p = cheerio.load(innerHtml);
          $p('span').each((k, span) => {
            const $span = $p(span);
            $span.replaceWith($span.html() || '');
          });
          $p('a').each((k, link) => {
            const $link = $p(link);
            const href = $link.attr('href') || '#';
            const linkText = $link.text().trim();
            $link.replaceWith(`<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-orange-500 hover:underline font-semibold">${linkText}</a>`);
          });
          const cleanParagraphContent = $p.html()?.trim();
          if (cleanParagraphContent && cleanParagraphContent !== '<br role="presentation">' && cleanParagraphContent !== '<br>') {
            cleanHtmlArr.push(`<p class="text-gray-300 leading-relaxed mb-4 text-sm md:text-base">${cleanParagraphContent}</p>`);
          }
        }
      });

      let cleanContent = cleanHtmlArr.join('\n');

      // Slugs & SEO
      const slug = normalizeSlug(title);
      const urlObj = new URL(url);
      const wixSlugEncoded = urlObj.pathname.split('/').pop() || "";
      const wixSlugDecoded = decodeURIComponent(wixSlugEncoded);
      
      const slugHistory = [wixSlugEncoded];
      if (wixSlugDecoded !== wixSlugEncoded) {
        slugHistory.push(wixSlugDecoded);
      }

      // If it's the Hanky Code post, insert the Table
      if (url.includes('codigohankydorgbar')) {
        const marker = "CONFIRA O GUIA ATUALIZADO:";
        if (cleanContent.includes(marker)) {
          cleanContent = cleanContent.replace(marker, `${marker}\n${HANKY_TABLE_HTML}`);
        } else {
          cleanContent += `\n${HANKY_TABLE_HTML}`;
        }
      }

      // If it's Melhores Dias post, insert the Occupancy Chart
      if (url.includes('melhoresdiasnorgbarclub')) {
        const marker = "OS HORÁRIOS DE FUNCIONAMENTO";
        if (cleanContent.includes(marker)) {
          cleanContent = cleanContent.replace(marker, `${OCCUPANCY_CHART_HTML}\n${marker}`);
        } else {
          cleanContent += `\n${OCCUPANCY_CHART_HTML}`;
        }
      }

      // Clean Excerpt
      const rawTextContent = descElement.text().replace(/\s+/g, ' ').trim();
      const excerpt = rawTextContent.substring(0, 180) + '...';

      // SEO description
      const seoDescription = rawTextContent.substring(0, 155).trim() + '...';

      const guideRecord = {
        title,
        excerpt,
        content: cleanContent,
        imageUrl,
        createdAt: dataPublicacaoOriginal, // Keep original timestamp as createdAt
        dataPublicacaoOriginal,
        dataUltimaAtualizacao,
        slug,
        slugHistory,
        category: "Curiosidades",
        status: "published",
        visible: true,
        seoTitle: `${title} | RG Bar Club`,
        seoDescription,
        keywords: title.toLowerCase().split(' ').join(', '),
        hashtags: ['rgbarclub', 'curiosidades', slug.split('')[0] || 'fetiche']
      };

      guidesToImport.push(guideRecord);
      console.log(`Sucesso: Extraído "${title}" | Data: ${new Date(dataPublicacaoOriginal).toLocaleDateString()} | Slug: ${slug}`);

    } catch (err: any) {
      console.error(`Erro ao processar ${url}:`, err.message);
      errors.push({ url, error: err.message });
    }
  }

  console.log(`\n=== IMPORTANDO PARA O FIRESTORE ===`);
  console.log(`Total extraído com sucesso: ${guidesToImport.length}`);
  console.log(`Total de falhas na extração: ${errors.length}`);

  if (guidesToImport.length === 0) {
    console.error('Nenhum post extraído com sucesso. Abortando gravação.');
    process.exit(1);
  }

  // Fetch existing guides to delete any NOT in the list
  const existingGuidesSnap = await getDocs(collection(db, 'guides'));
  const existingGuides = existingGuidesSnap.docs.map(d => ({ id: d.id, slug: d.data().slug }));

  console.log(`\nExistem atualmente ${existingGuides.length} posts na collection "guides".`);

  // We want to delete any post that is NOT in our 16 imported ones
  const allowedSlugs = guidesToImport.map(g => g.slug);
  const allowedSlugHistories = guidesToImport.flatMap(g => g.slugHistory);
  
  const toDelete = existingGuides.filter(eg => {
    return !allowedSlugs.includes(eg.slug) && !allowedSlugHistories.includes(eg.slug);
  });

  console.log(`Removendo ${toDelete.length} posts obsoletos da collection "guides"...`);
  const batch = writeBatch(db);
  for (const docToDelete of toDelete) {
    const docRef = doc(db, 'guides', docToDelete.id);
    batch.delete(docRef);
    console.log(`Deletando post obsoleto: ID: ${docToDelete.id} | Slug: ${docToDelete.slug}`);
  }

  // Insert or update our 16 guides
  console.log(`\nGravando/Mesclando ${guidesToImport.length} posts na collection "guides"...`);
  for (const guide of guidesToImport) {
    // Check if a post with the same slug already exists
    const match = existingGuides.find(eg => eg.slug === guide.slug);
    if (match) {
      const docRef = doc(db, 'guides', match.id);
      batch.set(docRef, guide, { merge: true });
      console.log(`Atualizando: "${guide.title}" (ID existente: ${match.id})`);
    } else {
      const newDocRef = doc(collection(db, 'guides'));
      batch.set(newDocRef, guide);
      console.log(`Criando Novo: "${guide.title}"`);
    }
  }

  await batch.commit();
  console.log(`\nGravação e deleção no Firestore concluídas com sucesso!`);

  // Save report to markdown
  let markdown = `# Relatório Final de Importação dos Posts Wix\n\n`;
  markdown += `- **Total de links recebidos:** ${urls.length}\n`;
  markdown += `- **Total importado com sucesso:** ${guidesToImport.length}\n`;
  markdown += `- **Total removido da coleção por não estar na lista:** ${toDelete.length}\n`;
  markdown += `- **Collection oficial usada:** \`guides\` (banco: \`rgbarclub\`)\n\n`;
  
  markdown += `## Títulos e Slugs Gravados (Ordenados da mais recente para a mais antiga)\n\n`;
  
  const sortedGuides = [...guidesToImport].sort((a, b) => b.dataPublicacaoOriginal - a.dataPublicacaoOriginal);
  sortedGuides.forEach((g, idx) => {
    markdown += `${idx + 1}. **${g.title}**\n`;
    markdown += `   - **Data de Publicação:** ${new Date(g.dataPublicacaoOriginal).toLocaleDateString()}\n`;
    markdown += `   - **Slug Novo:** \`${g.slug}\`\n`;
    markdown += `   - **Slug Histórico (Wix):** \`${g.slugHistory.join(', ')}\`\n`;
    markdown += `   - **Imagens:** ${g.imageUrl ? `[Link](${g.imageUrl})` : 'Sem imagem'}\n\n`;
  });

  if (errors.length > 0) {
    markdown += `## Falhas no Processamento\n\n`;
    errors.forEach(e => {
      markdown += `- **URL:** ${e.url}\n`;
      markdown += `  - **Erro:** ${e.error}\n\n`;
    });
  }

  fs.writeFileSync('import_report.md', markdown);
  console.log('Saved import_report.md');

  // Remove the old imported_guides.json to prevent further use as source
  if (fs.existsSync('imported_guides.json')) {
    fs.unlinkSync('imported_guides.json');
    console.log('Arquivo "imported_guides.json" foi deletado com sucesso para remover dependências locais obsoletas.');
  }

  process.exit(0);
}

run().catch(err => {
  console.error("Fatal run error:", err);
  process.exit(1);
});
