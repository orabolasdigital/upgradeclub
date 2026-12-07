import fs from 'fs';
let code = fs.readFileSync('src/components/admin/AdminContatosConfig.tsx', 'utf8');

code = code.replace(
  /const TABS = \['TODOS', 'WHATSAPP', 'VOUCHER', 'INGRESSOS', 'BILHETERIA', 'LOCAÇÃO', 'MASSAGEM', 'BARBEARIA', 'LOJA', 'DASHBOARD'\];/,
  `const TABS = ['TODOS', 'WHATSAPP', 'VOUCHER', 'ANTECIPADO', 'BALCÃO', 'LOCAÇÃO', 'MASSAGEM', 'BARBEARIA', 'LOJA'];`
);

// We should replace all occurrences of INGRESSOS and BILHETERIA for TABS context
// I will just use string replacement carefully
code = code.split("'INGRESSOS'").join("'ANTECIPADO'");
code = code.split("'BILHETERIA'").join("'BALCÃO'");

fs.writeFileSync('src/components/admin/AdminContatosConfig.tsx', code);
