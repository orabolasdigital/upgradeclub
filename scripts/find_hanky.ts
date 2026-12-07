import https from 'https';
import * as cheerio from 'cheerio';

function fetchPage(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

async function run() {
  try {
    const html = await fetchPage('https://orabolasdigital.wixsite.com/rgbarclub/post/codigohankydorgbar');
    const $ = cheerio.load(html);
    
    console.log('--- SEARCHING SCRIPT TAGS FOR "Hanky" OR "HANKY" ---');
    $('script').each((i, el) => {
      const text = $(el).text();
      if (text.toLowerCase().includes('hanky') && text.length > 500) {
        console.log(`Script ${i} matches, length ${text.length}`);
        // Let's search for keywords like "Azul", "Fisting", "Vermelho" in this script
        console.log('  Includes "Azul":', text.toLowerCase().includes('azul'));
        console.log('  Includes "Fisting":', text.toLowerCase().includes('fisting'));
        console.log('  Includes "Vermelho":', text.toLowerCase().includes('vermelho'));
        
        // Print around where "fisting" or "azul" is
        const idx = text.toLowerCase().indexOf('fisting');
        if (idx !== -1) {
          console.log('Snippet around fisting:', text.substring(idx - 200, idx + 800));
        }
      }
    });

  } catch (err) {
    console.error(err);
  }
}

run();
