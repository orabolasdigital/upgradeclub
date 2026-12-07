export interface OfficialGalleryItem {
  image: string;
  label: string;
  link?: string;
}

export interface OfficialGalleryCategory {
  title: string;
  items: OfficialGalleryItem[];
}

export const OFFICIAL_GALLERY_CATEGORIES: OfficialGalleryCategory[] = [
  {
    title: 'Dark / Play Ground',
    items: [
      {
        image: 'https://static.wixstatic.com/media/02c8e0_b4dc28b2a5c44268b8099fa9708a3363~mv2.jpg',
        label: 'Dark / Play Ground 1',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_595317e5c64d4789abdf28b3bad24bb2~mv2.jpg',
        label: 'Dark / Play Ground 2',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_884b841f3e5c48b3bc86655747e68593~mv2.jpg',
        label: 'Dark / Play Ground 3',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_20118f572569466abce7aee72427e18d~mv2.jpg',
        label: 'Dark / Play Ground 4',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_ca93ac1577154d37b23bae23f7ad2a44~mv2.jpg',
        label: 'Dark / Play Ground 5',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_f6a91c3c343e4b7fa7bfb64cab239d84~mv2.jpg',
        label: 'Dark / Play Ground 6',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_c4e24fa3f9e74479ac0825243ad2f8c4~mv2.jpg',
        label: 'Dark / Play Ground 7',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_ece7b92b62364490a6c824dcd05d6bfd~mv2.jpg',
        label: 'Dark / Play Ground 8',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_b495a1a14bfa416a8013554d67519d9f~mv2.jpg',
        label: 'Dark / Play Ground 9',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_ef4565e9495340e4b31022d6264e19e4~mv2.jpg',
        label: 'Dark / Play Ground 10',
      },
    ],
  },
  {
    title: 'Lounge / Loja',
    items: [
      {
        image: 'https://static.wixstatic.com/media/02c8e0_b492c3b4949345cc86a7195f6092d712~mv2.jpg',
        label: 'Lounge / Loja 1',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_d03e7b70789f43e0b5231b0b02046ee5~mv2.jpg',
        label: 'Lounge / Loja 2',
      },
    ],
  },
  {
    title: 'Fumódromo',
    items: [
      {
        image: 'https://static.wixstatic.com/media/02c8e0_8404cf2de0354ea2b1bc43292c9aa592~mv2.jpg',
        label: 'Fumódromo',
      },
    ],
  },
  {
    title: 'Entrada',
    items: [
      {
        image: 'https://static.wixstatic.com/media/02c8e0_deb760169eaf44fcb7edac4fa3bb860e~mv2.jpg',
        label: 'Entrada 1',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_69764b0a2b7a431c880d6ed9dabf3a8f~mv2.jpg',
        label: 'Entrada 2',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_a5106f5789bc43f08ea9bf3058f0542c~mv2.jpg',
        label: 'Entrada 3',
      },
    ],
  },
  {
    title: 'Vestiário',
    items: [
      {
        image: 'https://static.wixstatic.com/media/02c8e0_71a3f0104a9c44cabd0ef65fe5d4114c~mv2.jpg',
        label: 'Vestiário 1',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_1433d034c63f4e9e90ca4aea26682cf7~mv2.jpg',
        label: 'Vestiário 2',
      },
    ],
  },
  {
    title: 'Bar',
    items: [
      {
        image: 'https://static.wixstatic.com/media/02c8e0_4cf552f4e8f74c7ba14305d9258b8261~mv2.jpg',
        label: 'Bar 1',
      },
      {
        image: 'https://static.wixstatic.com/media/02c8e0_237b8d0d68f34ce4bd40023a1242d6a4~mv2.jpg',
        label: 'Bar 2',
      },
    ],
  },
];

const SOCIAL_EXCLUDE_TERMS = [
  'xvideos',
  'x vídeos',
  'x videos',
  'twitter',
  'instagram',
  'facebook',
  'do x',
  'rg no x',
  'x e ',
];

const LEGACY_GALLERY_MARKERS = [
  '/images/@rgbarclub-',
  '/drive/Gallery/',
  '02c8e0_569ca6e10a9a426e9514fc8035ce7fae',
  '02c8e0_315abb343fa74b1dae3922ea8364d6af',
  '02c8e0_fb337c9f2d8b43b1a06fddf27a3f6fc6',
  '02c8e0_0e82c4232b4d48bc998c61ba880452a1',
];

export function filterPhotoGalleryCategories<T extends { title: string; items: any[] }>(
  categories: T[]
): T[] {
  return (categories || []).filter((cat) => {
    const titleLow = String(cat?.title || '').toLowerCase();
    return !SOCIAL_EXCLUDE_TERMS.some((term) => titleLow.includes(term));
  });
}

export function isLegacyGalleryData(categories?: OfficialGalleryCategory[] | null): boolean {
  if (!Array.isArray(categories) || categories.length === 0) return true;
  const photoCategories = filterPhotoGalleryCategories(categories);
  const photoItems = photoCategories.flatMap((c) =>
    (c.items || []).filter((i) => i && i.image && !i.link)
  );
  if (photoItems.length === 0) return true;
  return photoItems.every((item) =>
    LEGACY_GALLERY_MARKERS.some((marker) => String(item.image).includes(marker))
  );
}

export function resolveOfficialGalleryCategories(
  rawCategories?: OfficialGalleryCategory[] | null
): OfficialGalleryCategory[] {
  if (isLegacyGalleryData(rawCategories)) {
    return OFFICIAL_GALLERY_CATEGORIES;
  }
  return filterPhotoGalleryCategories(rawCategories || []);
}
