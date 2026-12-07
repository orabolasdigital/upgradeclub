export const LINKS = {
    whatsapp: 'https://wa.me/5511926596659',
    comunidade: 'https://chat.whatsapp.com/JJJ69o2yeVmDHljtbNDQD5',
    agenda: 'https://chat.whatsapp.com/JJJ69o2yeVmDHljtbNDQD5',
    membrosSP: 'https://chat.whatsapp.com/Kl21PU5wDqI8FNmAJw350n',
    clubSP: 'https://chat.whatsapp.com/LYo4R3jOCdFAKgmAjTuaha',
    pig: 'https://chat.whatsapp.com/Hc5bOpMLbjJ16pNXp1qlT1',
    fistClub: 'https://chat.whatsapp.com/L4L0YjackAr1kC3PX4xJmJ',
    scatClub: 'https://chat.whatsapp.com/IWvYLyrrG7nAxCGauh0Rr6',
    chatBR: 'https://www.rgbarclub.com/guias/gruposwhatsapprgbarclub',
    x: 'https://x.com/rgbarclub',
    instagram: 'https://www.instagram.com/rgbarclubleathers',
    facebook: 'https://www.facebook.com/rgbarclubleatherss',
    googleReviews: 'https://www.google.com/search?q=upgrade+club&rlz=1C1ONGR_enBR1143BR1143&oq=upgrade+club&gs_lcrp=EgZjaHJvbWUqBggAEEUYOzIGCAAQRRg7MhUIARAuGEMYrwEYxwEYgAQYigUYjgUyBwgCEAAYgAQyDAgDEAAYFBiHAhiABDIHCAQQABiABDIGCAUQRRg8MgYIBhBFGDwyBggHEEUYPNIBCDI4NTZqMGo3qAIIsAIB&sourceid=chrome&source=chrome.ob&ie=UTF-8#lrd=0x94ce591b68ff1461:0x4e0472854980fed2,3,,,,',
    email: 'mailto:rgbarclubleather@gmail.com',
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
    banner: '/images/@rgbarclub-geral-banner.webp',
    team: {
        anderson: '/images/@rgbarclub-sobre-anderson-avatar.webp?v=2',
        marcelo: '/images/@rgbarclub-sobre-marcelo-avatar.webp?v=2',
        rick: '/images/rick-avatar.png'
    },
    spaces: {
        fachada: '/images/@rgbarclub-sobre-fachada.webp',
        entrada: '/images/@rgbarclub-sobre-entrada-antigo.webp',
        bar: '/images/@rgbarclub-sobre-barsocial-antigo.webp',
        vestiario: '/images/@rgbarclub-sobre-vestiario.webp',
        arena_hard: '/images/@rgbarclub-sobre-arenahard-antigo.webp',
        arena_sling: '/images/@rgbarclub-sobre-arenasling-antigo.webp',
        lounge: '/images/@rgbarclub-sobre-loungeprive-antigo.webp',
        corredor_piss: '/images/@rgbarclub-sobre-corredorpiss.webp',
        banho: '/images/@rgbarclub-sobre-banho.webp',
        fumodromo: '/images/@rgbarclub-sobre-fumodromo.webp'
    },
    combos: {
        hot: '/images/@rgbarclub-combo-hot.webp',
        dom: '/images/@rgbarclub-combo-dom.webp',
        sub: '/images/@rgbarclub-combo-sub.webp',
        piss: '/images/@rgbarclub-combo-piss.webp',
        fist: '/images/@rgbarclub-combo-fist.webp',
        hard: '/images/@rgbarclub-combo-hard.webp'
    }
};

export const VIDEOS = {
    institutional: '/images/@rgbarclub-inicio-video.mp4'
};
