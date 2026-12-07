import * as fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf-8');

const startMarker = 'app.get("/api/admin/auth/google/url", async (req, res) => {';
const startIndex = content.indexOf(startMarker);

const endMarker = '// Endpoint Seguro para Vercel Cron';
const endIndex = content.indexOf(endMarker);

if (startIndex !== -1 && endIndex !== -1) {
  content = content.substring(0, startIndex) + content.substring(endIndex);
  fs.writeFileSync('server.ts', content);
  console.log('Success');
} else {
  console.log('Not found', startIndex, endIndex);
}
