import fs from 'fs';

// 1. PATCH src/pages/AdminDashboard.tsx
const adminDashboardPath = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/src/pages/AdminDashboard.tsx';
let adminContent = fs.readFileSync(adminDashboardPath, 'utf8');

// Adicionar constantes e helpers antes da declaração de AdminDashboard
const helperDefinitions = `
export const DEFAULT_PUBLIC_USERS = [
  { id: "suporte", name: "SUPORTE", email: "orabolasdigital" },
  { id: "anderson", name: "Anderson", email: "Anderson" },
  { id: "marcelo", name: "Marcelo", email: "Marcelo" },
  { id: "freela", name: "Freela", email: "Freela" }
];

const getInitialPublicUsers = (): any[] => {
  try {
    const cached = localStorage.getItem('rg_admin_public_users');
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    // fallback
  }
  return DEFAULT_PUBLIC_USERS;
};
`;

if (!adminContent.includes('DEFAULT_PUBLIC_USERS')) {
  adminContent = adminContent.replace('export function AdminDashboard() {', helperDefinitions + '\nexport function AdminDashboard() {');
}

// Inicializar publicUsers e username imediatamente com a lista
adminContent = adminContent.replace(
  '  const [username, setUsername] = useState("");',
  `  const [username, setUsername] = useState(() => {
    const lastUser = sessionStorage.getItem("adminUsername");
    if (lastUser) return lastUser;
    const initialList = getInitialPublicUsers();
    return initialList[0]?.email || initialList[0]?.name || "orabolasdigital";
  });`
);

adminContent = adminContent.replace(
  '  const [publicUsers, setPublicUsers] = useState<any[]>([]);',
  '  const [publicUsers, setPublicUsers] = useState<any[]>(getInitialPublicUsers);'
);

// Atualizar o bloco de fetch para ser resiliente com timeout e cache
const oldFetchBlock = `      // Fetch public users for the login dropdown
      fetch('/api/admin/list-public-users', { method: 'POST' })
        .then(res => res.json())
        .then(data => {
            if (data.success && data.users) {
               setPublicUsers(data.users);
               if (data.users.length > 0) {
                  setUsername(data.users[0].email || data.users[0].name);
               }
            }
        })
        .catch(e => console.error(e));`;

const newFetchBlock = `      // Fetch public users for the login dropdown (non-blocking com timeout e cache)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      fetch('/api/admin/list-public-users', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal
      })
        .then(res => res.json())
        .then(data => {
            clearTimeout(timeoutId);
            if (data?.success && Array.isArray(data.users) && data.users.length > 0) {
               setPublicUsers(data.users);
               try {
                 localStorage.setItem('rg_admin_public_users', JSON.stringify(data.users));
               } catch (err) {}
               setUsername(prev => {
                  if (prev && data.users.some((u: any) => u.email === prev || u.name === prev)) {
                     return prev;
                  }
                  return data.users[0]?.email || data.users[0]?.name || prev;
               });
            }
        })
        .catch(e => {
            console.warn("Fetch public users falhou ou timeout, mantendo lista padrão ativa:", e);
        });`;

if (adminContent.includes(oldFetchBlock)) {
  adminContent = adminContent.replace(oldFetchBlock, newFetchBlock);
  console.log('AdminDashboard: fetch block updated');
} else {
  console.log('AdminDashboard: old fetch block not found, check manually');
}

// Atualizar o campo de input de usuário caso publicUsers esteja vazio para nunca ficar disabled
const oldInputBlock = `              ) : (
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-black border border-white/20 p-4 text-white focus:border-rg-orange outline-none transition-colors"
                  placeholder="Carregando usuários..."
                  disabled
                />
              )}`;

const newInputBlock = `              ) : (
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-black border border-white/20 p-4 text-white focus:border-rg-orange outline-none transition-colors"
                  placeholder="Digite seu usuário..."
                  required
                />
              )}`;

if (adminContent.includes(oldInputBlock)) {
  adminContent = adminContent.replace(oldInputBlock, newInputBlock);
  console.log('AdminDashboard: input disabled block updated');
}

fs.writeFileSync(adminDashboardPath, adminContent, 'utf8');
console.log('AdminDashboard patched successfully!');

// 2. PATCH server.ts
const serverPath = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/server.ts';
let serverContent = fs.readFileSync(serverPath, 'utf8');

