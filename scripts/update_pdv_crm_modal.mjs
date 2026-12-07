import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const modalPath = path.join(rootDir, 'src', 'pages', 'pdv', 'tabs', 'PDVCrmSearchModal.tsx');
let code = fs.readFileSync(modalPath, 'utf8');

// 1. Update import to include isStaffOrBlockedAdminContact
code = code.replace(
  /isAndersonProprietario\s*\} from '\.\.\/\.\.\/\.\.\/utils\/crm';/,
  `isAndersonProprietario, isStaffOrBlockedAdminContact } from '../../../utils/crm';`
);

// 2. Update alerts in handleSelectClient, handleCreateClient, handleConfirmClient, openLockerForClient
const blockedAlertMsg = `"AÇÃO BLOQUEADA: Este contato pertence à lista de bloqueio do sistema (proprietário, barman ou dados administrativos da equipe). Não é permitido cadastrar cliente ou abrir comanda para contatos administrativos."`;

code = code.replace(
  /if \(isAndersonProprietario\(cli\.name, cli\.email, cli\.whatsapp \|\| cli\.telefone \|\| cli\.phone, cli\.cpf \|\| cli\.documento\)\) \{\r?\n\s*alert\([^)]+\);\r?\n\s*return;\r?\n\s*\}/,
  `if (isStaffOrBlockedAdminContact(cli.name, cli.email, cli.whatsapp || cli.telefone || cli.phone, cli.cpf || cli.documento)) {\n      alert(${blockedAlertMsg});\n      return;\n    }`
);

code = code.replace(
  /if \(isAndersonProprietario\(`\$\{nome\} \$\{sobrenome\}`\.trim\(\), email, whatsapp, cpf\)\) \{\r?\n\s*alert\([^)]+\);\r?\n\s*return;\r?\n\s*\}/,
  `if (isStaffOrBlockedAdminContact(\`\${nome} \${sobrenome}\`.trim(), email, whatsapp, cpf)) {\n      alert(${blockedAlertMsg});\n      return;\n    }`
);

code = code.replace(
  /if \(isAndersonProprietario\(`\$\{nome\} \$\{sobrenome\}`\.trim\(\), email, whatsapp, cpf\)\) \{\r?\n\s*alert\([^)]+\);\r?\n\s*return;\r?\n\s*\}/,
  `if (isStaffOrBlockedAdminContact(\`\${nome} \${sobrenome}\`.trim(), email, whatsapp, cpf)) {\n      alert(${blockedAlertMsg});\n      return;\n    }`
);

code = code.replace(
  /if \(isAndersonProprietario\(clienteNome, clienteEmail, clienteWhatsapp, clienteCpf\)\) \{\r?\n\s*alert\([^)]+\);\r?\n\s*return;\r?\n\s*\}/,
  `if (isStaffOrBlockedAdminContact(clienteNome, clienteEmail, clienteWhatsapp, clienteCpf)) {\n      alert(${blockedAlertMsg});\n      return;\n    }`
);

// 3. Update the in-form duplicate alert in view === 'new'
const oldInFormDuplicate = `{duplicateClientMatch && (
                   <div className="bg-amber-500/15 border-2 border-amber-500/60 p-4 rounded-lg flex flex-col gap-3 shadow-xl animate-fadeIn">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                         <div>
                            <div className="flex items-center gap-2 mb-1">
                               <span className="bg-amber-500 text-black font-oswald text-xs uppercase font-bold px-2 py-0.5 rounded tracking-wider">
                                  CLIENTE JÁ CADASTRADO
                               </span>
                            </div>
                            <p className="font-barlow text-gray-200 text-sm">
                               Já existe cadastro com este <strong>{duplicateClientMatch.fieldLabel}</strong> em nome de <strong className="text-amber-400">{cleanClientName(duplicateClientMatch.client.name)}</strong>.
                            </p>
                         </div>
                      </div>

                      <div className="flex flex-col gap-2 pt-2 border-t border-amber-500/20 w-full">
                         <button
                            type="button"
                            onClick={() => {
                               const cli = duplicateClientMatch.client;
                               setDuplicateClientMatch(null);
                               handleSelectClient(cli);
                            }}
                            className="w-full bg-white/10 hover:bg-white/20 active:bg-white/5 text-gray-200 font-oswald font-bold uppercase text-xs tracking-wider py-2.5 px-3 rounded transition-all flex items-center justify-center gap-1.5 cursor-pointer text-center"
                         >
                            <span>Usar este cadastro</span>
                         </button>

                         <button
                            type="button"
                            disabled={transferringField}
                            onClick={() => handleTransferDuplicateField(duplicateClientMatch)}
                            className="w-full bg-[#ff4d00] hover:bg-[#e04500] active:scale-[0.99] text-black font-oswald font-bold uppercase text-xs tracking-wider py-2.5 px-3 rounded transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-center"
                         >
                            <ArrowsLeftRight size={16} weight="bold" />
                            <span>
                               {transferringField 
                                 ? "Transferindo..." 
                                 : "Transferir para este cadastro"
                               }
                            </span>
                         </button>
                      </div>
                   </div>
                )}`;

