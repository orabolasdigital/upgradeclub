import fs from 'fs';

async function test() {
    try {
        const r = await fetch('http://localhost:3000/api/public/checkout-config');
        console.log(await r.json());
    } catch(e) {
        console.error(e);
    }
}
test();
