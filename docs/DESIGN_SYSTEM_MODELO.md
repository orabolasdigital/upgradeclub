# Relatório Completo do Design System — Upgrade Club (Modelo Oficial para Importação)

> **Versão:** 2.0 (Oficial Atual — Único Design System ativo no sistema)  
> **Identidade:** `upgrade_club_varsity_oficial` (`blue-red-varsity-outline`)  
> **Stack Alvo:** React 19 + TypeScript + Tailwind CSS v4 + Vite + Phosphor Icons  

Este documento reúne **todos os tokens, regras tipográficas, superfícies, gradientes, componentes, variáveis CSS e o esquema JSON** do Design System atual do **Upgrade Club**, pronto para ser usado como modelo base e importado em novos projetos.

---

## 1. Direção Visual e Princípios

1. **Alto contraste sobre fundo ultra-escuro:** Fundo principal preto absoluto (`#000000`) e superfícies internas quase pretas com leve carga azulada (`#02040a` e `#090c14` no painel).
2. **Assinatura cromática binária:** **Azul Royal** (`#1c1a8f` → `#3b4cff`) e **Vermelho Carmesim** (`#d10a0a` → `#e61919`). Nenhuma variação de laranja ou dourado legado.
3. **Boxes limpos sem sombra externa:** Contorno fino (`1.5px`) em degradê diagonal Azul → Vermelho com cantos arredondados (`14px`) e `box-shadow: none`.
4. **Botões com hierarquia clara:**
   - **Sólido Primário:** Preenchimento sólido `#d10a0a`, texto `#ffffff`, hover `#1c1a8f`, sem brilho neon.
   - **Vazado / Secundário (Outline Neon):** Borda degradê diagonal `1.5px`, preenchimento interno ultra-escuro e glow sutil azul/vermelho, preenchendo com gradiente no hover.
5. **Tipografia dupla de alto impacto:** Display universitária com contorno (**Varsity Regular**) para `H1`/`H2` e sans-serif geométrica/limpa (**DM Sans / Arial**) em negrito para sub-cabeçalhos e UI.

---

## 2. Paleta de Cores Completa

### 2.1 Cores de Marca (Site Público e Componentes)

| Token CSS | Hex / Valor | Função |
| --- | --- | --- |
| `--theme-color-primary` / `--neon-red` | `#d10a0a` | Ação primária, CTA sólido, destaques críticos, seleção de texto |
| `--neon-red-hover` | `#b00808` | Hover em botões sólidos vermelhos |
| `--neon-red-accent` | `#e61919` | Extremidade quente do gradiente diagonal |
| `--theme-color-secondary` / `--neon-blue` | `#1c1a8f` | Azul Royal estrutural, hover primário, chips ativos |
| `--neon-blue-bright` / `--neon-blue-title` | `#3b4cff` | Títulos de destaque, ícones principais, foco de inputs e links |
| `--neon-magenta-mid` | `#9b1240` | Ponto intermediário de transição do degradê Azul ↔ Vermelho |

### 2.2 Fundos e Superfícies (Dark Mode Oficial)

| Token CSS | Hex / Valor | Função |
| --- | --- | --- |
| `--theme-bg-primary` / `--bg-dark` | `#000000` | Fundo global da página |
| `--theme-bg-secondary` / `--surface-navy` | `#02040a` | Interior padrão de boxes, cards e modais do site |
| `--surface-navy-deep` | `#010206` | Camadas de profundidade inferior |
| Painel Admin Card | `#090c14` | Fundo dos boxes/cards no Painel de Controles |
| Painel Admin Hover | `#0d1220` | Estado hover dos boxes do Painel de Controles |
| Painel Degustação Banner | `#0d1224` | Barra superior de status demonstrativo |

### 2.3 Textos, Divisórias e Semântica

| Token / Uso | Hex / Valor | Função |
| --- | --- | --- |
| `--theme-text-primary` / `--text-light` | `#ffffff` | Títulos principais, texto em destaque |
| `--theme-text-secondary` / `--text-muted` | `#c8d2ec` | Parágrafos e textos secundários legíveis |
| Texto auxiliar | `#9eb0dc` / `#9ca3af` | Legendas, metadados e rótulos de formulários |
| `--theme-color-lines` | `rgba(59, 76, 255, 0.35)` | Linhas divisórias e bordas sutis |
| Sucesso (`--color-rg-success`) | `#39b54a` / `#10b981` | Confirmações, status ativo/aprovado |
| WhatsApp CTA | `#25D366` (hover `#1ebe5d`, texto `#000000`) | Botões de atendimento/contratação no WhatsApp |
| Aviso / Alerta | `amber-500/40` + `amber-950/30` | Notificações de modo leitura e limpeza de mídias |

---

## 3. Gradientes e Bordas Oficiais

