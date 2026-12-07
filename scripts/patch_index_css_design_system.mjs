import fs from 'fs';
import path from 'path';

const cssPath = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub/src/index.css';
let css = fs.readFileSync(cssPath, 'utf8');

// Bloco completo do Design System Unificado
const designSystemBlock = `
/* ==========================================================================
   DESIGN SYSTEM UNIFICADO RG BAR CLUB (FONTE ÚNICA DA VERDADE)
   Garante sincronia instantânea e total de:
   - Cores de destaque (primária, secundária, hovers, opacidades via color-mix)
   - Fundo principal e fundos de apoio (cards, modais, caixas, gavetas, tabelas)
   - Linhas divisórias, bordas e contornos
   - Estilo e formato de botões (raio, bordas, cores)
   - Estilo e formato de boxes/cards
   - Tipografia de títulos e textos
   ========================================================================== */

:root {
  --theme-color-primary: #ff4d00;
  --theme-color-secondary: #ff002c;
  --theme-bg-primary: #000000;
  --theme-bg-secondary: #0a0a0a;
  --theme-text-primary: #ffffff;
  --theme-text-secondary: #cccccc;
  --theme-color-lines: #333333;
  --theme-font-heading: 'Oswald', sans-serif;
  --theme-font-body: 'Barlow Condensed', sans-serif;
  --theme-font-h1: 'Oswald', sans-serif;
  --theme-font-h2: 'Oswald', sans-serif;
  --theme-font-h3: 'Oswald', sans-serif;
  --theme-box-radius: 8px;
  --theme-box-bg: #0a0a0a;
  --theme-box-border: none;
  --theme-btn-primary-radius: 0px;
  --theme-btn-primary-border: none;
  --theme-btn-primary-bg: #ff4d00;
  --theme-btn-primary-text: #000000;
  --theme-btn-primary-hover-bg: #ffffff;
  --theme-btn-primary-hover-text: #000000;
  --theme-btn-secondary-radius: 0px;
  --theme-btn-secondary-border: 1px solid #ff4d00;
  --theme-btn-secondary-bg: transparent;
  --theme-btn-secondary-text: #ff4d00;
  --theme-btn-secondary-hover-bg: #ff4d00;
  --theme-btn-secondary-hover-text: #000000;
  --theme-bg-type: color;
  --theme-bg-value: #000000;
}

/* 1. TIPOGRAFIA UNIFICADA */
h1 {
  font-family: var(--theme-font-h1, var(--theme-font-heading, 'Oswald', sans-serif)) !important;
}
h2 {
  font-family: var(--theme-font-h2, var(--theme-font-heading, 'Oswald', sans-serif)) !important;
}
h3 {
  font-family: var(--theme-font-h3, var(--theme-font-heading, 'Oswald', sans-serif)) !important;
}
h4, h5, h6,
.font-oswald,
[class*="font-oswald"] {
  font-family: var(--theme-font-heading, 'Oswald', sans-serif) !important;
}

body:not(.painel-controle) p,
body:not(.painel-controle) span:not(.font-oswald):not(.font-alfa):not([class*="font-oswald"]),
.font-barlow,
[class*="font-barlow"] {
  font-family: var(--theme-font-body, 'Barlow Condensed', sans-serif) !important;
}

/* 2. COR PRIMÁRIA DE DESTAQUE - TEXTO */
[class*="text-[#ff4d00]"],
[class*="text-[#FF4D00]"],
.text-rg-orange {
  color: var(--theme-color-primary, #ff4d00) !important;
}

/* 3. COR PRIMÁRIA DE DESTAQUE - BORDAS SÓLIDAS */
[class*="border-[#ff4d00]"]:not([class*="/"]),
[class*="border-[#FF4D00]"]:not([class*="/"]),
.border-rg-orange:not([class*="/"]) {
  border-color: var(--theme-color-primary, #ff4d00) !important;
}

/* 4. COR PRIMÁRIA DE DESTAQUE - BACKGROUNDS SÓLIDOS */
[class*="bg-[#ff4d00]"]:not([class*="/"]):not([class*="hover:"]):not([class*="active:"]),
[class*="bg-[#FF4D00]"]:not([class*="/"]):not([class*="hover:"]):not([class*="active:"]),
.bg-rg-orange:not([class*="/"]):not([class*="hover:"]):not([class*="active:"]) {
  background-color: var(--theme-color-primary, #ff4d00) !important;
}

/* 5. COR PRIMÁRIA DE DESTAQUE COM OPACIDADES (COLOR-MIX) */
[class*="bg-[#ff4d00]/5"], [class*="bg-[#FF4D00]/5"] {
  background-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 5%, transparent) !important;
}
[class*="bg-[#ff4d00]/10"], [class*="bg-[#FF4D00]/10"], [class*="bg-rg-orange/10"] {
  background-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 10%, transparent) !important;
}
[class*="bg-[#ff4d00]/15"], [class*="bg-[#FF4D00]/15"], [class*="bg-rg-orange/15"] {
  background-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 15%, transparent) !important;
}
[class*="bg-[#ff4d00]/20"], [class*="bg-[#FF4D00]/20"], [class*="bg-rg-orange/20"] {
  background-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 20%, transparent) !important;
}
[class*="bg-[#ff4d00]/25"], [class*="bg-[#FF4D00]/25"] {
  background-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 25%, transparent) !important;
}
[class*="bg-[#ff4d00]/30"], [class*="bg-[#FF4D00]/30"], [class*="bg-rg-orange/30"] {
  background-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 30%, transparent) !important;
}
[class*="bg-[#ff4d00]/40"], [class*="bg-[#FF4D00]/40"] {
  background-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 40%, transparent) !important;
}
[class*="bg-[#ff4d00]/50"], [class*="bg-[#FF4D00]/50"] {
  background-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 50%, transparent) !important;
}
[class*="bg-[#ff4d00]/80"], [class*="bg-[#FF4D00]/80"] {
  background-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 80%, transparent) !important;
}
[class*="bg-[#ff4d00]/90"], [class*="bg-[#FF4D00]/90"] {
  background-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 90%, transparent) !important;
}

[class*="border-[#ff4d00]/10"], [class*="border-[#FF4D00]/10"] {
  border-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 10%, transparent) !important;
}
[class*="border-[#ff4d00]/20"], [class*="border-[#FF4D00]/20"], [class*="border-rg-orange/20"] {
  border-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 20%, transparent) !important;
}
[class*="border-[#ff4d00]/30"], [class*="border-[#FF4D00]/30"], [class*="border-rg-orange/30"] {
  border-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 30%, transparent) !important;
}
[class*="border-[#ff4d00]/40"], [class*="border-[#FF4D00]/40"] {
  border-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 40%, transparent) !important;
}
[class*="border-[#ff4d00]/50"], [class*="border-[#FF4D00]/50"], [class*="border-rg-orange/50"] {
  border-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 50%, transparent) !important;
}
[class*="border-[#ff4d00]/60"], [class*="border-[#FF4D00]/60"] {
  border-color: color-mix(in srgb, var(--theme-color-primary, #ff4d00) 60%, transparent) !important;
}

/* 6. HOVER & FOCUS NA COR PRIMÁRIA */
[class*="hover:bg-[#ff4d00]"]:hover,
[class*="hover:bg-[#FF4D00]"]:hover,
[class*="hover:bg-rg-orange"]:hover {
  background-color: var(--theme-color-primary, #ff4d00) !important;
}

[class*="hover:text-[#ff4d00]"]:hover,
[class*="hover:text-[#FF4D00]"]:hover,
[class*="hover:text-rg-orange"]:hover {
  color: var(--theme-color-primary, #ff4d00) !important;
}

[class*="hover:border-[#ff4d00]"]:hover,
[class*="hover:border-[#FF4D00]"]:hover,
[class*="hover:border-rg-orange"]:hover {
  border-color: var(--theme-color-primary, #ff4d00) !important;
}

[class*="focus:border-[#ff4d00]"]:focus,
[class*="focus:border-[#FF4D00]"]:focus,
[class*="focus:border-rg-orange"]:focus {
  border-color: var(--theme-color-primary, #ff4d00) !important;
}

/* 7. FUNDOS ESCUROS - FUNDO PRINCIPAL DO SISTEMA */
/* Fundo de páginas, telas e containers principais (respeita o modo claro no PDV) */
body:not(.pdv-light-mode) [class*="bg-[#050505]"],
body:not(.pdv-light-mode) [class*="bg-[#000000]"],
body:not(.pdv-light-mode) [class*="bg-[#020202]"],
body:not(.pdv-light-mode) [class*="bg-[#080808]"],
body:not(.pdv-light-mode) [class*="bg-[#070707]"],
body:not(.pdv-light-mode) [class*="bg-black"]:not([class*="/"]):not([class*="hover:"]):not([class*="text-"]):not([class*="border-"]),
body:not(.pdv-light-mode) .bg-rg-black {
  background-color: var(--theme-bg-primary, #000000) !important;
}

/* 8. FUNDOS ESCUROS - FUNDO SECUNDÁRIO / BOXES / MODAIS / TABELAS */
body:not(.pdv-light-mode) [class*="bg-[#0a0a0a]"],
body:not(.pdv-light-mode) [class*="bg-[#0A0A0A]"],
body:not(.pdv-light-mode) [class*="bg-[#0c0c0c]"],
body:not(.pdv-light-mode) [class*="bg-[#0C0C0C]"],
body:not(.pdv-light-mode) [class*="bg-[#111]"]:not([class*="/"]),
body:not(.pdv-light-mode) [class*="bg-[#111111]"],
body:not(.pdv-light-mode) [class*="bg-[#121212]"],
body:not(.pdv-light-mode) [class*="bg-[#141414]"],
body:not(.pdv-light-mode) [class*="bg-[#161616]"],
body:not(.pdv-light-mode) [class*="bg-[#181818]"],
body:not(.pdv-light-mode) [class*="bg-[#1a1a1a]"],
body:not(.pdv-light-mode) [class*="bg-[#1e1e1e]"],
body:not(.pdv-light-mode) [class*="bg-[#222]"]:not([class*="/"]),
body:not(.pdv-light-mode) [class*="bg-[#222222]"],
body:not(.pdv-light-mode) .bg-rg-card,
body:not(.pdv-light-mode) .popup-content,
body:not(.pdv-light-mode) .card-consent,
body:not(.pdv-light-mode) .global-responsive-modal {
  background-color: var(--theme-box-bg, var(--theme-bg-secondary, #0a0a0a)) !important;
}

/* 9. LINHAS, BORDAS E DIVISÕES */
[class*="border-[#333]"]:not([class*="/"]),
[class*="border-[#333333]"]:not([class*="/"]),
[class*="border-[#222]"]:not([class*="/"]),
[class*="border-[#222222]"]:not([class*="/"]),
[class*="border-white/10"],
[class*="divide-[#333]"],
[class*="divide-[#222]"],
[class*="divide-white/10"] {
  border-color: var(--theme-color-lines, #333333) !important;
}

/* 10. ESTILO E FORMATO DE BOTÕES */
.btn-rg,
a.btn-rg,
.btn-admin-primary,
button.btn-principal,
.cta-button {
  border-radius: var(--theme-btn-primary-radius, 0px) !important;
  border: var(--theme-btn-primary-border, none) !important;
}

.btn-admin-secondary {
  border-radius: var(--theme-btn-secondary-radius, 0px) !important;
  border: var(--theme-btn-secondary-border, 1px solid var(--theme-color-primary, #ff4d00)) !important;
}

button[class*="bg-[#ff4d00]"],
button[class*="bg-[#FF4D00]"],
button[class*="bg-rg-orange"],
a[class*="bg-[#ff4d00]"],
a[class*="bg-[#FF4D00]"],
a[class*="bg-rg-orange"] {
  border-radius: var(--theme-btn-primary-radius, 0px);
}

/* 11. ESTILO E FORMATO DE BOXES / CARDS */
.card-consent,
.popup-content,
.global-responsive-modal {
  border-radius: var(--theme-box-radius, 8px) !important;
}
`;

