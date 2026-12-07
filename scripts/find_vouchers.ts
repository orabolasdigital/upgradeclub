import * as fs from 'fs';
import * as path from 'path';

const SKIP_FOLDERS = ['proc', 'sys', 'dev', 'lib', 'usr', 'var', 'etc', 'node_modules', '.git', 'dist', 'src', 'public', '.npm', 'boot', 'run', 'srv', 'sys'];

function searchFile(dir: string, term: string) {
  try {
     const files = fs.readdirSync(dir);
     for (const file of files) {
        const fullPath = path.join(dir, file);
        if (SKIP_FOLDERS.some(f => fullPath.toLowerCase().includes('/' + f))) continue;
        
        let stat;
        try {
           stat = fs.statSync(fullPath);
        } catch(e) { continue; }
        
        if (stat.isDirectory()) {
           searchFile(fullPath, term);
        } else if (stat.isFile()) {
           if (file.endsWith('.txt') || file.endsWith('.json') || file.endsWith('.csv') || file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js') || file.endsWith('.cjs') || file.endsWith('.jsonl')) {
              try {
                 const content = fs.readFileSync(fullPath, 'utf8');
                 if (content.toLowerCase().includes(term.toLowerCase())) {
                    console.log(`FOUND matches in: ${fullPath}`);
                 }
              } catch(e){}
           }
        }
     }
  } catch(e){}
}

console.log("Searching specifically for 'Yassine' skipping system folders...");
searchFile('/', 'Yassine');
console.log("Completed restricted filesystem search.");
