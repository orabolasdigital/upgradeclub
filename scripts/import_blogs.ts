import 'dotenv/config';
import * as cheerio from 'cheerio';
import { GoogleGenAI } from '@google/genai';
import fs from 'fs';

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const urls = [
  "https://orabolasdigital.wixsite.com/rgbarclub/post/trocatrocadecuecas",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/codigohankydorgbar",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/grupos-de-whatsapp-do-brasil",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/scat-raw-o-que-voc%C3%AA-precisa-saber",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/aluguel-de-toys-e-acess%C3%B3rios-no-rg",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/benef%C3%ADcios-membros-do-rg-bar-club",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/drinks-e-combos-autorais-do-rg",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/sabado-rgbarclub",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/sextas-rgbarclub",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/semana-rgbarclub",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/blindbottomrgbarclub",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/reservasrgbarclub",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/como-funciona-o-rg-bar-club-o-guia-completo-para-sua-primeira-experi%C3%AAncia",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/melhoresdiasnorgbarclub",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/o-p%C3%BAblico-do-rg-bar-club-diversidade-e-fraternidade",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/o-universo-do-fetiche-e-bdsm-para-o-p%C3%BAblico-gay-em-s%C3%A3o-paulo",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/compara%C3%A7%C3%A3o-entre-fetiches-no-mundo-heterossexual-liberal-e-no-mundo-lgbtqiapn",
  "https://orabolasdigital.wixsite.com/rgbarclub/post/o-que-%C3%A9-fetiche-origem-ramifica%C3%A7%C3%B5es-e-rela%C3%A7%C3%A3o-com-o-mundo-bdsm"
];

async function fetchBlogContent(url: string) {
  try {
    const res = await fetch(url);
    const html = await res.text();
    const $ = cheerio.load(html);
    
    const title = $('h1').first().text().trim() || $('title').text().replace('| RG Bar Club', '').trim();
    
    const images: string[] = [];
    $('img').each((i, el) => {
      const src = $(el).attr('src');
      if (src && src.includes('media') && !src.includes('wix:image')) {
        images.push(src);
      }
    });

    $('script').remove();
    $('style').remove();
    $('nav').remove();
    $('footer').remove();
    $('header').remove();
    
    const text = $('body').text().replace(/\s+/g, ' ').trim();

    return { title, text, images: [...new Set(images)] };
  } catch (error) {
    console.error(`Error fetching ${url}:`, error);
    return null;
  }
}

async function processBlog(url: string) {
  console.log(`Processing: ${url}`);
  const data = await fetchBlogContent(url);
  
  if (!data) return null;

  const prompt = `Você é um especialista em SEO e redator do RG Bar Club (um clube masculino de fetiche, cruising e naturismo em São Paulo).
O RG Bar Club fica na Rua Rio Grande, 33 - Vila Mariana. WhatsApp: (11) 92659-6659.
  
Vou fornecer o texto extraído de um artigo antigo do nosso blog.
Seu objetivo é:
1. Ler o conteúdo e identificar a intenção principal.
2. Reescrever o artigo de forma atualizada, com técnicas de SEO moderno, SEO On Page, Inbound Marketing e otimizado para Inteligência Artificial.
3. Se houver informações de horários, preencha de acordo com os padrões atuais (sempre consulte nossas regras). Remova referências obsoletas e links quebrados.
4. Use tags HTML ricas no conteúdo, como <h1>, <h2>, <h3>, <p>, <ul>, <li>, <strong>, tabelas, etc. Inclua um bloco de FAQ se fizer sentido, e uma conclusão com CTA.
5. Seja dinâmico, engajante e profissional.

Texto antigo extraído da URL (${url}):
Título: ${data.title}
Conteúdo:
${data.text.substring(0, 5000)}

Responda OBRIGATORIAMENTE no seguinte formato JSON (e NADA mais):
{
  "title": "Novo Título SEO Otimizado",
  "excerpt": "Um resumo curto e atrativo",
  "content": "Conteúdo HTML formatado e estruturado",
  "seoTitle": "Título SEO para a tag meta title",
  "seoDescription": "Meta description focada em conversão",
  "slug": "url-amigavel-do-artigo",
  "keywords": "palavra-chave principal, secundárias, separadas por virgula",
  "hashtags": "rgbarclub, #fetiche",
  "category": "Curiosidades"
}`;

  try {
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const resultText = response.text || "{}";
    const resultJson = JSON.parse(resultText);
    
    const imgUrl = data.images.length > 0 ? data.images[0] : '';
    
    return {
      ...resultJson,
      imageUrl: imgUrl,
      originalUrl: url,
      extractedImages: data.images
    };

  } catch (error) {
    console.error(`AI generation failed for ${url}:`, error);
    return null;
  }
}

async function run() {
  const reports = [];
  const importedGuides = [];
  
  for (const url of urls) {
    const result = await processBlog(url);
    if (result) {
      const newGuide = {
        title: result.title,
        excerpt: result.excerpt,
        content: result.content,
        imageUrl: result.imageUrl,
        seoTitle: result.seoTitle,
        seoDescription: result.seoDescription,
        keywords: result.keywords,
        hashtags: result.hashtags,
        category: "Curiosidades",
        status: "published",
        visible: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        slug: result.slug
      };
      
      importedGuides.push(newGuide);
      console.log(`Prepared guide: ${result.title}`);
      
      reports.push({
        urlOriginal: url,
        novoTitulo: result.title,
        palavraChavePrincipal: result.keywords.split(',')[0],
        categoria: newGuide.category,
        tagsCriadas: result.hashtags,
        imagensImportadas: result.extractedImages.length > 0 ? result.extractedImages : ['Nenhuma imagem encontrada'],
        status: 'Sucesso',
        documentId: 'local'
      });
    } else {
      reports.push({
        urlOriginal: url,
        status: 'Falha'
      });
    }
    
    await new Promise(r => setTimeout(r, 1500));
  }

  let markdown = `# Relatório de Importação Inteligente de Curiosidades\n\n`;
  markdown += `- Total de URLs recebidas: ${urls.length}\n`;
  markdown += `- Total processadas com sucesso: ${reports.filter(r => r.status === 'Sucesso').length}\n`;
  markdown += `- Total de falhas: ${reports.filter(r => r.status === 'Falha').length}\n\n`;
  
  reports.forEach(r => {
    markdown += `### ${r.urlOriginal}\n`;
    if (r.status === 'Sucesso') {
      markdown += `- **Document ID:** ${r.documentId}\n`;
      markdown += `- **Novo Título:** ${r.novoTitulo}\n`;
      markdown += `- **Palavra-chave Principal:** ${r.palavraChavePrincipal}\n`;
      markdown += `- **Categoria:** ${r.categoria}\n`;
      markdown += `- **Tags / Hashtags:** ${r.tagsCriadas}\n`;
      markdown += `- **Imagens Importadas:** ${r.imagensImportadas.join(', ')}\n`;
      markdown += `- **Status:** Sucesso\n\n`;
    } else {
      markdown += `- **Status:** Falha na extração ou reescrita.\n\n`;
    }
  });

  fs.writeFileSync('import_report.md', markdown);
  fs.writeFileSync('imported_guides.json', JSON.stringify(importedGuides, null, 2));
  console.log("Import process completed. Report generated at import_report.md");
}

run().catch(console.error);
