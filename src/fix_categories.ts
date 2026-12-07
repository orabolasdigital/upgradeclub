import { db } from './lib/firebase';
import { collection, getDocs, updateDoc, doc, deleteDoc } from 'firebase/firestore';

async function run() {
  const snap = await getDocs(collection(db, 'pdv_produtos'));
  const allProds = snap.docs.map(d => ({ id: d.id, ...d.data() as any }));

  const existingProducts = new Map<string, any>();
  const toDelete = new Set<string>();

  for (const prod of allProds) {
    if (!prod.nome) continue;
    
    let isDupe = false;
    
    const nameLower = prod.nome.toLowerCase().trim();
    if (existingProducts.has(nameLower)) {
       const currentP = existingProducts.get(nameLower);
       
       if (prod.categoria === 'Autorais' || prod.grupo === 'Drinks Autorais' || prod.tags?.includes('autorais') || prod.categoria === 'Combos' || prod.grupo === 'Combos' || prod.tags?.includes('combo')) {
           toDelete.add(currentP.id);
           existingProducts.set(nameLower, prod);
       } else {
           toDelete.add(prod.id);
       }
    } else {
       existingProducts.set(nameLower, prod);
    }
  }

  for (const p of Array.from(existingProducts.values())) {
      const dbDoc = doc(db, 'pdv_produtos', p.id);
      let updates: any = {};
      let changed = false;

      // Fix Combos & Autorais specifically
      if (p.grupo === 'Drinks Autorais' || p.tags?.includes('autorais')) {
         if (p.categoria !== 'Autorais') updates.categoria = 'Autorais';
         if (!p.grupo?.includes('/combos')) updates.grupo = '/cardápio, /combos';
      }
      else if (p.grupo === 'Combos' || p.tags?.includes('combo') || p.nome?.includes('Combo')) {
         if (p.categoria !== 'Combos') updates.categoria = 'Combos';
         if (!p.grupo?.includes('/combos')) updates.grupo = '/cardápio, /combos';
      }
      else {
          if (p.categoria === 'Bebidas') { updates.categoria = 'Drinks'; }
          if (p.categoria === 'Drinques') { updates.categoria = 'Drinks'; }
          if (p.categoria === 'Águas Energéticos' || p.categoria === 'Aguas Energeticos') { updates.categoria = 'Energéticos'; }
          // If the group has '/combos' and it's not combo or autoral, remove it. But actually they also show in /cardápio.
      }

      const mergedUpdates = { ...p, ...updates };
      if (mergedUpdates.categoria === 'Bebidas' || mergedUpdates.categoria === 'Drinques' || mergedUpdates.categoria === 'Águas Energéticos') {
          // Double check
          updates.categoria = 'Drinks'; // Fallback
      }

      if (Object.keys(updates).length > 0) {
         console.log("Updating", p.nome, updates);
         await updateDoc(dbDoc, updates);
      }
  }

  for (const id of Array.from(toDelete)) {
      console.log("Deleting duplicate", id);
      await deleteDoc(doc(db, 'pdv_produtos', id));
  }
}
run().then(() => {
  console.log("Migration done");
  process.exit(0);
});