const oldServerRoute = `app.post("/api/admin/list-public-users", async (req, res) => {
  let users: any[] = [];
  try {
    const admin = await getFirebaseAdmin();
    const db = await getFirestoreDB(admin);
    const snap = await db.collection("admin_users").get();
    snap.forEach((doc: any) => {
      const data = doc.data();
      let name = data.name || '';
      let email = data.email || '';
      
      const normalName = name.toLowerCase();
      if (normalName.includes('hora bola') || normalName.includes('orabolas') || normalName.includes('suporte')) {
         name = 'SUPORTE'; email = 'orabolasdigital';
      } else if (normalName.includes('anderson')) {
         name = 'Anderson'; email = 'Anderson';
      } else if (normalName.includes('marcelo')) {
         name = 'Marcelo'; email = 'Marcelo';
      } else if (normalName.includes('freela')) {
         name = 'Freela'; email = 'Freela';
      }
      
      users.push({ id: doc.id, name, email });
    });
  } catch (e: any) {
    console.error("Erro listando public users, usando fallback:", e);
    users = [
      { id: "suporte", name: "SUPORTE", email: "orabolasdigital" },
      { id: "anderson", name: "Anderson", email: "Anderson" },
      { id: "marcelo", name: "Marcelo", email: "Marcelo" },
      { id: "freela", name: "Freela", email: "Freela" }
    ];
  }
  
  // De-duplicate just in case
  const uniqueUsers = [];
  const seenEmails = new Set();
  for (const u of users) {
     if (!seenEmails.has(u.email)) {
        uniqueUsers.push(u);
        seenEmails.add(u.email);
     }
  }
  users = uniqueUsers;

  // Add default suporte if not in db
  if (!users.find(u => u.email === "orabolasdigital")) {
    users.push({ id: "suporte", name: "SUPORTE", email: "orabolasdigital" });
  }
  if (!users.find(u => u.email === "Anderson")) {
    users.push({ id: "anderson", name: "Anderson", email: "Anderson" });
  }
  if (!users.find(u => u.email === "Marcelo")) {
    users.push({ id: "marcelo", name: "Marcelo", email: "Marcelo" });
  }
  if (!users.find(u => u.email === "Freela")) {
    users.push({ id: "freela", name: "Freela", email: "Freela" });
  }
  return res.json({ success: true, users });
});`;

const newServerRoute = `app.all(["/api/admin/list-public-users", "/api/admin/public-users"], async (req, res) => {
  let users: any[] = [];
  try {
    const fetchDbUsers = async () => {
      const admin = await getFirebaseAdmin();
      const db = await getFirestoreDB(admin);
      const snap = await db.collection("admin_users").get();
      const dbUsers: any[] = [];
      snap.forEach((doc: any) => {
        const data = doc.data();
        let name = data.name || '';
        let email = data.email || '';
        
        const normalName = name.toLowerCase();
        if (normalName.includes('hora bola') || normalName.includes('orabolas') || normalName.includes('suporte')) {
           name = 'SUPORTE'; email = 'orabolasdigital';
        } else if (normalName.includes('anderson')) {
           name = 'Anderson'; email = 'Anderson';
        } else if (normalName.includes('marcelo')) {
           name = 'Marcelo'; email = 'Marcelo';
        } else if (normalName.includes('freela')) {
           name = 'Freela'; email = 'Freela';
        }
        dbUsers.push({ id: doc.id, name, email });
      });
      return dbUsers;
    };

    // Timeout seguro de 2.5s para nunca travar o carregamento do login
    users = await Promise.race([
      fetchDbUsers(),
      new Promise<any[]>((_, reject) => setTimeout(() => reject(new Error("Timeout Firestore")), 2500))
    ]);
  } catch (e: any) {
    console.error("Erro listando public users, usando fallback imediato:", e?.message || e);
    users = [
      { id: "suporte", name: "SUPORTE", email: "orabolasdigital" },
      { id: "anderson", name: "Anderson", email: "Anderson" },
      { id: "marcelo", name: "Marcelo", email: "Marcelo" },
      { id: "freela", name: "Freela", email: "Freela" }
    ];
  }
  
  // De-duplicate just in case
  const uniqueUsers: any[] = [];
  const seenEmails = new Set();
  for (const u of users) {
     if (!seenEmails.has(u.email)) {
        uniqueUsers.push(u);
        seenEmails.add(u.email);
     }
  }
  users = uniqueUsers;

  // Add default suporte if not in db
  if (!users.find(u => u.email === "orabolasdigital")) {
    users.unshift({ id: "suporte", name: "SUPORTE", email: "orabolasdigital" });
  }
  if (!users.find(u => u.email === "Anderson")) {
    users.push({ id: "anderson", name: "Anderson", email: "Anderson" });
  }
  if (!users.find(u => u.email === "Marcelo")) {
    users.push({ id: "marcelo", name: "Marcelo", email: "Marcelo" });
  }
  if (!users.find(u => u.email === "Freela")) {
    users.push({ id: "freela", name: "Freela", email: "Freela" });
  }
  return res.json({ success: true, users });
});`;

if (serverContent.includes('app.post("/api/admin/list-public-users"')) {
  // Substituir rota
  const routeStart = serverContent.indexOf('app.post("/api/admin/list-public-users"');
  const routeEnd = serverContent.indexOf('return res.json({ success: true, users });\n});', routeStart);
  if (routeEnd !== -1) {
    const fullOldRoute = serverContent.slice(routeStart, routeEnd + 'return res.json({ success: true, users });\n});'.length);
    serverContent = serverContent.replace(fullOldRoute, newServerRoute);
    fs.writeFileSync(serverPath, serverContent, 'utf8');
    console.log('server.ts: list-public-users route updated with timeout and instant fallback!');
  } else {
    console.log('server.ts: could not determine routeEnd');
  }
}

console.log('Patch complete!');
