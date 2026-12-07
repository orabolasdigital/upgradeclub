import fs from 'fs';
let content = fs.readFileSync('src/components/admin/AdminContatosConfig.tsx', 'utf8');
let target = `                    {activeTab === 'TODOS' && (
                       <Td>
                          <div className="flex gap-1 flex-wrap max-w-[200px]">
                            {(c.canais || []).map((canal: string) => {
                               let rTag = '';
                               if (canal === 'WhatsApp') rTag = 'ZAP';
                               else if (canal === 'Voucher') rTag = 'NEW';
                               else if (canal === 'Ingresso') rTag = 'SITE';
                               else if (canal === 'Balcão (pdv)') rTag = 'PDV';
                               else if (canal === 'Loja') rTag = 'LOJA';
                               else if (canal === 'Locação') rTag = 'LOC';
                               else rTag = canal.toUpperCase();
                               return (
                                 <span key={canal} className="px-1.5 py-0.5 text-[9px] font-oswald uppercase tracking-widest rounded border flex items-center gap-1" style={{ color: TAB_COLORS[canal] || '#fff', borderColor: \`\${TAB_COLORS[canal]}50\` || '#fff' }}>
                                   {canal} ({rTag})
                                 </span>
                               );
                            })}
                          </div>
                       </Td>
                    )}`;
content = content.replace(target, '');
fs.writeFileSync('src/components/admin/AdminContatosConfig.tsx', content);
