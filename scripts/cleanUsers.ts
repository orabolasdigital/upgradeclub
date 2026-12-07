import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, deleteDoc, updateDoc } from "firebase/firestore";

const firebaseConfig = {
  projectId: "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function formatUsers() {
   const snap = await getDocs(collection(db, 'admin_users'));
   const fetched = snap.docs.map(d => ({ id: d.id, ...d.data() as any }));

   const keepNames = ['anderson', 'orabolas', 'marcelo', 'freela', 'hora bolas', 'cristiano'];
   const finalUsers = [];

   for (const u of fetched) {
      if (!u.name) {
         await deleteDoc(doc(db, 'admin_users', u.id));
         continue;
      }
      let valid = false;
      for (const kn of keepNames) {
         if (u.name.toLowerCase().includes(kn.toLowerCase())) {
            valid = true;
            break;
         }
      }
      if (!valid || !u.email || u.email === 'Não definido' || u.password === 'Não definida') {
         await deleteDoc(doc(db, 'admin_users', u.id));
      } else {
         if (u.name.toLowerCase().includes('cristiano') || u.name.toLowerCase().includes('hora bolas')) {
            await updateDoc(doc(db, 'admin_users', u.id), { name: 'ORABOLAS' });
            u.name = 'ORABOLAS';
         }
         finalUsers.push(u);
      }
   }

   const seen = new Set();
   for (const u of finalUsers) {
      let normalName = u.name.toLowerCase();
      if (!seen.has(normalName)) {
         seen.add(normalName);
      } else {
         await deleteDoc(doc(db, 'admin_users', u.id));
      }
   }
   console.log("Cleanup done.");
}
formatUsers();
