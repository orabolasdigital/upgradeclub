import fs from 'fs';

let content = fs.readFileSync('src/components/admin/AdminContatosConfig.tsx', 'utf8');

const sIdx = content.indexOf("{['TODOS', 'LOJA'].includes(activeTab) && (");
const eIdx = content.indexOf('</Td>\n                    )}', sIdx) + '</Td>\n                    )}'.length;

const piece = content.substring(sIdx, eIdx);

const replacement = `                    {activeTab === 'TODOS' && <>
                       <Td>
                          <div className="flex gap-1 flex-wrap max-w-[120px]">
                            {(c.canais || []).map((canal: string) => {
                               let rTag = '';
                               if (canal === 'WhatsApp') rTag = 'ZAP';
                               else if (canal === 'Voucher') rTag = 'NEW';
                               else if (canal === 'Ingresso') rTag = 'SITE';
                               else if (canal === 'Balcão (pdv)' || canal === 'Balcão') rTag = 'BALCÃO';
                               else if (canal === 'Loja') rTag = 'LOJA';
                               else if (canal === 'Locação') rTag = 'LOC';
                               else if (canal === 'Massagem') rTag = 'MASS';
                               else if (canal === 'Barbearia') rTag = 'BARBER';
                               else rTag = canal.toUpperCase();
                               return (
                                 <span key={canal} className="px-1.5 py-0.5 text-[9px] font-oswald uppercase tracking-widest rounded border flex items-center gap-1" style={{ color: '#fff', borderColor: \`#333\` }}>
                                   {rTag}
                                 </span>
                               );
                            })}
                          </div>
                       </Td>
                       <Td className="text-gray-300 tracking-widest font-oswald text-xs">
                         R$ {(c.valorTotalGasto || 0).toFixed(2).replace('.', ',')}
                       </Td>
                       <Td className="text-gray-300 tracking-widest font-oswald text-xs">
                         R$ {(c.valorTotalConsumo || 0).toFixed(2).replace('.', ',')}
                       </Td>
                    </>}

                    {activeTab === 'LOJA' && <>
                       <Td className="text-emerald-400 font-bold font-oswald tracking-widest text-xs">
                         R$ {(c.valorTotalGasto || 0).toFixed(2).replace('.', ',')}
                       </Td>
                       <Td className="text-gray-300">{c.produtoComprado || '-'} </Td>
                       <Td className="text-center">
                          <button onClick={async (e) => {
                             e.stopPropagation();
                             try {
                               const newVal = !c.concluido;
                               const dbModule = await import('firebase/firestore');
                               await dbModule.updateDoc(dbModule.doc(db, 'crm_contatos', c.id!), { concluido: newVal });
                               window.location.reload();
                             } catch (err) {}
                          }} className={\`w-6 h-6 inline-flex items-center justify-center rounded border \${c.concluido ? 'bg-emerald-500/20 border-emerald-500 text-emerald-500 shadow-sm shadow-emerald-500/50' : 'border-white/20 text-transparent hover:bg-white/5'}\`}>
                            {c.concluido && <i className="ph ph-check font-bold"></i>}
                          </button>
                       </Td>
                    </>}`;

content = content.replace(piece, replacement);

fs.writeFileSync('src/components/admin/AdminContatosConfig.tsx', content);