| Token CSS | Valor Completo | Onde é usado |
| --- | --- | --- |
| `--surface-box-gradient` | `linear-gradient(160deg, #03060e 0%, #000000 100%)` | Preenchimento interno de boxes e modais |
| `--surface-outline-btn-bg` | `linear-gradient(160deg, #040712 0%, #000000 100%)` | Fundo interno de botões vazados |
| `--neon-border-gradient` | `linear-gradient(135deg, #1c1a8f 0%, #3b4cff 30%, #9b1240 64%, #d10a0a 84%, #e61919 100%)` | Borda diagonal de 1.5px em boxes, modais e botões outline |
| `--neon-fill-gradient` | `linear-gradient(135deg, #1c1a8f 0%, #d10a0a 100%)` | Hover de botões vazados e preenchimentos de destaque |
| `--event-gradient` | `linear-gradient(135deg, #d10a0a 0%, #9b1240 38%, #3b4cff 78%, #1c1a8f 100%)` | Cards de eventos (Home, Agenda e Interativos) |
| Cabeçalho `.rg-header` | `linear-gradient(95deg, #070b1d 0%, #0b0b16 52%, #1a070c 100%)` | Barra fixa superior (com linha inferior 2px em degradê) |
| Rodapé `.rg-footer` | `linear-gradient(135deg, #070b1d 0%, #0b0b16 52%, #1a070c 100%)` | Rodapé institucional |
| Glow de botões outline | `-1px -1px 8px rgba(59, 76, 255, 0.42), 1px 1px 10px rgba(209, 10, 10, 0.45)` | Sombra neon exclusiva de botões outline |

---

## 4. Tipografia

### 4.1 Famílias e Carregamento

- **Display (`VarsityRegular`):** Arquivo local `/fonts/varsity-regular.ttf?v=2`, peso `400`, `font-synthesis: none`, sempre `text-transform: uppercase`, `letter-spacing: 0.04em`.
- **UI & Corpo (`Arial, "DM Sans", Helvetica, sans-serif`):** Google Fonts `DM Sans` (pesos `400, 500, 600, 700, 800`) com fallback `Arial`.

### 4.2 Escala e Hierarquia

| Nível / Classe | Família | Peso | Caixa / Tracking | Uso |
| --- | --- | --- | --- | --- |
| `h1`, `h2`, `.font-alfa` | `'VarsityRegular', serif` | `400` | `UPPERCASE`, `0.04em` | Títulos hero, nomes de eventos, seções principais |
| `h3`–`h6`, `.font-oswald` | `Arial, 'DM Sans', sans-serif` | `700`–`800` | `UPPERCASE`, `tracking-wider/widest` | Subtítulos, cabeçalhos de cards, botões, chips |
| `p`, `body`, `.font-barlow` | `Arial, 'DM Sans', sans-serif` | `400`–`500` | Normal, `leading-relaxed` | Parágrafos, descrições, formulários, tabelas |
| Menu Desktop `.nav-item` | `Arial, 'DM Sans', sans-serif` | `600` | `11px`, `UPPERCASE`, `1.5px` | Links de navegação do cabeçalho |
| Mobile Title `.mobile-title` | — | `700` | `28px` mobile / `48px` desktop | Títulos responsivos |

> **Regra Mobile:** Em telas `< 768px`, títulos com `md:font-alfa` usam `DM Sans / Arial` em negrito (`700`) para máxima legibilidade, preservando `VarsityRegular` em desktop ou quando `.font-alfa` é aplicado explicitamente.

---

## 5. Superfícies, Boxes e Botões

### 5.1 Boxes e Modais (`.neon-box`, `.event-neon-card`, `.card-consent`, `.popup-content`)

- **Raio de borda:** `14px` (`--theme-box-radius`)
- **Borda:** `1.5px solid transparent` usando `background-clip: padding-box, border-box` com `--surface-box-gradient` + `--neon-border-gradient`
- **Sombra:** `box-shadow: none` (visual limpo e preciso)
- **Cards do Painel (`AdminCard`):** `rounded-xl` (`12px`), `bg-[#090c14]`, `border-[#3b4cff]/25`, hover `border-[#3b4cff]/70 bg-[#0d1220] -translate-y-0.5`. Quando bloqueado, exibe selo de cadeado no canto superior direito (`absolute top-3 right-3 w-7 h-7 rounded-full`).

### 5.2 Botões

