import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from './lib/firebase';

export async function runStockMaintenance() {
  console.log("=== INICIANDO MANUTENÇÃO DE ESTOQUE (PRODUTOS DO BAR E TOYS) ===");
  try {
    const snap = await getDocs(collection(db, "pdv_produtos"));
    console.log(`Encontrados ${snap.docs.length} produtos.`);
    
    let consumablesUpdated = 0;
    let toysUpdated = 0;
    
    const updatePromises = snap.docs.map(async (docObj) => {
      const data = docObj.data();
      const id = docObj.id;
      
      const isToy = (data.categoria || '').toLowerCase() === 'toys' || (data.grupo || '').includes('/toys');
      const updateData: any = {};
      
      if (isToy) {
        updateData.tipo_produto = "Retornável";
        updateData.estoqueAtual = 5;
        updateData.estoqueMinimo = 0;
        updateData.estoqueMaximo = 0;
        toysUpdated++;
      } else {
        updateData.tipo_produto = "Consumível";
        
        const currentStock = data.estoqueAtual || 0;
        const minStock = data.estoqueMinimo || 0;
        const maxStock = data.estoqueMaximo || 0;
        
        if (currentStock === 0 || currentStock <= minStock) {
          updateData.estoqueAtual = maxStock;
          consumablesUpdated++;
        }
      }
      
      // Only write if actually modified or missing type
      if (data.tipo_produto !== updateData.tipo_produto || data.estoqueAtual !== updateData.estoqueAtual) {
         await updateDoc(doc(db, "pdv_produtos", id), updateData);
      }
    });

    await Promise.all(updatePromises);
    
    console.log(`Manutenção concluída com sucesso!`);
    console.log(`- Categoria Toys processados: ${toysUpdated}`);
    console.log(`- Produtos consumíveis processados/reabastecidos: ${consumablesUpdated}`);
    
  } catch (err) {
    console.error("Erro durante a execução da manutenção de estoque:", err);
  }
}

runStockMaintenance();
