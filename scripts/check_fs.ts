import { getFirebaseAdmin, getFirestoreDB } from './server';

async function check() {
  const admin = await getFirebaseAdmin();
  const db = await getFirestoreDB(admin);
  
  const doc = await db.collection('admin_config').doc('mercadopago').get();
  console.log("admin_config/mercadopago:", doc.exists ? doc.data() : "Does not exist");
  
  const doc2 = await db.collection('settings').doc('store_config').get();
  console.log("settings/store_config:", doc2.exists ? doc2.data() : "Does not exist");
  
  process.exit(0);
}
check().catch(e => { console.error(e); process.exit(1); });
