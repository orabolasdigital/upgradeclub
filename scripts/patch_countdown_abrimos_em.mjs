import fs from 'fs';

process.chdir('C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub');

const oldLogic = `          if (isToday) {
              const h = Math.floor(diff / 3600000);
              const m = Math.floor((diff % 3600000) / 60000);
              const s = Math.floor((diff % 60000) / 1000);

              let parts: string[] = [];
              if (h > 0) parts.push(\`\${h} \${h === 1 ? 'hora' : 'horas'}\`);
              if (m > 0) parts.push(\`\${m} \${m === 1 ? 'minuto' : 'minutos'}\`);
              if (s > 0 || (h === 0 && m === 0)) parts.push(\`\${s} \${s === 1 ? 'segundo' : 'segundos'}\`);

              let textTime = '';
              if (parts.length === 3) textTime = \`\${parts[0]}, \${parts[1]} e \${parts[2]}\`;
              else if (parts.length === 2) textTime = \`\${parts[0]} e \${parts[1]}\`;
              else textTime = parts[0] || '0 segundos';

              const verb = (h > 1 || (h === 0 && m > 1) || (h === 0 && m === 0 && s !== 1)) ? 'Faltam' : 'Falta';
              return \`\${verb} \${textTime}\`.toUpperCase();
          } else {`;

const oldLogic2 = `        if (isToday) {
            const h = Math.floor(diff / 3600000);
            const m = Math.floor((diff % 3600000) / 60000);
            const s = Math.floor((diff % 60000) / 1000);

            let parts: string[] = [];
            if (h > 0) parts.push(\`\${h} \${h === 1 ? 'hora' : 'horas'}\`);
            if (m > 0) parts.push(\`\${m} \${m === 1 ? 'minuto' : 'minutos'}\`);
            if (s > 0 || (h === 0 && m === 0)) parts.push(\`\${s} \${s === 1 ? 'segundo' : 'segundos'}\`);

            let textTime = '';
            if (parts.length === 3) textTime = \`\${parts[0]}, \${parts[1]} e \${parts[2]}\`;
            else if (parts.length === 2) textTime = \`\${parts[0]} e \${parts[1]}\`;
            else textTime = parts[0] || '0 segundos';

            const verb = (h > 1 || (h === 0 && m > 1) || (h === 0 && m === 0 && s !== 1)) ? 'Faltam' : 'Falta';
            return \`\${verb} \${textTime}\`.toUpperCase();
        } else {`;

const newLogic = `          if (isToday) {
              const h = Math.floor(diff / 3600000).toString().padStart(2, '0');
              const m = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
              const s = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');

              return \`ABRIMOS EM: \${h}:\${m}:\${s}\`;
          } else {`;

const newLogic2 = `        if (isToday) {
            const h = Math.floor(diff / 3600000).toString().padStart(2, '0');
            const m = Math.floor((diff % 3600000) / 60000).toString().padStart(2, '0');
            const s = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');

            return \`ABRIMOS EM: \${h}:\${m}:\${s}\`;
        } else {`;

// 1. Update src/lib/homeLogic.ts
let hl = fs.readFileSync('src/lib/homeLogic.ts', 'utf8');
if (hl.includes(oldLogic)) {
  hl = hl.replace(oldLogic, newLogic);
  fs.writeFileSync('src/lib/homeLogic.ts', hl, 'utf8');
  console.log('✓ src/lib/homeLogic.ts updated with ABRIMOS EM: HH:MM:SS');
} else {
  console.warn('⚠️ oldLogic not matched exactly in homeLogic.ts, using regex');
  hl = hl.replace(
    /if \(isToday\) \{[\s\S]*?return `\$\{verb\} \$\{textTime\}`\.toUpperCase\(\);[\s\r\n]*\} else \{/,
    newLogic
  );
  fs.writeFileSync('src/lib/homeLogic.ts', hl, 'utf8');
  console.log('✓ src/lib/homeLogic.ts updated via regex');
}

// 2. Update src/lib/homeLogic2.ts
let hl2 = fs.readFileSync('src/lib/homeLogic2.ts', 'utf8');
if (hl2.includes(oldLogic2)) {
  hl2 = hl2.replace(oldLogic2, newLogic2);
  fs.writeFileSync('src/lib/homeLogic2.ts', hl2, 'utf8');
  console.log('✓ src/lib/homeLogic2.ts updated with ABRIMOS EM: HH:MM:SS');
} else {
  console.warn('⚠️ oldLogic2 not matched exactly in homeLogic2.ts, using regex');
  hl2 = hl2.replace(
    /if \(isToday\) \{[\s\S]*?return `\$\{verb\} \$\{textTime\}`\.toUpperCase\(\);[\s\r\n]*\} else \{/,
    newLogic2
  );
  fs.writeFileSync('src/lib/homeLogic2.ts', hl2, 'utf8');
  console.log('✓ src/lib/homeLogic2.ts updated via regex');
}