| Variante | Classe | Raio | Fundo | Borda | Hover | Altura Mínima |
| --- | --- | --- | --- | --- | --- | --- |
| Primário Sólido | `.btn-rg` / `.btn-admin-secondary` | `10px` | `#d10a0a` | `none` | `#1c1a8f` | `44px`–`48px` |
| Vazado Outline | `.neon-btn-outline` / `.btn-admin-primary` | `10px` | `--surface-outline-btn-bg` | `1.5px` gradiente | `--neon-fill-gradient` | `44px` |
| Chip / Filtro Ativo | — | `12px` | `#1c1a8f` | `1px #3b4cff` | `#1c1a8f` | `42px` |
| Chip / Filtro Inativo | — | `12px` | `#090c14` | `1px #3b4cff/25` | `border-[#3b4cff]/60` | `42px` |
| CTA WhatsApp | — | `12px` | `#25D366` | `none` | `#1ebe5d` | `44px` |

---

## 6. Ícones, Navegação e Layout

- **Biblioteca de Ícones:** Phosphor Icons (`@phosphor-icons/react` e classes `ph` / `ph-fill`).
- **Cor Padrão dos Ícones:** Azul padrão único do sistema (`#3b4cff` / `var(--neon-blue-bright)`) em todas as páginas do site, cabeçalho e Painel de Controles (sem degradê).
- **Cabeçalho Fixo (`.rg-header`):** Altura `84px` no desktop (`padding: 0 40px`, `gap: 4vw`) e `72px` no mobile (`padding: 0 20px`), com `backdrop-filter: blur(14px)` ao rolar.
- **Menu Mobile (`.rg-nav-mobile`):** Gaveta lateral direita (`85vw`, `max-width: 340px`), fundo `linear-gradient(180deg, #03060e 0%, #000000 100%)`, borda esquerda `1.5px solid #1c1a8f`.
- **Container Padrão:** `max-w-[1400px] mx-auto px-4 md:px-8` (e `max-w-[98vw]` para telas densas como Bar, Relatórios e PDV).
- **Breakpoints:** Mobile `< 768px` | Tablet `768px–1024px` | Desktop `> 1024px`.
- **Alvo de toque mínimo (`.touch-target`):** `44px × 44px`.
- **Scrollbar customizada:** `6px` com trilha `#02040a` e polegar `linear-gradient(180deg, #1c1a8f 0%, #d10a0a 100%)`.

---

## 7. Variáveis CSS Prontas para Copiar (`index.css`)

```css
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap');
@import "tailwindcss";

@font-face {
  font-family: 'VarsityRegular';
  src: url('/fonts/varsity-regular.ttf?v=2') format('truetype');
  font-weight: 100 900;
  font-style: normal;
  font-display: swap;
}

:root {
  /* Cores de Marca */
  --neon-blue: #1c1a8f;
  --neon-blue-bright: #3b4cff;
  --neon-blue-title: #3b4cff;
  --neon-red: #d10a0a;
  --neon-red-dark: #d10a0a;
  --neon-red-bright: #d10a0a;
  --neon-red-text: #d10a0a;

  /* Superfícies */
  --surface-navy: #02040a;
  --surface-navy-deep: #010206;
  --surface-box-gradient: linear-gradient(160deg, #03060e 0%, #000000 100%);
  --surface-outline-btn-bg: linear-gradient(160deg, #040712 0%, #000000 100%);

  /* Gradientes Oficiais */
  --neon-border-gradient: linear-gradient(135deg, #1c1a8f 0%, #3b4cff 30%, #9b1240 64%, #d10a0a 84%, #e61919 100%);
  --neon-fill-gradient: linear-gradient(135deg, #1c1a8f 0%, #d10a0a 100%);
  --event-gradient: linear-gradient(135deg, #d10a0a 0%, #9b1240 38%, #3b4cff 78%, #1c1a8f 100%);

  /* Tokens Semânticos */
  --theme-color-primary: #d10a0a;
  --theme-color-secondary: #1c1a8f;
  --theme-bg-primary: #000000;
  --theme-bg-secondary: #02040a;
  --theme-text-primary: #ffffff;
  --theme-text-secondary: #c8d2ec;
  --theme-color-lines: rgba(59, 76, 255, 0.35);

  /* Tipografia */
  --theme-font-h1: 'VarsityRegular', serif;
  --theme-font-h2: 'VarsityRegular', serif;
  --theme-font-h3: Arial, 'DM Sans', Helvetica, sans-serif;
  --theme-font-heading: Arial, 'DM Sans', Helvetica, sans-serif;
  --theme-font-body: Arial, 'DM Sans', Helvetica, sans-serif;

  /* Raios e Botões */
  --theme-box-radius: 14px;
  --theme-box-bg: #02040a;
  --theme-box-border: 1.5px solid transparent;
  --theme-btn-primary-radius: 10px;
  --theme-btn-primary-bg: #d10a0a;
  --theme-btn-primary-text: #ffffff;
  --theme-btn-primary-hover-bg: #1c1a8f;
  --theme-btn-secondary-radius: 10px;
  --theme-btn-secondary-border: 1.5px solid transparent;
  --neon-glow-btn: -1px -1px 8px rgba(59, 76, 255, 0.42), 1px 1px 10px rgba(209, 10, 10, 0.45);
  --neon-glow-btn-hover: -2px -2px 12px rgba(59, 76, 255, 0.62), 2px 2px 14px rgba(209, 10, 10, 0.65);
}
```

