export type EventKey =
    | 'Hot Men'
    | 'Stank Gear'
    | 'Full Fisters'
    | 'Blind Control'
    | 'All Leather'
    | 'Truck Beer'
    | 'The Hunters'
    | 'Piss Party'
    | 'Fisting Night'
    | 'Pig Rush'
    | 'Scat Raw'
    | 'Hard Play'
    | 'Gang Bang'
    | 'Red Night'
    | 'NOVATOS';

export interface EventData {
    id: EventKey;
    name: string;
    emoji: string;
    time: string;
    entryLimit: string;
    sitePrice: number;
    doorPrice: number;
    promo?: string;
    color: string;
    image: string;
    imageUrl?: string;
    highlight?: string;
    audience: string;
    theme: string;
    description: string;
    tags: string[];
}

export const EVENTS_DB: Record<EventKey, EventData> = {
    'Hot Men': {
        id: 'Hot Men',
        name: 'Hot Men',
        emoji: '🔥',
        time: '18h às 22h',
        entryLimit: '21h',
        sitePrice: 50,
        doorPrice: 60,
        promo: 'R$40 das 18h às 19h',
        color: '#2563EB',
        image: '/images/@rgbarclub-agenda-hotmen-alt.webp',
        highlight: 'Combos de bebidas para compartilhar com seu affair da noite.',
        audience: 'Executivos, maduros, discretos, casados no sigilo e curiosos.',
        theme: 'Uma noite pensada para executivos, engravatados, trabalhadores, homens casados e discretos que procuram uma pausa reservada depois do expediente.',
        description: 'O clima é masculino, sigiloso e direto, ideal para quem quer relaxar, socializar e aproveitar uma experiência mais intensa em um ambiente fetichista e sem julgamentos.',
        tags: ['Daddy', 'Sucker', 'Fuck', 'Rimming', 'G0ys']
    },
    'Stank Gear': {
        id: 'Stank Gear',
        name: 'Stank Gear',
        emoji: '💪',
        time: '18h às 22h',
        entryLimit: '21h',
        sitePrice: 50,
        doorPrice: 60,
        color: '#44CD14',
        image: '/images/@rgbarclub-agenda-stankgear-avatar.webp',
        highlight: 'O famoso troca troca de cuecas entre os frequentadores durante o evento.',
        audience: 'Fetichistas, admiradores de cheiro natural e público pig.',
        theme: 'Uma noite voltada para quem curte o universo gear, o contato físico e a energia bruta de uma vibe mais viril.',
        description: 'A proposta reúne homens que gostam de suor, presença, intensidade e do visual de quem vem do treino, do trabalho ou de uma rotina mais pesada. O clima é grupal, másculo e cheio de atitude.',
        tags: ['Sport Gear', 'Undies', 'Wank', 'Furry', 'Armpit', 'Feet', 'Spit', 'Smeg', 'Kink']
    },
    'Full Fisters': {
        id: 'Full Fisters',
        name: 'Full Fisters',
        emoji: '👊',
        time: '18h às 22h',
        entryLimit: '21h',
        sitePrice: 60,
        doorPrice: 70,
        promo: 'R$50 Membros Grupo Fist',
        color: '#CE2501',
        image: '/images/@rgbarclub-agenda-fullfisters-avatar.webp',
        highlight: 'Participantes do grupo de WhatsApp de fisting do RG têm condição especial: os 15 primeiros pagam R$50. Para entrar no grupo VIP, basta se cadastrar no balcão.',
        audience: 'Fisters, fist lovers e curiosos que querem iniciar no fist.',
        theme: 'Para quem se identifica com o universo do fisting e quer começar a sexta com mais intensidade.',
        description: 'A noite foi pensada tanto para curiosos quanto para frequentadores experientes, sempre em um ambiente reservado, seguro e sem julgamentos.',
        tags: ['Fist', 'Punch', 'Dildos', 'Toys']
    },
    'Blind Control': {
        id: 'Blind Control',
        name: 'Blind Control',
        emoji: '🍑',
        time: '18h às 22h',
        entryLimit: '21h',
        sitePrice: 60,
        doorPrice: 70,
        color: '#A020B8',
        image: '/images/@rgbarclub-agenda-blindcontrol-avatar.webp',
        highlight: 'Até 3 participantes são selecionados para viver uma dinâmica vendada. Os participantes da dinâmica precisam se inscrever previamente pelo WhatsApp.',
        audience: 'Submissos, dominadores, voyeurs e homens que curtem interação em grupo.',
        theme: 'Uma noite voltada para fetiches de dominação, entrega, controle, voyeurismo e interação. Participantes são vendados, com interação conduzida dentro de limites.',
        description: 'A proposta atende tanto ativos ou passivos quem gosta de se entregar quanto quem prefere assumir o comando da experiência.',
        tags: ['S&M', 'Controle', 'Sensorial']
    },
    'All Leather': {
        id: 'All Leather',
        name: 'All Leather',
        emoji: '🖤',
        time: '18h às 22h',
        entryLimit: '21h',
        sitePrice: 60,
        doorPrice: 70,
        promo: 'Vip Dress Code All Leather',
        color: '#4547B8',
        image: '/images/@rgbarclub-agenda-allleather.webp',
        highlight: 'Presença de grupos leathers, e o tradicional Bazar Leather com venda, troca e garimpo de peças.',
        audience: 'Leather lovers, tops fetichistas e iniciantes curiosos.',
        theme: 'A noite ideal para quem vive ou admira o universo leather. Couro, látex, máscaras, harness, jockstrap e acessórios.',
        description: 'Um encontro para quem curte estilo, presença e fetiche visual em um ambiente underground e masculino.',
        tags: ['Leather', 'Boots', 'Cigar', 'Pet', 'Latex']
    },
    'Truck Beer': {
        id: 'Truck Beer',
        name: 'Truck Beer',
        emoji: '🍺',
        time: '18h às 22h',
        entryLimit: '21h',
        sitePrice: 60,
        doorPrice: 70,
        color: '#D97816',
        image: '/images/@rgbarclub-agenda-truckbeer.webp',
        highlight: 'Combos especiais de bebidas e aperitivos para deixar a noite ainda melhor.',
        audience: 'Bears, maduros, admiradores da comunidade ursina, tops dominadores.',
        theme: 'Uma noite para quem curte homens corpulentos, peludos, barbudos e a energia da comunidade ursina.',
        description: 'A proposta mistura confraternização, desejo, cerveja gelada e uma vibe acolhedora para quem gosta de bearzão de verdade.',
        tags: ['Comunidade ursina', 'Chubs', 'Furry']
    },
    'The Hunters': {
        id: 'The Hunters',
        name: 'The Hunters',
        emoji: '😈',
        time: '18h às 22h',
        entryLimit: '21h',
        sitePrice: 60,
        doorPrice: 70,
        promo: 'Vip Dress Code All Leather',
        color: '#8C236E',
        image: '/images/@rgbarclub-agenda-thehunters-avatar.webp',
        highlight: 'Edição para quem curte dominação, submissão, disciplina e imobilização.',
        audience: 'Dominadores, submissos, praticantes de BDSM e admiradores de fetiches visuais.',
        theme: 'Uma noite inspirada em dinâmicas de poder, caça e provocação. Voltada para quem curte o universo BDSM.',
        description: 'A proposta mistura tesão, disciplina, dominação e entrega em uma atmosfera intensa e visualmente marcante.',
        tags: ['Bondage', 'CBT', 'Spank', 'Pervert', 'S&M']
    },
    'Piss Party': {
        id: 'Piss Party',
        name: 'Piss Party',
        emoji: '💦',
        time: '18h às 01h',
        entryLimit: '00h',
        sitePrice: 60,
        doorPrice: 70,
        color: '#E5C316',
        image: '/images/@rgbarclub-agenda-gangbang.webp',
        highlight: 'Corredor piss, copos de confraternização para troca de mijo e o drink especial KIWIR.',
        audience: 'Pigs, piss lovers, mijadores.',
        theme: 'Uma das noites mais conhecidas do clube, voltada para quem se identifica com o universo piss, seja como praticante ou voyeur.',
        description: 'O ambiente é reservado, controlado e pensado para quem quer viver esse fetiche com liberdade e sem julgamentos.',
        tags: ['Piss', 'Golden Showers', 'Watersports', 'Pig']
    },
    'Fisting Night': {
        id: 'Fisting Night',
        name: 'Fisting Night',
        emoji: '👊',
        time: '18h às 01h',
        entryLimit: '00h',
        sitePrice: 60,
        doorPrice: 70,
        promo: 'R$50 Membros Grupo Fist',
        color: '#CE2501',
        image: '/images/@rgbarclub-agenda-stankgear.webp',
        highlight: 'Participantes do grupo de WhatsApp de fisting do RG têm condição especial: os 15 primeiros pagam R$50.',
        audience: 'Fisters, fist lovers e curiosos que querem iniciar no fist.',
        theme: 'O encontro oficial da comunidade de fisting do RG. Uma noite voltada para quem já frequenta esse universo.',
        description: 'Busca uma experiência imersiva, segura, reservada e sem julgamentos, com foco em conexão entre praticantes e comunidade.',
        tags: ['Fist', 'Punch', 'Dildos', 'Toys']
    },
    'Pig Rush': {
        id: 'Pig Rush',
        name: 'Pig Rush',
        emoji: '🐽',
        time: '18h às 01h',
        entryLimit: '00h',
        sitePrice: 60,
        doorPrice: 70,
        color: '#A96A17',
        image: '/images/@rgbarclub-agenda-hotmen.webp',
        highlight: 'Edição indicada também para curiosos e iniciantes no universo pig, com área de banho disponível após o evento.',
        audience: 'Pigs, voyeurs, submissos e fetichistas de sujeira.',
        theme: 'Voltada para quem curte o universo pig, sujeira consentida, intensidade e liberdade de expressão fetichista.',
        description: 'A noite tem clima underground, energia bruta e espaço para iniciantes e veteranos viverem essa proposta em um ambiente reservado.',
        tags: ['Pig', 'Armpit', 'Spit', 'Piss', 'Cum']
    },
    'Scat Raw': {
        id: 'Scat Raw',
        name: 'Scat Raw',
        emoji: '💩',
        time: '18h às 22h',
        entryLimit: '21h',
        sitePrice: 90,
        doorPrice: 100,
        color: '#96501D',
        image: '/images/@rgbarclub-agenda-fullfisters.webp',
        highlight: 'Evento com limite de participantes. Participantes do grupo VIP de Scat do WhatsApp podem receber benefícios em edições especiais.',
        audience: 'Praticantes de scat e fetiches escatológicos e voyeurs experientes.',
        theme: 'Evento exclusivo e restrito, voltado para praticantes de fetiches extremos e para um público que já conhece a proposta da noite.',
        description: 'O ambiente é controlado, reservado e direcionado a quem busca uma experiência específica, com acesso mais limitado e regras próprias de participação.',
        tags: ['Scat', 'Spit', 'Snot', 'Piss', 'Perv']
    },
    'Hard Play': {
        id: 'Hard Play',
        name: 'Hard Play',
        emoji: '⛓️',
        time: '18h às 22h',
        entryLimit: '21h',
        sitePrice: 50,
        doorPrice: 60,
        promo: 'R$40 das 18h às 19h',
        color: '#B45BE8',
        image: '/images/@rgbarclub-agenda-pigrush.webp',
        highlight: 'Vale tudo com consentimento, respeito aos limites e muita entrega.',
        audience: 'Fetichistas diversos, curiosos, maduros e casais gays.',
        theme: 'Uma noite para quem gosta de variedade, intensidade e liberdade para explorar diferentes fetiches em um ambiente sigiloso, masculino e sem julgamentos.',
        description: 'O clima é de fim de semana estendido, com várias possibilidades de interação e uma atmosfera underground para quem sabe o que quer.',
        tags: ['Bondage', 'CBT', 'Spank', 'Pervert', 'S&M']
    },
    'Gang Bang': {
        id: 'Gang Bang',
        name: 'Gang Bang',
        emoji: '🍑',
        time: '18h às 22h',
        entryLimit: '21h',
        sitePrice: 60,
        doorPrice: 70,
        color: '#8C236E',
        image: '/images/@rgbarclub-agenda-blindcontrol.webp',
        highlight: 'Interação em grupo e energia coletiva focada no prazer sem restrições.',
        audience: 'Praticantes experientes, voyeurs e entusiastas do contato coletivo.',
        theme: 'Uma edição especial dedicada à dinâmica de múltiplos parceiros e interação grupal intensa.',
        description: 'Um evento desenhado para quem curte se entregar ou comandar em grupos, garantindo segurança e consentimento em todos os momentos.',
        tags: ['Grupo', 'Multiparceiros', 'Orgy']
    },
    'Red Night': {
        id: 'Red Night',
        name: 'Red Night',
        emoji: '🔴',
        time: '18h às 01h',
        entryLimit: '00h',
        sitePrice: 60,
        doorPrice: 70,
        color: '#ff0a54',
        image: '/images/@rgbarclub-agenda-fistingnight.webp',
        highlight: 'Iluminação especial vermelha criando um ambiente ainda mais fetichista e provocativo.',
        audience: 'Todos os públicos frequentadores da casa.',
        theme: 'Edição especial com clima imersivo, marcado pela cor vermelha e por uma trilha sonora e atmosfera que elevam a experiência sensorial.',
        description: 'Prepare-se para uma noite de contrastes visuais e interações ainda mais provocativas pelos corredores do RG.',
        tags: ['Vermelho', 'Sensorial', 'Especial']
    },
    'NOVATOS': {
        id: 'NOVATOS',
        name: 'Edição Novatos',
        emoji: '🪖',
        time: '18h às 01h',
        entryLimit: '00h',
        sitePrice: 50,
        doorPrice: 60,
        color: '#E83E70',
        image: '/images/@rgbarclub-agenda-blindcontrol.webp',
        highlight: 'Clima acolhedor e informativo para quem deseja conhecer o clube pela primeira vez sem pressões.',
        audience: 'Curiosos, novatos, e veteranos dispostos a serem guias.',
        theme: 'A porta de entrada ideal para o universo do RG Bar Club e do fetiche masculino.',
        description: 'Tire suas dúvidas, conheça as áreas e sinta a vibe da casa. Ninguém é obrigado a nada. O consentimento guia a experiência.',
        tags: ['Curiosos', 'Iniciantes', 'First Time']
    }
};