// Substituir o trecho do :root original até antes do @layer base
const rootRegex = /:root\s*\{[\s\S]*?--theme-bg-value:\s*#000000;\s*\}/;

if (rootRegex.test(css)) {
  css = css.replace(rootRegex, designSystemBlock.trim());
  console.log('CSS: :root and Design System Universal Rules replaced successfully');
} else {
  // Se não encontrar regex exata, anexar após @theme
  css = css.replace('@theme {', designSystemBlock + '\n@theme {');
  console.log('CSS: Design System Universal Rules prepended to @theme');
}

// Atualizar também .popup-content, .card-consent, .rg-header e .global-responsive-modal para usar as variáveis
css = css.replace(
  'background-color: #111; border: 2px solid var(--primary-orange); padding: 40px; border-radius: 8px;',
  'background-color: var(--theme-box-bg, var(--theme-bg-secondary, #111)); border: 2px solid var(--theme-color-primary, #ff4d00); padding: 40px; border-radius: var(--theme-box-radius, 8px);'
);

css = css.replace(
  'background-color: #0a0a0a;\n    border: 2px solid rgba(255, 77, 0, 0.3);\n    border-radius: 8px;',
  'background-color: var(--theme-box-bg, var(--theme-bg-secondary, #0a0a0a));\n    border: 2px solid color-mix(in srgb, var(--theme-color-primary, #ff4d00) 30%, transparent);\n    border-radius: var(--theme-box-radius, 8px);'
);

css = css.replace(
  '.rg-header.scrolled { background-color: rgba(0, 0, 0, 0.95);',
  '.rg-header.scrolled { background-color: color-mix(in srgb, var(--theme-bg-primary, #000000) 95%, transparent);'
);

fs.writeFileSync(cssPath, css, 'utf8');
console.log('src/index.css updated successfully!');
