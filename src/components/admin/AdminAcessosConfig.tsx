import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { Table, Thead, Tbody, Tr, Th, Td } from '../ui/Table';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';
import { AdminHeader } from './ui/AdminHeader';
import { Pencil, Copy, Trash, Plus, Shield, User, Key, Envelope } from '@phosphor-icons/react';

type AccessModule = 'operacoes' | 'servicos' | 'configuracoes' | 'paginas';

interface AdminUser {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: 'suporte' | 'proprietario' | 'admin' | 'editor' | 'atendimento' | 'visualizador' | 'custom';
  accessLevels: AccessModule[];
}

export function AdminAcessosConfig({ onBack }: { onBack: () => void }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [openDrawer, setOpenDrawer] = useState(false);
  const [formData, setFormData] = useState<Partial<AdminUser>>({
    name: '', email: '', password: '', role: 'custom', accessLevels: []
  });
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);

  const requestSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { adminList, adminSave, adminDelete } = await import('../../utils/adminApi');
      const normalizeName = (val?: string) =>
        String(val || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .trim();

      let fetched = await adminList('admin_users');

      // Remove qualquer resquício de Anderson, Marcelo ou Freela da base e da lista exibida
      const legacyDocs = fetched.filter((u: any) => {
        const n = normalizeName(u.name || u.email || u.id);
        return n.includes('anderson') || n.includes('marcelo') || n.includes('freela') || n.includes('frila');
      });
      for (const leg of legacyDocs) {
        if (leg.id) {
          await adminDelete('admin_users', leg.id).catch(() => {});
        }
      }

      fetched = fetched.filter((u: any) => {
        const n = normalizeName(u.name || u.email || u.id);
        return !n.includes('anderson') && !n.includes('marcelo') && !n.includes('freela') && !n.includes('frila');
      });

      let hasSuporte = false;
      let hasRodrigo = false;
      let hasRecepcao = false;
      let hasBarman = false;

      for (const u of fetched) {
        const n = normalizeName(u.name || u.email);
        if (n.includes('hora bola') || n.includes('orabolas') || n.includes('suporte')) {
          hasSuporte = true;
        }
        if (n.includes('rodrigo')) {
          hasRodrigo = true;
        }
        if (n.includes('recepcao')) {
          hasRecepcao = true;
        }
        if (n.includes('barman')) {
          hasBarman = true;
        }
      }

      const allLevels = ['operacoes', 'servicos', 'configuracoes', 'paginas', 'crm', 'pdv', 'fluxos', 'site'];

      if (!hasSuporte) {
        const payload = {
          name: 'SUPORTE',
          email: 'orabolasdigital',
          password: '63adb1da46afbcbaa2ca380e7fdd116644d94a42f20b8b56d9436a5aac18d080',
          role: 'admin',
          accessLevels: allLevels,
          defaultRoute: '/painel',
          pdvFlow: 'default',
          createdAt: new Date().toISOString()
        };
        const docRef = await adminSave('admin_users', 'suporte', payload);
        fetched.push({
          id: docRef.success && docRef.id ? docRef.id : 'suporte',
          ...payload
        } as any);
      }

      if (!hasRodrigo) {
        const payload = {
          name: 'Rodrigo',
          email: 'Rodrigo',
          password: 'c9fd92c735c7609969a0ab48b6dc2fda85a06e135196571c06708222baf5a2e7',
          role: 'custom',
          accessLevels: ['operacoes', 'servicos', 'configuracoes', 'paginas', 'fluxos'],
          defaultRoute: '/painel',
          pdvFlow: 'default',
          createdAt: new Date().toISOString()
        };
        const docRef = await adminSave('admin_users', 'rodrigo', payload);
        fetched.push({
          id: docRef.success && docRef.id ? docRef.id : 'rodrigo',
          ...payload
        } as any);
      }

      if (!hasRecepcao) {
        const payload = {
          name: 'Recepção',
          email: 'Recepção',
          password: '1c3ae5382d9c463da74914d715ff1bdee926784de699a0a9e391403e5a1f7201',
          role: 'custom',
          accessLevels: ['operacoes'],
          defaultRoute: '/pdv',
          pdvFlow: 'recepcao',
          createdAt: new Date().toISOString()
        };
        const docRef = await adminSave('admin_users', 'recepcao', payload);
        fetched.push({
          id: docRef.success && docRef.id ? docRef.id : 'recepcao',
          ...payload
        } as any);
      }

      if (!hasBarman) {
        const payload = {
          name: 'Barman',
          email: 'Barman',
          password: 'd7fa96b0923a796d06f7c732d3cc3a8b6579b9e4c921748fd3d93ded5e673aff',
          role: 'custom',
          accessLevels: ['operacoes'],
          defaultRoute: '/pdv',
          pdvFlow: 'barman',
          createdAt: new Date().toISOString()
        };
        const docRef = await adminSave('admin_users', 'barman', payload);
        fetched.push({
          id: docRef.success && docRef.id ? docRef.id : 'barman',
          ...payload
        } as any);
      }

      const orderMap: Record<string, number> = { suporte: 0, rodrigo: 1, recepcao: 2, barman: 3 };
      fetched.sort((a: any, b: any) => {
        const aKey = normalizeName(a.name || a.id);
        const bKey = normalizeName(b.name || b.id);
        const aOrd = aKey in orderMap ? orderMap[aKey] : 99;
        const bOrd = bKey in orderMap ? orderMap[bKey] : 99;
        return aOrd - bOrd;
      });

      setUsers(fetched);
    } catch (e) {
      console.error("Error fetching users", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { adminSave } = await import('../../utils/adminApi');
      
      const roleDefaults: Record<string, AccessModule[]> = {
         suporte: ['operacoes', 'servicos', 'configuracoes', 'paginas'],
         proprietario: ['operacoes', 'servicos', 'configuracoes', 'paginas'],
         admin: ['operacoes', 'servicos', 'configuracoes', 'paginas'],
         editor: ['paginas', 'servicos'],
         atendimento: ['operacoes'],
         visualizador: [],
      };

      if (formData.role && formData.role !== 'custom' && roleDefaults[formData.role]) {
         formData.accessLevels = roleDefaults[formData.role];
      }

      if (editingId) {
         const payload = JSON.parse(JSON.stringify(formData));
         await adminSave('admin_users', editingId, payload);
      } else {
         const payload = JSON.parse(JSON.stringify(formData));
         await adminSave('admin_users', null, { ...payload, createdAt: new Date().toISOString() });
      }
      setOpenDrawer(false);
      setEditingId(null);
      setFormData({ name: '', email: '', password: '', role: 'custom', accessLevels: [] });
      fetchUsers();
    } catch(e) {
      console.error(e);
      alert("Erro ao salvar usuário.");
    }
  };

  const handleDelete = async (id: string, role: string) => {
    if (role === 'admin') {
      alert("Não é possível excluir o Administrador principal.");
      return;
    }
    if (!window.confirm("Deseja realmente remover este acesso?")) return;
    try {
      const { adminDelete } = await import('../../utils/adminApi');
      await adminDelete('admin_users', id);
      fetchUsers();
    } catch(e) {
      console.error(e);
      alert("Erro ao excluir usuário.");
    }
  };

  const duplicateUser = async (user: AdminUser) => {
    try {
      const { adminSave } = await import('../../utils/adminApi');
      let uniqueName = `${user.name} (Cópia)`;
      let counter = 1;
      while (users.some(u => u.name.toLowerCase() === uniqueName.toLowerCase())) {
         uniqueName = `${user.name} (Cópia ${counter})`;
         counter++;
      }
      
      const payload = {
        name: uniqueName,
        email: user.email ? `copia_${counter}_` + user.email : '',
        password: user.password || '',
        role: user.role,
        accessLevels: user.accessLevels || [],
        createdAt: new Date().toISOString()
      };
      await adminSave('admin_users', null, payload);
      fetchUsers();
    } catch (err) {
      console.error(err);
      alert("Erro ao duplicar usuário.");
    }
  };

  const editUser = (user: AdminUser) => {
    setFormData({
      name: user.name,
      email: user.email || '',
      password: user.password || '',
      role: user.role,
      accessLevels: user.accessLevels || []
    });
    setEditingId(user.id);
    setOpenDrawer(true);
  };

  const toggleAccess = (module: AccessModule) => {
    setFormData(prev => {
       const current = prev.accessLevels || [];
       if (current.includes(module)) {
         return { ...prev, accessLevels: current.filter(m => m !== module) };
       } else {
         return { ...prev, accessLevels: [...current, module] };
       }
    });
  };

  const modules: { id: AccessModule, label: string }[] = [
    { id: 'operacoes', label: 'Operações' },
    { id: 'servicos', label: 'Fluxos' },
    { id: 'configuracoes', label: 'Configurações' },
    { id: 'paginas', label: 'Páginas' }
  ];

  const currentUsername = sessionStorage.getItem("adminUsername");
  const isGlobalAdmin = currentUsername === "orabolasdigital" || currentUsername === "suporte";
  const sessionUser = users.find(u => u.email === currentUsername || u.name === currentUsername);
  const hasConfig = isGlobalAdmin || sessionUser?.accessLevels?.includes('configuracoes');

  return (
    <div className="bg-[#050505] min-h-screen flex flex-col h-full w-full">
      <AdminHeader title="Acessos" onBack={onBack} />

      <div className="p-4 md:p-6 flex-grow flex flex-col">
        {/* UPPER ACTION BAR */}
        <div className="mb-4 shrink-0 bg-white/5 p-4 rounded border border-white/10 flex justify-between items-center">
          <div className="text-gray-400 font-barlow text-sm">
             {users.length} usuários de acesso cadastrados
          </div>
          {hasConfig && (
            <button
              type="button"
              onClick={() => { 
                setFormData({ name: '', email: '', password: '', role: 'custom', accessLevels: [] }); 
                setEditingId(null); 
                setOpenDrawer(true); 
              }}
              className="flex items-center gap-2 bg-black text-[#d10a0a] hover:bg-[#d10a0a] hover:text-white hover:border-[#d10a0a] border border-[#d10a0a] px-4 py-2 font-oswald uppercase text-xs transition-colors tracking-widest cursor-pointer font-bold"
            >
               <Plus size={16} /> Novo Usuário
            </button>
          )}
        </div>

        {/* CONTAINER AND TABLE */}
        <div className="bg-black/40 border border-white/5 rounded-xl p-4 md:p-6 flex-grow custom-scrollbar overflow-x-auto overflow-y-auto max-h-[70vh]">
          {loading ? (
             <div className="text-center py-20 flex flex-col items-center justify-center">
                <div className="w-10 h-10 border-4 border-t-[#d10a0a] border-white/10 rounded-full animate-spin"></div>
                <span className="mt-4 font-barlow text-gray-400 text-sm uppercase">Buscando acessos...</span>
             </div>
          ) : (
            <div className="overflow-x-auto">
              <Table className="min-w-[900px]">
                <Thead className="sticky top-0 z-20 shadow-md">
                  <Tr className="text-xs font-oswald tracking-widest text-gray-500 uppercase text-center">
                    <Th className="w-[25%] text-left cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('name')}>Nome <span className={sortConfig?.key === 'name' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'name' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                    <Th className="w-[25%] text-left cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('email')}>Login (E-mail) <span className={sortConfig?.key === 'email' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'email' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                    <Th className="w-[15%] sticky top-0 bg-[#111] z-10">Senha</Th>
                    <Th className="text-left cursor-pointer select-none hover:text-white sticky top-0 bg-[#111] z-10" onClick={() => requestSort('role')}>Nível de Acesso <span className={sortConfig?.key === 'role' ? "text-[#d10a0a] ml-1" : "text-[#d10a0a]/30 ml-1"}>{sortConfig?.key === 'role' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}</span></Th>
                    {hasConfig && <Th className="sticky top-0 bg-[#111] z-10 w-[120px] text-right">Ações</Th>}
                  </Tr>
                </Thead>
                <Tbody className="text-sm font-barlow text-gray-300">
                   {(() => {
                      let sorted = [...users];
                      if (sortConfig) {
                         sorted.sort((a,b) => {
                            let aVal, bVal;
                            if (sortConfig.key === 'role') {
                                aVal = a.role === 'admin' ? 1 : 0;
                                bVal = b.role === 'admin' ? 1 : 0;
                            } else {
                                aVal = ((a as any)[sortConfig.key] || '').toLowerCase();
                                bVal = ((b as any)[sortConfig.key] || '').toLowerCase();
                            }
                            if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
                            if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
                            return 0;
                         });
                      }
                      return sorted.map(u => {
                         const isSuporte = u.name.toLowerCase() === 'suporte';
                         const displayName = isSuporte ? "SUPORTE" : u.name;
                         const displayEmail = isSuporte ? "ORABOLAS DIGITAL" : u.email;
                         
                         let displayRole = 'Personalizado';
                         if (isSuporte) displayRole = 'Suporte Técnico (Dev)';
                         else if (u.role === 'admin') displayRole = 'Administrador Global';
                         else if (u.role === 'proprietario') displayRole = 'Proprietário (Mestre)';
                         else if (u.role === 'suporte') displayRole = 'Suporte Técnico';
                         else if (u.role === 'editor') displayRole = 'Editor (Conteúdo)';
                         else if (u.role === 'atendimento') displayRole = 'Atendimento/CRM';
                         else if (u.role === 'visualizador') displayRole = 'Visualizador';
                         
                         return (
                          <Tr key={u.id} className="cursor-pointer hover:bg-white/5 transition-colors" onClick={() => {
                              if (isSuporte) {
                                  window.open('https://wa.me/5511980295452', '_blank');
                              } else {
                                  editUser(u);
                              }
                          }}>
                             <Td className="font-bold text-white text-left">{displayName}</Td>
                             <Td className="text-gray-400 text-left">{displayEmail || <span className="italic text-gray-600">Não definido</span>}</Td>
                             <Td className="text-gray-400 font-mono text-center">{u.password ? '••••••••' : <span className="italic text-gray-600">Não definida</span>}</Td>
                             <Td className="text-left">
                                {u.role !== 'custom' ? (
                                   <Badge variant="primary" size="sm" className="uppercase font-oswald tracking-widest bg-[#d10a0a]/20 text-[#d10a0a] border-0">{displayRole}</Badge>
                                ) : (
                                   <div className="flex gap-1.5 flex-wrap">
                                      {u.accessLevels && u.accessLevels.length > 0 ? u.accessLevels.map(lvl => (
                                        <Badge key={lvl} variant="outline" size="sm" className="font-oswald text-[10px] uppercase border-[#d10a0a]/20 text-gray-400">
                                          {modules.find(m => m.id === lvl)?.label}
                                        </Badge>
                                      )) : <span className="text-gray-500 text-xs italic">Sem acessos</span>}
                                   </div>
                                )}
                             </Td>
                             {hasConfig && (
                               <Td className="text-right">
                                  <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                                     {!isSuporte ? (
                                        <>
                                           <button 
                                              type="button"
                                              onClick={() => editUser(u)} 
                                              className="p-1.5 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded transition-colors"
                                              title="Editar"
                                           >
                                              <Pencil size={15} />
                                           </button>
                                           <button 
                                              type="button"
                                              onClick={() => duplicateUser(u)} 
                                              className="p-1.5 text-gray-400 hover:text-[#d10a0a] bg-white/5 hover:bg-white/10 rounded transition-colors"
                                              title="Duplicar"
                                           >
                                              <Copy size={15} />
                                           </button>
                                           <button 
                                              type="button"
                                              onClick={() => handleDelete(u.id, u.role)} 
                                              className={`p-1.5 text-gray-400 hover:text-red-500 bg-white/5 hover:bg-white/10 rounded transition-colors ${u.role === 'admin' ? 'opacity-30 cursor-not-allowed' : ''}`}
                                              disabled={u.role === 'admin'}
                                              title="Remover"
                                           >
                                              <Trash size={15} />
                                           </button>
                                        </>
                                     ) : (
                                        <Badge size="sm" variant="outline" className="text-xs uppercase border-white/10 text-white/40">Suporte</Badge>
                                     )}
                                  </div>
                               </Td>
                             )}
                          </Tr>
                         );
                      });
                   })()}
                </Tbody>
              </Table>
            </div>
          )}
        </div>
      </div>

      {/* DRWER / SLIDING RIGHT PANEL */}
      {openDrawer && (
        <>
          <div 
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 transition-opacity" 
            onClick={() => setOpenDrawer(false)}
          ></div>
          <div className="fixed top-0 right-0 h-full w-[100%] md:w-[500px] z-[150] bg-[#0A0A0A] border-l border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.9)] p-6 flex flex-col gap-6 animate-[slideInRight_0.3s_ease-out]">
            <div className="flex justify-between items-center border-b border-white/10 pb-4">
               <div>
                  <h2 className="font-oswald text-2xl text-white uppercase">
                     {editingId ? 'Editar Acesso' : 'Adicionar Acesso'}
                  </h2>
                  <p className="text-xs font-barlow text-[#d10a0a] uppercase tracking-wider font-semibold">
                     {editingId ? 'Modificar credenciais e permissões' : 'Criar novo perfil operacional'}
                  </p>
               </div>
               <div className="flex gap-2 shrink-0">
                  <button 
                     type="button"
                     onClick={() => setOpenDrawer(false)} 
                     className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white rounded transition-colors font-oswald text-sm uppercase tracking-wider"
                  >
                     Fechar
                  </button>
                  <button 
                     type="submit"
                     form="acesso-form"
                     className="px-3 py-1 bg-[#d10a0a] hover:bg-[#b00808] text-white font-bold rounded transition-colors font-oswald text-sm uppercase tracking-wider shadow-[0_0_15px_rgba(209,10,10,0.3)]"
                  >
                     Salvar
                  </button>
               </div>
            </div>
            
            <form id="acesso-form" onSubmit={handleSave} className="flex-1 flex flex-col gap-6 font-barlow overflow-y-auto">
               <div className="space-y-4">
                  <div className="flex flex-col gap-1.5">
                     <label className="text-xs uppercase font-oswald text-gray-400 tracking-widest flex items-center gap-2">
                        <User size={13} className="text-[#d10a0a]" /> Nome do Usuário
                     </label>
                     <input 
                        type="text" 
                        required
                        className="bg-black border border-white/20 p-3 text-white rounded outline-none focus:border-[#d10a0a] font-barlow"
                        value={formData.name || ''} 
                        onChange={e => setFormData({...formData, name: e.target.value})}
                        disabled={formData.role === 'admin' && editingId !== null}
                     />
                  </div>

                  <div className="flex flex-col gap-1.5">
                     <label className="text-xs uppercase font-oswald text-gray-400 tracking-widest flex items-center gap-2">
                        <Envelope size={13} className="text-[#d10a0a]" /> login / e-mail
                     </label>
                     <input 
                        type="text" 
                        className="bg-black border border-white/20 p-3 text-white rounded outline-none focus:border-[#d10a0a] font-barlow"
                        value={formData.email || ''} 
                        onChange={e => setFormData({...formData, email: e.target.value})}
                        placeholder="Deixe em branco para definir posteriormente"
                     />
                  </div>

                  <div className="flex flex-col gap-1.5">
                     <label className="text-xs uppercase font-oswald text-gray-400 tracking-widest flex items-center gap-2">
                        <Key size={13} className="text-[#d10a0a]" /> Senha de acesso
                     </label>
                     <input 
                        type="text" 
                        className="bg-black border border-white/20 p-3 text-white rounded outline-none focus:border-[#d10a0a] font-mono"
                        value={formData.password || ''} 
                        onChange={e => setFormData({...formData, password: e.target.value})}
                        placeholder="Deixe em branco para definir posteriormente"
                     />
                  </div>

                  <div className="flex flex-col gap-1.5">
                     <label className="text-xs uppercase font-oswald text-gray-400 tracking-widest flex items-center gap-2">
                        <Shield size={13} className="text-[#d10a0a]" /> Perfil operacional
                     </label>
                     <select 
                       value={formData.role} 
                       onChange={e => setFormData({...formData, role: e.target.value as any})}
                       className="w-full bg-black border border-white/20 p-3 text-white rounded focus:border-[#d10a0a] outline-none font-barlow disabled:opacity-50"
                       disabled={formData.role === 'admin' && editingId !== null}
                     >
                        <option value="suporte">Suporte Técnico</option>
                        <option value="proprietario">Proprietário (Mestre)</option>
                        <option value="admin">Administrador Global (Acesso Completo)</option>
                        <option value="editor">Editor (Conteúdo)</option>
                        <option value="atendimento">Atendimento/CRM (Restrito)</option>
                        <option value="visualizador">Visualizador (Leitura)</option>
                        <option value="custom">Personalizado (Níveis Específicos)</option>
                     </select>
                  </div>
               </div>

               {formData.role === 'custom' && (
                  <div className="pt-4 border-t border-white/10">
                     <label className="block text-gray-400 font-oswald uppercase text-xs mb-3 tracking-widest">
                        Níveis de Permissão
                     </label>
                     <div className="grid grid-cols-2 gap-3">
                        {modules.map(mod => {
                          const isActive = formData.accessLevels?.includes(mod.id);
                          return (
                            <button 
                              key={mod.id}
                              type="button"
                              onClick={() => toggleAccess(mod.id)}
                              className={`flex items-center gap-3 p-3.5 border rounded cursor-pointer transition-all text-left ${
                                isActive 
                                  ? 'bg-[#d10a0a]/10 border-[#d10a0a] text-white shadow-[0_0_15px_rgba(209, 10, 10,0.15)]' 
                                  : 'bg-black border-white/10 text-gray-500 hover:border-white/30'
                              }`}
                            >
                               <input 
                                 type="checkbox" 
                                 className="accent-[#d10a0a] w-4 h-4 pointer-events-none"
                                 checked={!!isActive}
                                 readOnly
                               />
                               <span className="font-oswald uppercase tracking-wider text-xs">{mod.label}</span>
                            </button>
                          );
                        })}
                     </div>
                  </div>
               )}

               <div className="pt-4 border-t border-white/10 flex gap-4 mt-auto">
                  <Button type="submit" variant="primary" className="flex-1 font-bold text-sm min-h-[48px]">
                     Salvar Permissões
                  </Button>
               </div>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
