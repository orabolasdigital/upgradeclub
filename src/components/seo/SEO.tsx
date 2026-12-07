import React from 'react';
import { Helmet } from 'react-helmet-async';
import { BRAND_LOGOS } from '../../data/assets';
import { UPGRADE_CLUB_COMPANY_INFO } from '../../data/companyInfo';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: string;
  jsonLd?: Record<string, any> | Array<Record<string, any>>;
  ogTitle?: string;
  ogDescription?: string;
  noindex?: boolean;
  geoRegion?: string;
  geoPlacename?: string;
  geoPosition?: string;
}

export const SEO: React.FC<SEOProps> = ({
  title,
  description,
  keywords,
  image,
  url,
  type = 'website',
  jsonLd,
  ogTitle,
  ogDescription,
  noindex = false,
  geoRegion,
  geoPlacename,
  geoPosition,
}) => {
  const metaEnv = (import.meta as any).env || {};
  const defaultTitle =
    metaEnv.VITE_SEO_TITLE || 'Upgrade Club | Sex Club, Bar e Cruising Masculino em São Paulo';
  const defaultDesc =
    metaEnv.VITE_SEO_DESCRIPTION ||
    'Upgrade Club na Vila Buarque em São Paulo: 400m² com bar completo, labirinto cruising, 4 slings, BDSM e Boys Interativos. Sem patrulhamento, viva o prazer.';
  const defaultKeywords =
    metaEnv.VITE_SEO_KEYWORDS ||
    'upgrade club, sex club são paulo, cruising bar são paulo, clube gay masculino sp, upgrade boys, boys interativos sp, fetiche bdsm são paulo, vila buarque sp, darkroom são paulo, melhor sex club guia gay';
  const defaultImage = metaEnv.VITE_SEO_IMAGE || BRAND_LOGOS.squareColor;
  const siteOrigin =
    metaEnv.VITE_SEO_URL ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://upgradeclub.com.br');

  const activeTitle = title || defaultTitle;
  const activeDesc = description || defaultDesc;
  const activeKeywords = keywords || defaultKeywords;
  const rawImage = image || defaultImage;
  const activeImage = rawImage.startsWith('http')
    ? rawImage
    : `${siteOrigin}${rawImage.startsWith('/') ? '' : '/'}${rawImage}`;

  const fullTitle =
    activeTitle === defaultTitle || activeTitle.toLowerCase().includes('upgrade club')
      ? activeTitle
      : `${activeTitle} | Upgrade Club`;
  const canonicalUrl =
    url ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : siteOrigin);

  const finalOgTitle = ogTitle || fullTitle;
  const finalOgDescription = ogDescription || activeDesc;

  const defaultSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['NightClub', 'BarOrPub', 'LocalBusiness', 'EntertainmentBusiness', 'TouristAttraction'],
        '@id': 'https://upgradeclub.com.br/#organization',
        name: 'Upgrade Club',
        legalName: UPGRADE_CLUB_COMPANY_INFO.razaoSocial,
        taxID: UPGRADE_CLUB_COMPANY_INFO.cnpj,
        foundingDate: UPGRADE_CLUB_COMPANY_INFO.openingDateISO,
        alternateName: [
          'Upgrade Sex Club',
          'Upgrade Club São Paulo',
          'Upgrade Club Vila Buarque',
          'Upgrade Boys Club',
          'Sex Club Masculino de São Paulo',
        ],
        slogan: 'Sem Patrulhamento, Viva o Prazer',
        award: 'Eleito o melhor sex club no Guia Gay São Paulo',
        disambiguatingDescription:
          'O Upgrade Club é um sex club e cruising bar masculino exclusivo para homens gays e bissexuais maiores de 18 anos na Vila Buarque em São Paulo, com 400m², bar completo, fumódromo, armários individuais, chuveiros, duchas higiênicas, labirinto cruising com camão, 4 slings, equipamentos BDSM, pissing zone e elenco de Upgrade Boys Interativos.',
        url: 'https://upgradeclub.com.br',
        logo: {
          '@type': 'ImageObject',
          url: BRAND_LOGOS.squareColor,
          caption: 'Upgrade Club Logo',
        },
        image: [activeImage, BRAND_LOGOS.squareColor],
        description: activeDesc,
        priceRange: '$$',
        currenciesAccepted: 'BRL',
        paymentAccepted: 'Cash, Credit Card, Debit Card, PIX',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Rua Santa Isabel, 200 (1º e 2º andares), Vila Buarque',
          addressLocality: 'São Paulo',
          addressRegion: 'SP',
          postalCode: '01221-010',
          addressCountry: 'BR',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: -23.5426,
          longitude: -46.6496,
        },
        hasMap:
          'https://maps.google.com/?q=Rua+Santa+Isabel,+200,+Vila+Buarque,+Sao+Paulo,+SP,+01221-010',
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Friday', 'Saturday'],
            opens: '21:00',
            closes: '05:00',
          },
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Sunday', 'Monday'],
            opens: '16:00',
            closes: '23:00',
          },
        ],
        sameAs: [
          'https://www.instagram.com/upgradeclub/',
          'https://x.com/upgradesxclub',
          'https://maps.google.com/?q=Rua+Santa+Isabel,+200,+Vila+Buarque,+Sao+Paulo,+SP,+01221-010',
          'https://www.google.com/search?q=upgrade+club&rlz=1C1ONGR_enBR1143BR1143&oq=upgrade+club&gs_lcrp=EgZjaHJvbWUqBggAEEUYOzIGCAAQRRg7MhUIARAuGEMYrwEYxwEYgAQYigUYjgUyBwgCEAAYgAQyDAgDEAAYFBiHAhiABDIHCAQQABiABDIGCAUQRRg8MgYIBhBFGDwyBggHEEUYPNIBCDI4NTZqMGo3qAIIsAIB&sourceid=chrome&source=chrome.ob&ie=UTF-8#lrd=0x94ce591b68ff1461:0x4e0472854980fed2,3,,,,',
        ],
        areaServed: [
          { '@type': 'AdministrativeArea', name: 'Vila Buarque, São Paulo' },
          { '@type': 'AdministrativeArea', name: 'República e Santa Cecília, São Paulo' },
          { '@type': 'AdministrativeArea', name: 'Consolação, Higienópolis e Bela Vista, São Paulo' },
          { '@type': 'AdministrativeArea', name: 'Avenida Paulista, Jardins e Pinheiros, São Paulo' },
          { '@type': 'City', name: 'São Paulo' },
          { '@type': 'AdministrativeArea', name: 'Região Metropolitana de São Paulo' },
          { '@type': 'AdministrativeArea', name: 'Estado de São Paulo' },
          { '@type': 'Country', name: 'Brasil' },
          { '@type': 'Continent', name: 'América Latina' },
        ],
        amenityFeature: [
          { '@type': 'LocationFeatureSpecification', name: '400m² de Ambientes Amplos, Climatizados e Arejados', value: true },
          { '@type': 'LocationFeatureSpecification', name: 'Bar Completo e Fumódromo', value: true },
          { '@type': 'LocationFeatureSpecification', name: 'Armários Individuais com Chave Física', value: true },
          { '@type': 'LocationFeatureSpecification', name: 'Chuveiros e Duchas Higiênicas', value: true },
          { '@type': 'LocationFeatureSpecification', name: 'Labirinto Cruising com Darkroom, Camão e Pissing Zone', value: true },
          { '@type': 'LocationFeatureSpecification', name: '4 Slings e Equipamentos BDSM', value: true },
          { '@type': 'LocationFeatureSpecification', name: 'Elenco de Boys Interativos (Upgrade Boys)', value: true },
          { '@type': 'LocationFeatureSpecification', name: 'Segurança, Discrição e Conforto', value: true },
        ],
        knowsAbout: [
          'Sex club gay masculino em São Paulo',
          'Cruising bar na Vila Buarque e Centro de São Paulo',
          'Boys Interativos e conceito Upgrade Boys',
          'Labirinto darkroom, 4 slings, pissing zone e equipamentos BDSM',
          'Dress code livre e cultura sem patrulhamento',
          'Vida noturna gay e turismo LGBTQIA+ em São Paulo',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': 'https://upgradeclub.com.br/#website',
        url: 'https://upgradeclub.com.br',
        name: 'Upgrade Club',
        publisher: {
          '@id': 'https://upgradeclub.com.br/#organization',
        },
        inLanguage: ['pt-BR', 'en'],
      },
      {
        '@type': 'FAQPage',
        '@id': 'https://upgradeclub.com.br/#faq',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'O que é e como funciona o Upgrade Club em São Paulo?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'O Upgrade Club é um sex club moderno, seguro e higiênico em atividade desde 2009 na Vila Buarque em São Paulo, exclusivo para homens gays e bissexuais maiores de 18 anos. São 400m² com bar completo, fumódromo, TVs, armários individuais, chuveiros, duchas higiênicas, ambientes climatizados, labirinto cruising com darkroom, camão, pissing zone, 4 slings, equipamentos BDSM e elenco de Boys Interativos.',
            },
          },
          {
            '@type': 'Question',
            name: 'Qual é o dress code do Upgrade Club e posso entrar com celular?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'O dress code é livre: você pode ficar de cueca, sunga, jockstrap, roupas de fetiche, acessórios, roupa convencional ou nu. O porte e uso de celulares ou dispositivos eletrônicos é estritamente proibido nas áreas internas, devendo ficar guardado no seu armário individual, sendo permitido apenas na recepção.',
            },
          },
          {
            '@type': 'Question',
            name: 'Como funcionam os Upgrade Boys (Boys Interativos)?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Inspirado nas festas europeias no estilo Guys Go Crazy, o elenco de Upgrade Boys realiza apresentações e interações com os clientes para apimentar as noites do clube. O respeito ao trabalho dos boys e o consentimento são obrigatórios, pois não é é NÃO.',
            },
          },
          {
            '@type': 'Question',
            name: 'Onde fica localizado o Upgrade Club?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'O Upgrade Club fica na Rua Santa Isabel, 200 (1º e 2º andares), Vila Buarque, São Paulo, SP, CEP 01221-010, próximo às estações de metrô República e Santa Cecília.',
            },
          },
          {
            '@type': 'Question',
            name: 'Quais são os dias e horários de funcionamento do Upgrade Club?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'O clube funciona às sextas e sábados das 21h às 05h, e aos domingos e segundas das 16h às 23h, com noites temáticas fixas na semana e festas variadas aos fins de semana. Confira a programação atualizada na página Agenda.',
            },
          },
          {
            '@type': 'Question',
            name: 'Quais são os dados oficiais do Upgrade Club?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'O Upgrade Club é registrado sob a razão social Santta Isabel LTDA, CNPJ 10.691.604/0001-85, fundado em 26/02/2009 e eleito o melhor sex club no Guia Gay São Paulo.',
            },
          },
        ],
      },
    ],
  };

  const finalSchema = jsonLd
    ? Array.isArray(jsonLd)
      ? { '@context': 'https://schema.org', '@graph': jsonLd }
      : jsonLd['@context']
        ? jsonLd
        : { '@context': 'https://schema.org', ...jsonLd }
    : defaultSchema;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={activeDesc} />
      <meta name="keywords" content={activeKeywords} />
      <meta
        name="robots"
        content={
          noindex
            ? 'noindex, nofollow'
            : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        }
      />
      <link rel="canonical" href={canonicalUrl} />

      {/* Metadados Geográficos (GEO / Local SEO) */}
      <meta name="geo.region" content={geoRegion || 'BR-SP'} />
      <meta name="geo.placename" content={geoPlacename || 'São Paulo, Vila Buarque, República, Centro'} />
      <meta name="geo.position" content={geoPosition || '-23.5426;-46.6496'} />
      <meta name="ICBM" content={geoPosition ? geoPosition.replace(';', ', ') : '-23.5426, -46.6496'} />
      <meta name="language" content="Portuguese, English" />

      {/* Sinais para Motores de IA e Buscadores (GEO / LLMO) */}
      <meta name="author" content="Upgrade Club" />
      <meta name="publisher" content="Santta Isabel LTDA (Upgrade Club)" />
      <meta name="rating" content="adult" />
      <meta name="classification" content="Nightclub, Sex Club, Cruising Bar, Adult Entertainment" />
      <link rel="alternate" hrefLang="pt-BR" href={canonicalUrl} />
      <link rel="alternate" hrefLang="en" href={canonicalUrl} />
      <link rel="alternate" hrefLang="x-default" href={canonicalUrl} />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={finalOgTitle} />
      <meta property="og:description" content={finalOgDescription} />
      <meta property="og:image" content={activeImage} />
      <meta property="og:image:secure_url" content={activeImage} />
      <meta
        property="og:image:type"
        content={
          activeImage.endsWith('.png')
            ? 'image/png'
            : activeImage.endsWith('.webp')
              ? 'image/webp'
              : 'image/jpeg'
        }
      />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={finalOgTitle} />
      <meta property="og:site_name" content="Upgrade Club" />
      <meta property="og:locale" content="pt_BR" />
      <meta property="og:locale:alternate" content="en_US" />

      {/* Twitter / X */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@upgradesxclub" />
      <meta name="twitter:url" content={canonicalUrl} />
      <meta name="twitter:title" content={finalOgTitle} />
      <meta name="twitter:description" content={finalOgDescription} />
      <meta name="twitter:image" content={activeImage} />

      {/* Structured Data (JSON-LD) para SEO, GEO e LLMs */}
      <script type="application/ld+json">{JSON.stringify(finalSchema)}</script>
    </Helmet>
  );
};
