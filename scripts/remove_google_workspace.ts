import * as fs from 'fs';

let content = fs.readFileSync('src/components/admin/automations/AutomationsSettings.tsx', 'utf-8');

const startIndex = content.indexOf('{/* SESSÃO CONEXÃO GOOGLE */}');
const endIndex = content.indexOf('      <div className="bg-[#0A0A0A] border border-white/10 p-6">', startIndex);

if (startIndex !== -1 && endIndex !== -1) {
  content = content.substring(0, startIndex) + content.substring(endIndex);
  fs.writeFileSync('src/components/admin/automations/AutomationsSettings.tsx', content);
  console.log('Success');
} else {
  console.log('Not found', startIndex, endIndex);
}
