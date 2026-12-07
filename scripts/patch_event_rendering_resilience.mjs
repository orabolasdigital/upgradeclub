import fs from 'fs';

// 1. PDVCaixa.tsx
let caixa = fs.readFileSync('src/pages/pdv/tabs/PDVCaixa.tsx', 'utf8');
const caixaTarget = '{f.evento || (f.isLocacao ? `Locação: ${f.locacaoDetalhes?.tipoNome || \'Privada\'}` : "Sem Evento")}';
const caixaReplace = '{(typeof f.evento === \'object\' ? (f.evento?.title || f.evento?.nome || f.evento?.titulo) : f.evento) || (f.isLocacao ? `Locação: ${f.locacaoDetalhes?.tipoNome || \'Privada\'}` : "Sem Evento")}';
if (caixa.includes(caixaTarget)) {
  caixa = caixa.replace(caixaTarget, caixaReplace);
  fs.writeFileSync('src/pages/pdv/tabs/PDVCaixa.tsx', caixa, 'utf8');
  console.log('PDVCaixa.tsx patched successfully!');
} else {
  console.log('PDVCaixa.tsx target not found');
}

// 2. PDVFechamento.tsx
let fech = fs.readFileSync('src/pages/pdv/tabs/PDVFechamento.tsx', 'utf8');
const fechTarget = '{f.evento || "Sem Evento"}';
const fechReplace = '{(typeof f.evento === \'object\' ? (f.evento?.title || f.evento?.nome || f.evento?.titulo) : f.evento) || "Sem Evento"}';
if (fech.includes(fechTarget)) {
  fech = fech.replace(fechTarget, fechReplace);
  fs.writeFileSync('src/pages/pdv/tabs/PDVFechamento.tsx', fech, 'utf8');
  console.log('PDVFechamento.tsx patched successfully!');
} else {
  console.log('PDVFechamento.tsx target not found');
}

// 3. PDVDashboard.tsx
let dash = fs.readFileSync('src/pages/pdv/tabs/PDVDashboard.tsx', 'utf8');
const dashTarget1 = "const evt = (f.evento || '').toLowerCase();";
const dashReplace1 = "const evt = (typeof f.evento === 'object' ? (f.evento?.title || f.evento?.nome || f.evento?.titulo || '') : (f.evento || '')).toLowerCase();";
const dashTarget2 = "{f.evento || 'Geral'}";
const dashReplace2 = "{(typeof f.evento === 'object' ? (f.evento?.title || f.evento?.nome || f.evento?.titulo) : f.evento) || 'Geral'}";
if (dash.includes(dashTarget1) && dash.includes(dashTarget2)) {
  dash = dash.replace(dashTarget1, dashReplace1).replace(dashTarget2, dashReplace2);
  fs.writeFileSync('src/pages/pdv/tabs/PDVDashboard.tsx', dash, 'utf8');
  console.log('PDVDashboard.tsx patched successfully!');
} else {
  console.log('PDVDashboard.tsx target not found');
}

// 4. PDVConfiguracoes.tsx
let cfg = fs.readFileSync('src/pages/pdv/tabs/PDVConfiguracoes.tsx', 'utf8');
const cfgTarget1 = "Fechamento (${details.evento || 'Turno'})";
const cfgReplace1 = "Fechamento (${(typeof details.evento === 'object' ? (details.evento?.title || details.evento?.nome) : details.evento) || 'Turno'})";
const cfgTarget2 = "Evento: ${details.evento || 'N/A'}";
const cfgReplace2 = "Evento: ${(typeof details.evento === 'object' ? (details.evento?.title || details.evento?.nome) : details.evento) || 'N/A'}";
if (cfg.includes(cfgTarget1) && cfg.includes(cfgTarget2)) {
  cfg = cfg.replace(cfgTarget1, cfgReplace1).replace(cfgTarget2, cfgReplace2);
  fs.writeFileSync('src/pages/pdv/tabs/PDVConfiguracoes.tsx', cfg, 'utf8');
  console.log('PDVConfiguracoes.tsx patched successfully!');
} else {
  console.log('PDVConfiguracoes.tsx target not found');
}
