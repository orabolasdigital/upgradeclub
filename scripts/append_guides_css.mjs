import fs from 'fs';
import path from 'path';

const cssToAdd = `
/* =========================================================================
   ESTILOS GERAIS PARA ARTIGOS E CURIOSIDADES (.custom-wysiwyg-content)
   Focado em Legibilidade Mobile e Ações Interativas
   ========================================================================= */
.custom-wysiwyg-content {
  color: #e5e7eb;
}

/* Títulos internos nunca usam Alfa Slab, sempre Oswald bold */
.custom-wysiwyg-content h2,
.custom-wysiwyg-content h3,
.custom-wysiwyg-content h4,
.custom-wysiwyg-content h5 {
  font-family: var(--font-oswald, 'Oswald', sans-serif) !important;
  font-weight: 700 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.05em !important;
}

/* Textos corridos com tamanho ideal para leitura no celular */
.custom-wysiwyg-content p {
  font-family: var(--font-barlow, 'Barlow Condensed', sans-serif);
  font-size: 1.15rem; /* ~18.5px no mobile */
  line-height: 1.7;
  color: #e5e7eb;
}

@media (min-width: 768px) {
  .custom-wysiwyg-content p {
    font-size: 1.25rem; /* 20px no desktop */
    line-height: 1.75;
  }
}

/* Botão final de ação: fundo laranja, texto em preto bem legível. Hover: fundo preto, texto laranja */
.custom-wysiwyg-content .btn-action,
.custom-wysiwyg-content a.btn-action,
.custom-wysiwyg-content a[href*="wa.me"],
.custom-wysiwyg-content a[class*="bg-[#ff4d00]"],
.custom-wysiwyg-content a[class*="bg-rg-orange"] {
  background-color: #ff4d00 !important;
  color: #000000 !important;
  font-family: var(--font-oswald, 'Oswald', sans-serif) !important;
  font-weight: 900 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.1em !important;
  border: 2px solid #ff4d00 !important;
  text-decoration: none !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  transition: all 0.25s ease-in-out !important;
  box-shadow: 0 0 25px rgba(255, 77, 0, 0.35) !important;
}

.custom-wysiwyg-content .btn-action span,
.custom-wysiwyg-content a.btn-action span,
.custom-wysiwyg-content a[href*="wa.me"] span,
.custom-wysiwyg-content a[class*="bg-[#ff4d00]"] span,
.custom-wysiwyg-content a[class*="bg-rg-orange"] span {
  color: #000000 !important;
  font-weight: 900 !important;
  transition: color 0.25s ease-in-out !important;
}

.custom-wysiwyg-content .btn-action:hover,
.custom-wysiwyg-content a.btn-action:hover,
.custom-wysiwyg-content a[href*="wa.me"]:hover,
.custom-wysiwyg-content a[class*="bg-[#ff4d00]"]:hover,
.custom-wysiwyg-content a[class*="bg-rg-orange"]:hover,
.custom-wysiwyg-content .btn-action:active,
.custom-wysiwyg-content a.btn-action:active {
  background-color: #000000 !important;
  color: #ff4d00 !important;
  border-color: #ff4d00 !important;
  box-shadow: 0 0 30px rgba(255, 77, 0, 0.6) !important;
}

.custom-wysiwyg-content .btn-action:hover span,
.custom-wysiwyg-content a.btn-action:hover span,
.custom-wysiwyg-content a[href*="wa.me"]:hover span,
.custom-wysiwyg-content a[class*="bg-[#ff4d00]"]:hover span,
.custom-wysiwyg-content a[class*="bg-rg-orange"]:hover span {
  color: #ff4d00 !important;
}
`;

const filePath = path.resolve('src/index.css');
let css = fs.readFileSync(filePath, 'utf-8');

if (!css.includes('ESTILOS GERAIS PARA ARTIGOS E CURIOSIDADES')) {
  css += '\n' + cssToAdd;
  fs.writeFileSync(filePath, css, 'utf-8');
  console.log('✅ CSS adicionado com sucesso em src/index.css!');
} else {
  console.log('CSS já estava presente em src/index.css.');
}
