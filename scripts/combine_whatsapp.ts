import * as fs from 'fs';

let fullContent = [];
function addFile(name) {
    if (fs.existsSync(name)) {
        let lines = fs.readFileSync(name, 'utf8').split(/\r?\n/).filter(l => l.trim() !== '');
        fullContent.push(...lines);
    }
}
addFile('whatsapp.csv');
addFile('contacts_part1.txt');
addFile('contacts_part2.txt');
addFile('contacts_part3.txt');

// We also have the pasted content in the chat. Let's see if we can use it. But wait, I'll just write this combined file.
fs.writeFileSync('whatsapp_full.csv', fullContent.join('\n'), 'utf8');
console.log('Created whatsapp_full.csv with ' + fullContent.length + ' lines.');
