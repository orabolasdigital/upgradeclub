import fs from 'fs';

function inspectFile(filename: string) {
  if (!fs.existsSync(filename)) {
    console.log(`File ${filename} does not exist.`);
    return;
  }
  const content = fs.readFileSync(filename, 'utf8');
  const lines = content.split(/\r?\n/);
  console.log(`=== INSPECTING ${filename} ===`);
  console.log(`Total raw lines: ${lines.length}`);
  console.log(`Header: ${lines[0].substring(0, 150)}`);
  console.log(`First 3 data lines:`);
  for (let i = 1; i <= Math.min(3, lines.length - 1); i++) {
    console.log(`Line ${i}: ${lines[i].substring(0, 150)}`);
  }
}

inspectFile('whatsapp_full.csv');
inspectFile('contacts_new.tsv');
inspectFile('contacts_part1.txt');
inspectFile('contacts_part2.txt');
inspectFile('contacts_part3.txt');