---

## 8. Modelo JSON Completo para Importação (`settings/layout_config`)

```json
{
  "id": "upgrade_club_varsity_oficial",
  "name": "Upgrade Club (Layout Oficial Atual)",
  "version": "2.0",
  "preset": "blue-red-varsity-outline",
  "colors": {
    "primary": "#d10a0a",
    "secondary": "#1c1a8f",
    "accentBlue": "#3b4cff",
    "accentCrimson": "#e61919",
    "backgroundPrimary": "#000000",
    "backgroundSecondary": "#02040a",
    "panelCardBg": "#090c14",
    "panelCardHover": "#0d1220",
    "textPrimary": "#ffffff",
    "textSecondary": "#c8d2ec",
    "lines": "#1c1a8f",
    "success": "#39b54a",
    "whatsapp": "#25D366"
  },
  "gradients": {
    "border": "linear-gradient(135deg, #1c1a8f 0%, #3b4cff 30%, #9b1240 64%, #d10a0a 84%, #e61919 100%)",
    "fill": "linear-gradient(135deg, #1c1a8f 0%, #d10a0a 100%)",
    "surface": "linear-gradient(160deg, #03060e 0%, #000000 100%)",
    "header": "linear-gradient(95deg, #070b1d 0%, #0b0b16 52%, #1a070c 100%)",
    "event": "linear-gradient(135deg, #d10a0a 0%, #9b1240 38%, #3b4cff 78%, #1c1a8f 100%)"
  },
  "fonts": {
    "h1": { "family": "'VarsityRegular', serif", "weight": "400", "style": "normal", "transform": "uppercase", "letterSpacing": "0.04em" },
    "h2": { "family": "'VarsityRegular', serif", "weight": "400", "style": "normal", "transform": "uppercase", "letterSpacing": "0.04em" },
    "h3": { "family": "Arial, \"DM Sans\", Helvetica, sans-serif", "weight": "700", "style": "normal" },
    "body": { "family": "Arial, \"DM Sans\", Helvetica, sans-serif", "weight": "400", "style": "normal" },
    "heading": "Arial, \"DM Sans\", Helvetica, sans-serif"
  },
  "buttons": {
    "primary": {
      "shape": "rounded",
      "radius": "10px",
      "fill": "solid",
      "outlineThickness": "0px",
      "outlineColor": "#d10a0a",
      "border": "none",
      "bg": "#d10a0a",
      "text": "#ffffff",
      "hoverBg": "#1c1a8f",
      "hoverText": "#ffffff"
    },
    "secondary": {
      "shape": "rounded",
      "radius": "10px",
      "fill": "outline",
      "outlineThickness": "1.5px",
      "outlineColor": "#1c1a8f",
      "border": "1.5px solid transparent",
      "bg": "transparent",
      "text": "#ffffff",
      "hoverBg": "#d10a0a",
      "hoverText": "#ffffff"
    }
  },
  "icons": {
    "library": "@phosphor-icons/react",
    "style": "outline"
  },
  "boxes": {
    "radius": "14px",
    "fillType": "gradient",
    "fillColor": "#02040a",
    "borderThickness": "1.5px",
    "borderColor": "#1c1a8f",
    "shadow": "none"
  },
  "panels": {
    "theme": "dark"
  },
  "animations": {
    "transition": "none"
  },
  "background": {
    "type": "dark",
    "value": "#000000"
  }
}
```

---

## 9. Passo a Passo para Importar em Outro Projeto

1. **Copie a fonte local:** Leve `public/fonts/varsity-regular.ttf` para a pasta `public/fonts/` do novo projeto.
2. **Importe a fonte de UI:** Adicione `DM Sans` via Google Fonts no `index.html` ou no topo de `src/index.css`.
3. **Instale os ícones:** `npm install @phosphor-icons/react` (e opcionalmente o stylesheet Phosphor Web).
4. **Aplique os tokens CSS:** Cole o bloco `:root` e as classes `.neon-box`, `.neon-btn-outline`, `.btn-rg`, `.btn-admin-primary`, `.btn-admin-secondary`, `.rg-header` e `.rg-footer` no CSS global do novo projeto.
5. **Importe o JSON do tema:** Cole o objeto JSON da Seção 8 no documento `settings/layout_config` (Firestore) ou como `DEFAULT_THEME` no `ThemeContext.tsx` do novo projeto.
6. **Personalize para a nova marca (se desejar):** Basta alterar apenas `--theme-color-primary`, `--theme-color-secondary`, `--neon-blue-bright` e `--neon-border-gradient` para trocar toda a identidade visual mantendo a mesma estrutura e proporções.
