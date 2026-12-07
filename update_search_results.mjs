import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const modalPath = path.join(rootDir, 'src', 'pages', 'pdv', 'tabs', 'PDVCrmSearchModal.tsx');
let code = fs.readFileSync(modalPath, 'utf8');

const oldMap = `{searchResults.map(res => (
                            <button onClick={() => handleSelectClient(res)} key={res.id} className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white/5 p-4 rounded hover:bg-white/10 hover:border-[#ff4d00] border border-transparent transition-all text-left gap-2">
                              <div>
                                <h4 className="font-oswald md:font-alfa font-bold text-lg text-white">{formatName(cleanClientName(res.name))}</h4>
                                <div className="flex gap-4 font-barlow text-sm text-gray-400 mt-1">
                                   {res.whatsapp && <span className="flex items-center gap-1"><WhatsappLogo /> {formatPhone(res.whatsapp)}</span>}
                                   {res.email && <span className="flex items-center gap-1"><EnvelopeSimple /> {res.email}</span>}
                                </div>
                              </div>
                              <div className="text-[#ff4d00] font-oswald uppercase text-sm tracking-widest">Avançar</div>
                            </button>
                         ))}`;

const newMap = `{searchResults.map(res => {
                            const isBlocked = isStaffOrBlockedAdminContact(res.name, res.email, res.whatsapp || res.telefone || res.phone, res.cpf || res.documento);
                            return (
                              <button 
                                onClick={() => handleSelectClient(res)} 
                                key={res.id} 
                                className={\`flex flex-col md:flex-row justify-between items-start md:items-center p-4 rounded border transition-all text-left gap-2 \${
                                  isBlocked 
                                    ? 'bg-red-500/10 border-red-500/30 opacity-70 hover:bg-red-500/20' 
                                    : 'bg-white/5 border-transparent hover:bg-white/10 hover:border-[#ff4d00]'
                                }\`}
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-oswald md:font-alfa font-bold text-lg text-white">{formatName(cleanClientName(res.name))}</h4>
                                    {isBlocked && (
                                      <span className="bg-red-500/20 text-red-400 border border-red-500/40 text-[10px] font-oswald uppercase px-2 py-0.5 rounded font-bold tracking-wider">
                                        ADMIN / BLOQUEADO
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap gap-4 font-barlow text-sm text-gray-400 mt-1">
                                     {res.whatsapp && <span className="flex items-center gap-1"><WhatsappLogo /> {formatPhone(res.whatsapp)}</span>}
                                     {res.email && <span className="flex items-center gap-1"><EnvelopeSimple /> {res.email}</span>}
                                  </div>
                                </div>
                                <div className={\`font-oswald uppercase text-sm tracking-widest \${isBlocked ? 'text-red-400' : 'text-[#ff4d00]'}\`}>
                                  {isBlocked ? 'Bloqueado' : 'Avançar'}
                                </div>
                              </button>
                            );
                         })}`;

code = code.replace(oldMap, newMap);
fs.writeFileSync(modalPath, code, 'utf8');
console.log('Search results in PDVCrmSearchModal updated successfully!');
