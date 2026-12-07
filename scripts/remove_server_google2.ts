import * as fs from 'fs';

let content = fs.readFileSync('server.ts', 'utf-8');

const startMarker = 'async function syncContactToGoogleContacts(';
const startIndex = content.indexOf(startMarker);

const endMarker = 'async function processEmailAutomations('; // wait, let's just find the end
// Actually I can just replace the whole body of `syncContactToGoogleContacts`.
