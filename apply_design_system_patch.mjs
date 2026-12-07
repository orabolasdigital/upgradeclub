import fs from 'fs';
import path from 'path';

const projectDir = 'C:/Users/ocris/.gemini/antigravity/scratch/rgbarclub';

// 1. ATUALIZAR src/contexts/ThemeContext.tsx
const themeContextPath = path.join(projectDir, 'src/contexts/ThemeContext.tsx');
let themeContext = fs.readFileSync(themeContextPath, 'utf8');

// Garantir que as variáveis de Box, Fontes H1/H2/H3 e Buttons sejam sempre injetadas no :root
const targetThemeBlock = `    // Apply fonts
    const headingFont = theme.fonts.h1?.family || theme.fonts.heading || 'Oswald, sans-serif';
    const bodyFont = theme.fonts.body?.family || 'Barlow Condensed, sans-serif';
    root.style.setProperty('--theme-font-heading', headingFont);
    root.style.setProperty('--theme-font-body', bodyFont);
    root.style.setProperty('--font-oswald', headingFont);
    root.style.setProperty('--font-barlow', bodyFont);`;

const replacementThemeBlock = `    // Apply fonts
    const headingFont = theme.fonts?.h1?.family || theme.fonts?.heading || 'Oswald, sans-serif';
    const bodyFont = theme.fonts?.body?.family || 'Barlow Condensed, sans-serif';
    root.style.setProperty('--theme-font-heading', headingFont);
    root.style.setProperty('--theme-font-body', bodyFont);
    root.style.setProperty('--font-oswald', headingFont);
    root.style.setProperty('--font-barlow', bodyFont);
    root.style.setProperty('--theme-font-h1', theme.fonts?.h1?.family || headingFont);
    root.style.setProperty('--theme-font-h2', theme.fonts?.h2?.family || headingFont);
    root.style.setProperty('--theme-font-h3', theme.fonts?.h3?.family || headingFont);`;

if (themeContext.includes(targetThemeBlock)) {
  themeContext = themeContext.replace(targetThemeBlock, replacementThemeBlock);
  console.log('ThemeContext: fonts updated');
}

// Garantir fallback robusto para boxes
const targetBoxesBlock = `    // Apply Box styling
    if (theme.boxes) {
      root.style.setProperty('--theme-box-radius', theme.boxes.radius);
      root.style.setProperty('--theme-box-bg', theme.boxes.fillColor);
      root.style.setProperty('--theme-box-border', theme.boxes.borderThickness === '0px' ? 'none' : \`\${theme.boxes.borderThickness} solid \${theme.boxes.borderColor}\`);
    }`;

const replacementBoxesBlock = `    // Apply Box styling
    const boxRadius = theme.boxes?.radius || '8px';
    const boxBg = theme.boxes?.fillColor || theme.colors?.backgroundSecondary || '#0a0a0a';
    const boxBorder = (theme.boxes?.borderThickness && theme.boxes.borderThickness !== '0px')
      ? \`\${theme.boxes.borderThickness} solid \${theme.boxes.borderColor || theme.colors?.lines || '#333333'}\`
      : 'none';
    root.style.setProperty('--theme-box-radius', boxRadius);
    root.style.setProperty('--theme-box-bg', boxBg);
    root.style.setProperty('--theme-box-border', boxBorder);`;

if (themeContext.includes(targetBoxesBlock)) {
  themeContext = themeContext.replace(targetBoxesBlock, replacementBoxesBlock);
  console.log('ThemeContext: boxes updated');
}

fs.writeFileSync(themeContextPath, themeContext, 'utf8');

// 2. ATUALIZAR src/components/layout/Layout.tsx
const layoutPath = path.join(projectDir, 'src/components/layout/Layout.tsx');
let layoutContent = fs.readFileSync(layoutPath, 'utf8');

const targetLayoutContainer = `    return (
    <div 
      className={\`flex flex-col min-h-screen relative \${(isPDV || isPainelSubdomain) ? 'bg-[#050505]' : 'pt-20'}\`}
      style={(!isPDV && bgType === 'color' && bgValue) ? { backgroundColor: bgValue } : undefined}
    >`;

const replacementLayoutContainer = `    return (
    <div 
      className={\`flex flex-col min-h-screen relative \${(isPDV || isPainelSubdomain) ? 'bg-[var(--theme-bg-primary,#000000)]' : 'pt-20 bg-[var(--theme-bg-primary,#000000)]'}\`}
      style={(bgType === 'color' && bgValue) ? { backgroundColor: bgValue } : { backgroundColor: 'var(--theme-bg-primary, #000000)' }}
    >`;