const newInFormDuplicate = `{duplicateClientMatch && (
                   <div className={\`p-4 rounded-lg flex flex-col gap-3 shadow-xl animate-fadeIn border-2 \${
                     duplicateClientMatch.field === 'nome' 
                       ? 'bg-amber-500/15 border-amber-500/60' 
                       : 'bg-red-500/15 border-red-500/60'
                   }\`}>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                         <div>
                            <div className="flex items-center gap-2 mb-1">
                               <span className={\`font-oswald text-xs uppercase font-bold px-2 py-0.5 rounded tracking-wider \${
                                 duplicateClientMatch.field === 'nome' 
                                   ? 'bg-amber-500 text-black' 
                                   : 'bg-red-500 text-white'
                               }\`}>
                                  {duplicateClientMatch.field === 'nome' ? 'HOMÔNIMO DETECTADO' : 'DUPLICIDADE BLOQUEADA'}
                               </span>
                            </div>
                            <p className="font-barlow text-gray-200 text-sm">
                               {duplicateClientMatch.field === 'nome' ? (
                                 <>Já existe um cliente cadastrado com este Nome e Sobrenome: <strong className="text-amber-400">{cleanClientName(duplicateClientMatch.client.name)}</strong>.</>
                               ) : (
                                 <>O <strong>{duplicateClientMatch.fieldLabel}</strong> ({duplicateClientMatch.conflictingValue}) já pertence a <strong className="text-red-400">{cleanClientName(duplicateClientMatch.client.name)}</strong>. WhatsApp, E-mail e CPF são únicos e não podem ser duplicados.</>
                               )}
                            </p>
                         </div>
                      </div>

                      <div className="flex flex-col gap-2 pt-2 border-t border-white/10 w-full">
                         <button
                            type="button"
                            onClick={() => {
                               const cli = duplicateClientMatch.client;
                               setDuplicateClientMatch(null);
                               setConflictModalMatch(null);
                               handleSelectClient(cli);
                            }}
                            className="w-full bg-white/10 hover:bg-white/20 active:bg-white/5 text-gray-200 font-oswald font-bold uppercase text-xs tracking-wider py-2.5 px-3 rounded transition-all flex items-center justify-center gap-1.5 cursor-pointer text-center"
                         >
                            <span>Usar cadastro existente ({cleanClientName(duplicateClientMatch.client.name)})</span>
                         </button>

                         {duplicateClientMatch.field === 'nome' && (
                           <button
                              type="button"
                              onClick={async () => {
                                 setDuplicateClientMatch(null);
                                 setConflictModalMatch(null);
                                 await executeCreateClient();
                              }}
                              className="w-full bg-amber-500 hover:bg-amber-600 text-black font-oswald font-bold uppercase text-xs tracking-wider py-2.5 px-3 rounded transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer text-center"
                           >
                              <span>Confirmar que é outra pessoa (Homônimo) e cadastrar</span>
                           </button>
                         )}
                      </div>
                   </div>
                )}`;

code = code.replace(oldInFormDuplicate, newInFormDuplicate);

// 4. Update the conflict modal (lines 2645-2761)
const oldModalBlock = code.substring(code.indexOf('{/* MODAL DE CONFLITO / DADO DUPLICADO */}'));