type SpecialTag = { text: string; anim: 'confetti' | 'hearts' | 'pride' | null; color?: string; bg?: string };

export const SPECIAL_TAGS: Record<string, SpecialTag> = {
    '4-3': { text: '✝️ SEXTA-FEIRA SANTA', anim: null },
    '4-5': { text: '🐰 PÁSCOA', anim: 'confetti', color: '#3b4cff' },
    '4-25': { text: '🎂 NIVER RG 27 ANOS', anim: 'confetti', color: '#d10a0a' },
    '5-1': { text: '🛠️ DIA DO TRABALHO', anim: null },
    '5-16': { text: '🧹 DIA DO GARI', anim: null },
    '5-24': { text: '🔗 DIA DO DETENTO', anim: null },
    '6-4': { text: '✝️ CORPUS CHRISTI', anim: null },
    '6-7': { text: '🏳️‍🌈 PARADA DO ORGULHO', anim: 'pride' },
    '6-12': { text: '💘 DIA DOS NAMORADOS', anim: 'hearts', color: '#ff0a54' },
    '6-21': { text: '🎂 NIVER ANDERSON', anim: 'confetti', color: '#d10a0a' },
    '10-31': { text: '🎃 HALLOWEEN', anim: null, color: '#3b4cff' },
    '11-2': { text: '💀 FINADOS', anim: null }
};

