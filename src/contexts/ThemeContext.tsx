import React, { createContext, useContext, useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';

export interface ThemeConfig {
  preset: string;
  colors: {
    primary: string;
    secondary: string;
    backgroundPrimary: string;
    backgroundSecondary: string;
    textPrimary: string;
    textSecondary: string;
    lines: string;
  };
  fonts: {
    h1: { family: string; weight: string; style: string };
    h2: { family: string; weight: string; style: string };
    h3: { family: string; weight: string; style: string };
    body: { family: string; weight: string; style: string };
    heading?: string; // keeping these for backwards compatibility if needed
  };
  buttons: {
    primary: { shape: string; radius: string; fill: string; outlineThickness: string; outlineColor: string; border: string; bg: string; text: string; hoverBg: string; hoverText: string; };
    secondary: { shape: string; radius: string; fill: string; outlineThickness: string; outlineColor: string; border: string; bg: string; text: string; hoverBg: string; hoverText: string; };
  };
  icons?: {
    style: 'outline' | 'solid' | '3d' | 'emoji';
  };
  boxes?: {
    radius: string;
    fillType: 'solid' | 'translucent' | 'gradient';
    fillColor: string;
    borderThickness: string;
    borderColor: string;
  };
  panels?: {
    theme: 'dark' | 'light';
  };
  animations: {
    transition: 'none' | 'horizontal' | 'vertical' | 'crossfade' | 'out-in';
  };
  background: {
    type: 'color' | 'image' | 'video' | 'dark' | 'light';
    value: string;
  };
}

export const DEFAULT_THEME: ThemeConfig = {
  preset: 'blue-red-varsity-outline',
  colors: {
    primary: '#d10a0a',
    secondary: '#1c1a8f',
    backgroundPrimary: '#000000',
    backgroundSecondary: '#02040a',
    textPrimary: '#ffffff',
    textSecondary: '#c8d2ec',
    lines: '#1c1a8f',
  },
  fonts: {
    h1: { family: "'VarsityRegular', serif", weight: '400', style: 'normal' },
    h2: { family: "'VarsityRegular', serif", weight: '400', style: 'normal' },
    h3: { family: 'Arial, "DM Sans", Helvetica, sans-serif', weight: '700', style: 'normal' },
    body: { family: 'Arial, "DM Sans", Helvetica, sans-serif', weight: '400', style: 'normal' },
    heading: 'Arial, "DM Sans", Helvetica, sans-serif',
  },
  buttons: {
    primary: {
      shape: 'rounded',
      radius: '10px',
      fill: 'solid',
      outlineThickness: '0px',
      outlineColor: '#d10a0a',
      border: 'none',
      bg: '#d10a0a',
      text: '#ffffff',
      hoverBg: '#1c1a8f',
      hoverText: '#ffffff',
    },
    secondary: {
      shape: 'rounded',
      radius: '10px',
      fill: 'outline',
      outlineThickness: '1.5px',
      outlineColor: '#1c1a8f',
      border: '1.5px solid transparent',
      bg: 'transparent',
      text: '#ffffff',
      hoverBg: '#d10a0a',
      hoverText: '#ffffff',
    },
  },
  icons: {
    style: 'outline'
  },
  boxes: {
    radius: '14px',
    fillType: 'gradient',
    fillColor: '#02040a',
    borderThickness: '1.5px',
    borderColor: '#1c1a8f'
  },
  panels: {
    theme: 'dark'
  },
  animations: {
    transition: 'none',
  },
  background: {
    type: 'dark',
    value: '#000000',
  }
};

export const UPGRADE_CLUB_OFFICIAL_PRESET = {
  id: 'upgrade_club_varsity_oficial',
  name: 'Upgrade Club (Layout Oficial Atual)',
  description: 'Varsity Regular com contorno diagonal Azul Royal (#1c1a8f -> #3b4cff) e Vermelho Carmesim (#d10a0a), boxes escuros #02040a, Arial/DM Sans negrito e ícones em azul padrão (#3b4cff).',
  theme: DEFAULT_THEME,
};

const THEME_STORAGE_KEY = 'rg_bar_club_theme_varsity_v4';

const isLegacyOrangeTheme = (data?: Partial<ThemeConfig> | null): boolean => {
  if (!data) return false;
  const primary = (data.colors?.primary || '').toLowerCase();
  const h1Font = (data.fonts?.h1?.family || '').toLowerCase();
  return (
    data.preset === 'orange-black-straight-line' ||
    data.preset === 'blue-red-neon-varsity' ||
    data.preset === 'blue-red-varsity-dark' ||
    primary.includes('4d00') ||
    h1Font.includes('graduate') ||
    h1Font.includes('alfa slab') ||
    h1Font.includes('alumni sans')
  );
};

const ThemeContext = createContext<{theme: ThemeConfig; loading: boolean}>({
  theme: DEFAULT_THEME,
  loading: true,
});

const getStoredTheme = (): ThemeConfig => {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (isLegacyOrangeTheme(parsed)) return DEFAULT_THEME;
      return {
        ...DEFAULT_THEME,
        ...parsed,
        colors: { ...DEFAULT_THEME.colors, ...parsed.colors },
        fonts: { ...DEFAULT_THEME.fonts, ...parsed.fonts },
        buttons: { ...DEFAULT_THEME.buttons, ...parsed.buttons },
        boxes: parsed.boxes ? { ...DEFAULT_THEME.boxes, ...parsed.boxes } : DEFAULT_THEME.boxes,
        background: parsed.background ? { ...DEFAULT_THEME.background, ...parsed.background } : DEFAULT_THEME.background,
      };
    }
  } catch (e) {
    console.error("Error reading stored theme from localStorage:", e);
  }
  return DEFAULT_THEME;
};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeConfig>(getStoredTheme);
  const [loading, setLoading] = useState(() => {
    try {
      return !localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'settings', 'layout_config'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as Partial<ThemeConfig>;
        if (!isLegacyOrangeTheme(data)) {
          const mergedTheme = {
            ...DEFAULT_THEME,
            ...data,
            fonts: { ...DEFAULT_THEME.fonts, ...data.fonts },
            buttons: { ...DEFAULT_THEME.buttons, ...data.buttons },
            colors: { ...DEFAULT_THEME.colors, ...data.colors },
            boxes: data.boxes ? { ...DEFAULT_THEME.boxes, ...data.boxes } : DEFAULT_THEME.boxes,
          };
          setTheme(mergedTheme);
          try {
            localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(mergedTheme));
          } catch (e) {
            console.error("Error saving theme to localStorage:", e);
          }
        }
      }
      setLoading(false);
    }, (error) => {
      console.error("Error fetching theme:", error);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    const root = document.documentElement;

    // Apply core brand colors (Red #d10a0a + Royal Blue #1c1a8f + Ultra-dark box interior #02040a)
    root.style.setProperty('--primary-red', theme.colors.primary);
    root.style.setProperty('--primary-glow', '#d10a0a');
    root.style.setProperty('--neon-red', '#d10a0a');
    root.style.setProperty('--neon-red-dark', '#d10a0a');
    root.style.setProperty('--neon-red-bright', '#d10a0a');
    root.style.setProperty('--neon-blue', '#1c1a8f');
    root.style.setProperty('--neon-blue-bright', '#3b4cff');
    root.style.setProperty('--neon-blue-title', '#3b4cff');
    root.style.setProperty('--surface-navy', '#02040a');

    root.style.setProperty('--bg-dark', theme.colors.backgroundPrimary);
    root.style.setProperty('--text-light', theme.colors.textPrimary);
    root.style.setProperty('--text-muted', theme.colors.textSecondary);
    root.style.setProperty('--text-gray', theme.colors.textSecondary);

    root.style.setProperty('--theme-color-primary', theme.colors.primary);
    root.style.setProperty('--theme-color-secondary', theme.colors.secondary);
    root.style.setProperty('--theme-bg-primary', theme.colors.backgroundPrimary);
    root.style.setProperty('--theme-bg-secondary', theme.colors.backgroundSecondary);
    root.style.setProperty('--theme-text-primary', theme.colors.textPrimary);
    root.style.setProperty('--theme-text-secondary', theme.colors.textSecondary);
    root.style.setProperty('--theme-color-lines', theme.colors.lines);

    // Apply typography: VarsityRegular (contorno + vazamento + preenchimento) for display titles & Arial/DM Sans for body
    const displayFont = theme.fonts.h1?.family || "'VarsityRegular', serif";
    const headingFont = theme.fonts.heading || 'Arial, "DM Sans", Helvetica, sans-serif';
    const bodyFont = theme.fonts.body?.family || 'Arial, "DM Sans", Helvetica, sans-serif';
    root.style.setProperty('--font-alfa', displayFont);
    root.style.setProperty('--theme-font-heading', headingFont);
    root.style.setProperty('--theme-font-body', bodyFont);
    root.style.setProperty('--font-oswald', headingFont);
    root.style.setProperty('--font-barlow', bodyFont);
    root.style.setProperty('--theme-font-h1', theme.fonts?.h1?.family || displayFont);
    root.style.setProperty('--theme-font-h2', theme.fonts?.h2?.family || displayFont);
    root.style.setProperty('--theme-font-h3', theme.fonts?.h3?.family || headingFont);

    // Load Google Fonts dynamically (DM Sans fallback for Arial)
    try {
      const linkId = 'dynamic-google-fonts';
      let link = document.getElementById(linkId) as HTMLLinkElement;
      if (!link) {
        link = document.createElement('link');
        link.id = linkId;
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      }
      link.href = 'https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap';
    } catch (e) {
      console.error('Error loading dynamic fonts', e);
    }

    // Background type mapping
    root.style.setProperty('--theme-bg-type', theme.background.type);
    root.style.setProperty('--theme-bg-value', theme.background.value);

    // Apply Box styling (5% rounded corners + ultra-dark near-black surface)
    if (theme.boxes) {
      root.style.setProperty('--theme-box-radius', theme.boxes.radius || '14px');
      root.style.setProperty('--theme-box-bg', theme.boxes.fillColor || '#02040a');
      root.style.setProperty('--theme-box-border', theme.boxes.borderThickness === '0px' ? 'none' : `${theme.boxes.borderThickness} solid transparent`);
    }

    // Apply Button styling
    if (theme.buttons) {
      if (theme.buttons.primary) {
        root.style.setProperty('--theme-btn-primary-radius', theme.buttons.primary.radius || '10px');
        root.style.setProperty('--theme-btn-primary-border', theme.buttons.primary.border || 'none');
        root.style.setProperty('--theme-btn-primary-bg', theme.buttons.primary.bg || theme.colors.primary);
        root.style.setProperty('--theme-btn-primary-text', theme.buttons.primary.text || '#ffffff');
        root.style.setProperty('--theme-btn-primary-hover-bg', theme.buttons.primary.hoverBg || '#1c1a8f');
        root.style.setProperty('--theme-btn-primary-hover-text', theme.buttons.primary.hoverText || '#ffffff');
      }
      if (theme.buttons.secondary) {
        root.style.setProperty('--theme-btn-secondary-radius', theme.buttons.secondary.radius || '10px');
        root.style.setProperty('--theme-btn-secondary-border', theme.buttons.secondary.border || '1.5px solid transparent');
        root.style.setProperty('--theme-btn-secondary-bg', theme.buttons.secondary.bg || 'transparent');
        root.style.setProperty('--theme-btn-secondary-text', theme.buttons.secondary.text || '#ffffff');
        root.style.setProperty('--theme-btn-secondary-hover-bg', theme.buttons.secondary.hoverBg || theme.colors.primary);
        root.style.setProperty('--theme-btn-secondary-hover-text', theme.buttons.secondary.hoverText || '#ffffff');
      }
    }

  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, loading }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useThemeConfig = () => useContext(ThemeContext);
