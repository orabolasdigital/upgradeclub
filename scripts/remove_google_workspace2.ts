import * as fs from 'fs';

let content = fs.readFileSync('src/components/admin/automations/AutomationsSettings.tsx', 'utf-8');

const startMarker = '<div className="bg-[#0A0A0A] border border-white/10 p-6">\n        <h3 className="font-oswald uppercase text-[#ff4d00] tracking-widest mb-2 border-b border-white/10 pb-2">\n          Conexão Google Workspace\n        </h3>';
const startIndex = content.indexOf(startMarker);

const endMarker = '<div className="bg-[#0A0A0A] border border-white/10 p-6">\n        <h3 className="font-oswald uppercase text-[#ff4d00] tracking-widest mb-2 border-b border-white/10 pb-2">\n          Remetente Principal\n        </h3>';
const endIndex = content.indexOf(endMarker);

if (startIndex !== -1 && endIndex !== -1) {
  content = content.substring(0, startIndex) + content.substring(endIndex);
  fs.writeFileSync('src/components/admin/automations/AutomationsSettings.tsx', content);
  console.log('Success');
} else {
  console.log('Not found', startIndex, endIndex);
}