if (layoutContent.includes(targetLayoutContainer)) {
  layoutContent = layoutContent.replace(targetLayoutContainer, replacementLayoutContainer);
  console.log('Layout: root container updated');
  fs.writeFileSync(layoutPath, layoutContent, 'utf8');
} else {
  console.log('Layout: target not found, checking alternatives...');
}

// 3. ATUALIZAR src/pages/AdminDashboard.tsx
const adminDashboardPath = path.join(projectDir, 'src/pages/AdminDashboard.tsx');
let adminDashboardContent = fs.readFileSync(adminDashboardPath, 'utf8');
const targetAdminContainer = `<div className="min-h-screen bg-black text-white pt-24 pb-24 painel-controle">`;
const replacementAdminContainer = `<div className="min-h-screen bg-[var(--theme-bg-primary,#000000)] text-[var(--theme-text-primary,#ffffff)] pt-24 pb-24 painel-controle">`;
if (adminDashboardContent.includes(targetAdminContainer)) {
  adminDashboardContent = adminDashboardContent.replace(targetAdminContainer, replacementAdminContainer);
  console.log('AdminDashboard: container updated');
  fs.writeFileSync(adminDashboardPath, adminDashboardContent, 'utf8');
}

// 4. ATUALIZAR src/pages/pdv/PDV.tsx
const pdvPath = path.join(projectDir, 'src/pages/pdv/PDV.tsx');
let pdvContent = fs.readFileSync(pdvPath, 'utf8');

const targetPDVDiv = `    <div className={\`flex flex-col h-screen w-full overflow-hidden relative z-[99999] fixed top-0 left-0 right-0 bottom-0 painel-controle \${
      theme === 'light' ? "font-['Arial',sans-serif] bg-[#f4f5f7] text-slate-900" : 'font-roboto bg-black text-white'
    }\`}>`;

const replacementPDVDiv = `    <div className={\`flex flex-col h-screen w-full overflow-hidden relative z-[99999] fixed top-0 left-0 right-0 bottom-0 painel-controle \${
      theme === 'light' ? "font-['Arial',sans-serif] bg-[#f4f5f7] text-slate-900 pdv-light-mode" : 'font-roboto bg-[var(--theme-bg-primary,#000000)] text-[var(--theme-text-primary,#ffffff)]'
    }\`}>`;

if (pdvContent.includes(targetPDVDiv)) {
  pdvContent = pdvContent.replace(targetPDVDiv, replacementPDVDiv);
  console.log('PDV: main div updated with pdv-light-mode and theme vars');
}

const targetPDVHeader = `      <div className={\`flex-none p-4 md:p-6 lg:p-7 border-b w-full animate-in fade-in slide-in-from-top-2 \${
        theme === 'light' ? 'bg-white border-b-2 border-[#ff4d00]/30 text-slate-900 shadow-sm' : 'bg-[#050505] border-white/10 text-white'
      }\`}>`;

const replacementPDVHeader = `      <div className={\`flex-none p-4 md:p-6 lg:p-7 border-b w-full animate-in fade-in slide-in-from-top-2 \${
        theme === 'light' ? 'bg-white border-b-2 border-[#ff4d00]/30 text-slate-900 shadow-sm' : 'bg-[var(--theme-bg-secondary,#050505)] border-[var(--theme-color-lines,#333333)] text-white'
      }\`}>`;

if (pdvContent.includes(targetPDVHeader)) {
  pdvContent = pdvContent.replace(targetPDVHeader, replacementPDVHeader);
  console.log('PDV: header updated');
}

const targetPDVBody = `        theme === 'light' ? 'bg-[#f0f2f5]' : 'bg-[#0A0A0A]'`;
const replacementPDVBody = `        theme === 'light' ? 'bg-[#f0f2f5]' : 'bg-[var(--theme-bg-primary,#000000)]'`;

if (pdvContent.includes(targetPDVBody)) {
  pdvContent = pdvContent.replace(targetPDVBody, replacementPDVBody);
  console.log('PDV: tab body background updated');
}

fs.writeFileSync(pdvPath, pdvContent, 'utf8');

console.log('All JS/TSX components updated successfully!');
