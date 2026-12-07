import { collection, getDocs, deleteDoc, updateDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './lib/firebase';

export async function checkToys() {
  const snap = await getDocs(collection(db, "pdv_produtos"));
  const items = snap.docs.map(d => d.data());
  const toys = items.filter(d => (d.grupo||'').includes('/toys'));
  console.log("Toys count:", toys.length);
  toys.forEach(t => console.log(t.nome, t.categoria, t.grupo, "Tipo:", t.tipo_produto, "Estoque:", t.estoqueAtual));
  process.exit(0);
}

checkToys();