const newModalBlock = `{/* MODAL DE CONFLITO / DADO DUPLICADO */}
      {conflictModalMatch && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-fadeIn">
          <div className={\`bg-[#141414] border-2 rounded-2xl w-full max-w-lg p-6 flex flex-col gap-4 text-white \${
            conflictModalMatch.field === 'nome'
              ? 'border-amber-500/70 shadow-[0_0_35px_rgba(245,158,11,0.25)]'
              : 'border-red-500/70 shadow-[0_0_35px_rgba(239,68,68,0.25)]'
          }\`}>
            <div className="flex items-start gap-3.5 pb-3 border-b border-white/10">
              <div className={\`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border \${
                conflictModalMatch.field === 'nome'
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-400'
                  : 'bg-red-500/20 border-red-500/50 text-red-400'
              }\`}>
                <Warning size={28} weight="bold" />
              </div>
              <div className="flex-1">
                <span className={\`text-[11px] font-oswald uppercase tracking-widest px-2 py-0.5 rounded font-bold border \${
                  conflictModalMatch.field === 'nome'
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                    : 'bg-red-500/20 text-red-400 border-red-500/30'
                }\`}>
                  {conflictModalMatch.field === 'nome' ? 'HOMÔNIMO DETECTADO' : 'DUPLICIDADE BLOQUEADA'}
                </span>
                <h3 className="font-oswald font-bold text-xl uppercase tracking-wider text-white mt-1">
                  {conflictModalMatch.field === 'nome' 
                    ? 'Já existe cliente com este nome e sobrenome'
                    : \`\${conflictModalMatch.fieldLabel} já cadastrado no sistema\`}
                </h3>
              </div>
            </div>

            <div className="bg-black/60 border border-white/10 rounded-xl p-4 flex flex-col gap-2 font-barlow text-sm">
              <div className="text-gray-300">
                {conflictModalMatch.field === 'nome' ? (
                  <p>
                    Já existe um cadastro no sistema com o mesmo nome e sobrenome exato: <strong className="text-amber-400">{cleanClientName(conflictModalMatch.client.name)}</strong>.
                  </p>
                ) : (
                  <p>
                    O <strong>{conflictModalMatch.fieldLabel}</strong> <strong className="text-red-400">{conflictModalMatch.conflictingValue}</strong> já está cadastrado para outro cliente:
                  </p>
                )}
              </div>
              <div className="bg-white/5 rounded-lg p-3 border border-white/10 flex flex-col gap-1 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Cliente cadastrado:</span>
                  <strong className="text-white font-oswald text-sm uppercase">{cleanClientName(conflictModalMatch.client.name)}</strong>
                </div>
                {(conflictModalMatch.client.whatsapp || conflictModalMatch.client.telefone || conflictModalMatch.client.phone) && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">WhatsApp:</span>
                    <span className="text-gray-200">{formatPhone(conflictModalMatch.client.whatsapp || conflictModalMatch.client.telefone || conflictModalMatch.client.phone)}</span>
                  </div>
                )}
                {conflictModalMatch.client.email && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">E-mail:</span>
                    <span className="text-gray-200">{conflictModalMatch.client.email}</span>
                  </div>
                )}
                {(conflictModalMatch.client.cpf || conflictModalMatch.client.documento) && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">CPF:</span>
                    <span className="text-gray-200">{formatCPF(conflictModalMatch.client.cpf || conflictModalMatch.client.documento)}</span>
                  </div>
                )}
              </div>
              <p className="text-gray-400 text-xs italic mt-1">
                {conflictModalMatch.field === 'nome'
                  ? 'Se for a mesma pessoa, utilize o cadastro existente. Se for uma pessoa diferente (com WhatsApp, E-mail e CPF próprios), confirme abaixo para prosseguir com o novo cadastro.'
                  : 'WhatsApp, E-mail e CPF são dados cadastrais únicos e NÃO podem ser duplicados entre pessoas distintas.'}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  const targetClient = conflictModalMatch.client;
                  setConflictModalMatch(null);
                  setDuplicateClientMatch(null);
                  handleSelectClient(targetClient);
                }}
                className="w-full bg-[#ff4d00] hover:bg-[#e04500] text-black font-oswald font-bold uppercase text-sm tracking-wider py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <UserCheck size={18} weight="bold" />
                <span>Abrir comanda de {cleanClientName(conflictModalMatch.client.name)}</span>
              </button>

              {conflictModalMatch.field === 'nome' && (
                <button
                  type="button"
                  onClick={async () => {
                    // Mesmos nomes podem existir (homônimos). Apenas cria o novo cliente.
                    setConflictModalMatch(null);
                    setDuplicateClientMatch(null);
                    await executeCreateClient();
                  }}
                  className="w-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-oswald font-bold uppercase text-sm tracking-wider py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Confirmar que é outra pessoa (Homônimo) e cadastrar</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setConflictModalMatch(null)}
                className="w-full bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white font-oswald uppercase text-xs tracking-wider py-2.5 rounded-xl transition-colors text-center"
              >
                Voltar e corrigir {conflictModalMatch.field === 'nome' ? 'dados' : conflictModalMatch.fieldLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}`;

code = code.substring(0, code.indexOf('{/* MODAL DE CONFLITO / DADO DUPLICADO */}')) + newModalBlock;

fs.writeFileSync(modalPath, code, 'utf8');
console.log('src/pages/pdv/tabs/PDVCrmSearchModal.tsx atualizado com sucesso!');
