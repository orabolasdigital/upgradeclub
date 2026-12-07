import { db } from './lib/firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';

async function run() {
  const pdvRef = doc(db, 'system_settings', 'pdv');
  const snap = await getDoc(pdvRef);
  if (snap.exists()) {
    const data = snap.data();
    if (data.categorias) {
      let cats = data.categorias as string[];
      cats = cats.map(c => {
         if (c === 'Bebidas') return 'Drinks';
         if (c === 'Drinques') return 'Drinks';
         if (c === 'Águas Energéticos') return 'Energéticos';
         return c;
      });
      if (!cats.includes('Águas')) cats.push('Águas');
      if (!cats.includes('Drinks')) cats.push('Drinks');
      if (!cats.includes('Energéticos')) cats.push('Energéticos');
      if (!cats.includes('Autorais')) cats.push('Autorais');
      if (!cats.includes('Combos')) cats.push('Combos');
      const uniqueCats = Array.from(new Set(cats));
      console.log("Updating pdv categories to:", uniqueCats);
      await updateDoc(pdvRef, { categorias: uniqueCats });
    }
  }
}
run().then(() => {
  console.log("Done");
  process.exit(0);
});