export const EDITION_TAGS: Record<string, string> = {
    // 2º TRIMESTRE REGRAS 
    '4-2': 'Malhados',
    '4-8': 'Executivos',
    '4-17': 'Bazar Leather',
    '4-23': 'Feet',
    '4-26': 'Dominadores',
    
    '5-7': 'Malhados',
    '5-13': 'Executivos',
    '5-17': 'Spank',
    '5-22': 'Bazar Leather',
    '5-28': 'Feet',
    
    '6-4': 'Malhados',
    '6-10': 'Executivos',
    '6-14': 'Gang Bang',
    '6-19': 'Bazar Leather',
    '6-25': 'Feet'
};

export function getNthWeekdayOfMonth(date: Date, weekdayIndex: number): number {
    let count = 0;
    for (let d = 1; d <= date.getDate(); d++) {
        const testDate = new Date(date.getFullYear(), date.getMonth(), d);
        if (testDate.getDay() === weekdayIndex) {
            count++;
        }
    }
    return count;
}

export function getEventForDate(dateObj: Date): EventData | null {
    const day = dateObj.getDate();
    const month = dateObj.getMonth();
    const year = dateObj.getFullYear();
    const weekday = dateObj.getDay();

    if (weekday === 1 || weekday === 2) return null;

    let key: EventKey | null = null;
    const occurrence = getNthWeekdayOfMonth(dateObj, weekday);

    if (weekday === 3) key = 'Hot Men'; // Quarta
    if (weekday === 4) key = 'Stank Gear'; // Quinta
    if (weekday === 0) key = 'Hard Play'; // Domingo

    if (weekday === 5) { // Sexta
        if (occurrence === 1) key = 'Full Fisters';
        else if (occurrence === 2) key = 'Blind Control';
        else if (occurrence === 3) key = 'All Leather';
        else if (occurrence === 4) key = 'Truck Beer';
        else key = 'Gang Bang'; 
    }

    if (weekday === 6) { // Sábado
        if (month === 4) { // Maio
            if (occurrence === 1) key = 'Red Night';
            else if (occurrence === 2) key = 'The Hunters';
            else if (occurrence === 3) key = 'Piss Party';
            else if (occurrence === 4) key = 'Fisting Night';
            else if (occurrence === 5) key = 'Scat Raw';
            else key = 'Red Night';
        } else {
            if (occurrence === 1) key = 'The Hunters';
            else if (occurrence === 2) key = 'Piss Party';
            else if (occurrence === 3) key = 'Fisting Night';
            else if (occurrence === 4) {
                // Bimestral Pig vs Scat (Simplificação: Mês par/impar no JavaScript 0-based)
                key = (month % 2 !== 0) ? 'Pig Rush' : 'Scat Raw';
            } else {
                key = 'Red Night';
            }
        }
    }
    
    // Regra Explicita (Sobrescrita do Evento de Novatos Abril 1)
    if (month === 3 && day === 1) key = 'NOVATOS'; // Abril é month 3 (0-based)

    if (key && EVENTS_DB[key]) {
        const ev = { ...EVENTS_DB[key] };
        const titleLower = key.toLowerCase();
        if (titleLower.includes('truck') || titleLower.includes('turkey') || titleLower.includes('bear')) {
            ev.image = '/images/@rgbarclub-agenda-truckbeer.webp';
            ev.imageUrl = ev.image;
        } else {
            const editionTag = getEditionTagForDate(dateObj);
            if (editionTag) {
                const tagLower = editionTag.toLowerCase();
                if (tagLower.includes('malhado')) {
                    ev.image = '/images/@rgbarclub-agenda-hardplay.webp';
                } else if (tagLower.includes('executivo')) {
                    ev.image = '/images/@rgbarclub-agenda-thehunters.webp';
                } else if ((tagLower.includes('feet') || tagLower.includes('fit')) && titleLower.includes('stank')) {
                    ev.image = '/images/@rgbarclub-agenda-pissparty.webp';
                } else if (tagLower.includes('gang') || tagLower.includes('gang bang') || tagLower.includes('gangbang')) {
                    ev.image = '/images/@rgbarclub-agenda-blindcontrol.webp';
                }
                ev.imageUrl = ev.image;
            }
        }
        return ev;
    }
    return null;
}

export function getSpecialTagForDate(dateObj: Date): SpecialTag | undefined {
    const month = dateObj.getMonth() + 1; // 1-based para bater com a key
    const day = dateObj.getDate();
    return SPECIAL_TAGS[`${month}-${day}`];
}

export function getEditionTagForDate(dateObj: Date): string | undefined {
    const month = dateObj.getMonth() + 1; // 1-based para bater com a key
    const day = dateObj.getDate();
    return EDITION_TAGS[`${month}-${day}`];
}

export function generateEventSlug(eventName: string, dateObj: Date): string {
    const nameSlug = eventName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    
    return `/eventos/${nameSlug}-${y}-${m}-${d}`;
}
