export const LINKS = {
  whatsapp: 'https://wa.me/5511926596659',
  comunidade: '',
  agenda: '/agenda',
  x: 'https://x.com/upgradesxclub',
  instagram: 'https://www.instagram.com/upgradeclub/',
  googleReviews:
    'https://www.google.com/search?q=upgrade+club&rlz=1C1ONGR_enBR1143BR1143&oq=upgrade+club&gs_lcrp=EgZjaHJvbWUqBggAEEUYOzIGCAAQRRg7MhUIARAuGEMYrwEYxwEYgAQYigUYjgUyBwgCEAAYgAQyDAgDEAAYFBiHAhiABDIHCAQQABiABDIGCAUQRRg8MgYIBhBFGDwyBggHEEUYPNIBCDI4NTZqMGo3qAIIsAIB&sourceid=chrome&source=chrome.ob&ie=UTF-8#lrd=0x94ce591b68ff1461:0x4e0472854980fed2,3,,,,',
  email: 'mailto:contato@upgradeclub.com.br',
};

export const BRAND_LOGOS = {
  horizontalWhite: 'https://static.wixstatic.com/media/02c8e0_8339ee70c1ac42998413ce3e243ac3fb~mv2.png',
  horizontalDark: 'https://static.wixstatic.com/media/02c8e0_dc0421d360a244349b499fcc0defc992~mv2.png',
  squareWhite: 'https://static.wixstatic.com/media/02c8e0_2aa672de0b0742d78cb4e3ec27c9787c~mv2.png',
  squareColor: 'https://static.wixstatic.com/media/02c8e0_5ae9bb780eba446bb4f91e6dcd1f550b~mv2.png',
} as const;

const LEGACY_LOGO_MARKERS = [
  '02c8e0_c9a924fb8b264b11acdba8b2e5c5cde2',
  '02c8e0_c9f64999485248aba58a64d3019b14cf',
  '@rgbarclub-geral-logo',
  '@rgbarclub-geral-favicon',
  'wix_1781725028931_dv8245',
];

export function isLegacyLogoUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  return LEGACY_LOGO_MARKERS.some((marker) => trimmed.includes(marker));
}

export function resolveHorizontalWhiteLogo(url?: string | null): string {
  return isLegacyLogoUrl(url) ? BRAND_LOGOS.horizontalWhite : String(url).trim();
}

export function resolveSquareWhiteLogo(url?: string | null): string {
  return isLegacyLogoUrl(url) ? BRAND_LOGOS.squareWhite : String(url).trim();
}

export function resolveAgeGateLogo(url?: string | null): string {
  if (isLegacyLogoUrl(url)) return BRAND_LOGOS.squareColor;
  const trimmed = String(url).trim();
  if (trimmed.includes('02c8e0_2aa672de0b0742d78cb4e3ec27c9787c')) {
    return BRAND_LOGOS.squareColor;
  }
  return trimmed;
}

export const IMAGES = {
  logo: BRAND_LOGOS.horizontalWhite,
  favicon: BRAND_LOGOS.squareColor,
  banner: 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg',
  team: {
    rodrigo: 'https://static.wixstatic.com/media/02c8e0_5fcb275076e74ac7ad00f2ec9daa5b66~mv2.png',
    uel: 'https://static.wixstatic.com/media/02c8e0_e9877defceb0441da3b0ed92ba454b59~mv2.png',
  },
  spaces: {
    fachada: 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg',
    entrada: 'https://static.wixstatic.com/media/02c8e0_4cf552f4e8f74c7ba14305d9258b8261~mv2.jpg',
    bar: 'https://static.wixstatic.com/media/02c8e0_b492c3b4949345cc86a7195f6092d712~mv2.jpg',
    cruising: 'https://static.wixstatic.com/media/02c8e0_b4dc28b2a5c44268b8099fa9708a3363~mv2.jpg',
    slings: 'https://static.wixstatic.com/media/02c8e0_71a3f0104a9c44cabd0ef65fe5d4114c~mv2.jpg',
  },
};

export const VIDEOS = {
  institutional:
    'https://video.wixstatic.com/video/02c8e0_c5b2cfc594184e6389af84e8bf882ba3/720p/mp4/file.mp4',
};
