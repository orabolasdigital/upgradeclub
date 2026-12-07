// Form validation utilities with official validations

// Blocklist of common conversational words/phrases/questions that indicate chat text or queries rather than a real person's name
const NON_NAME_PATTERNS = [
  /\b(como|qual|onde|quando|porque|porquê|por que|quanto|quais|quem|cuja|cujo)\b/i,
  /\b(gostaria|saber|duvida|dúvida|ajuda|socorro|informação|informacao|pergunta|quero)\b/i,
  /\b(ola|olá|bom dia|boa tarde|boa noite|tudo bem|tudo bom|alguém|alguem)\b/i,
  /\b(tem vaga|tem ingresso|qual valor|quanto custa|valor do|preco do|preço do)\b/i,
  /\b(agendar|comprar|cancelar|resgatar|pagar|pix|cartao|cartão|boleto)\b/i,
  /\b(teste|testando|asdf|qwerty|zxcv|lkjh|poiu)\b/i,
  /\b(por favor|obrigado|obrigada|valeu|brigado|brigada)\b/i,
  /\b(whatsapp|telefone|email|e-mail|senha|link|site|horario|horário|endereço|endereco)\b/i,
];

export function hasRepeatedSequences(str: string): boolean {
  // Verifies if there is a sequence of 3 or more identical characters
  if (/(.)\1{2,}/.test(str)) return true;
  const words = str.toLowerCase().split(/\s+/);
  if (words.length > 1) {
      if (words[0] === words[1]) return true;
  }
  return false;
}

export function isValidName(name: string): boolean {
   if (!name) return false;
   const trimmed = name.trim();
   
   // Deve conter apenas letras (com acentos) e espaços (sem números e sem caracteres especiais)
   if (!/^[a-zA-Z\u00C0-\u00FF\s]+$/.test(trimmed)) return false;

   const cleanLetters = trimmed.replace(/\s/g, '');
   // Mínimo de 3 caracteres (apenas letras)
   if (cleanLetters.length < 3 || cleanLetters.length > 60) return false;

   // Checagem de caracteres repetidos (ex: aaa, bbb)
   if (hasRepeatedSequences(trimmed)) return false;

   // Rejeitar perguntas ou termos conversacionais
   const lower = trimmed.toLowerCase();
   for (const pattern of NON_NAME_PATTERNS) {
     if (pattern.test(lower)) return false;
   }

   // Rejeitar nomes bloqueados
   if (isBlockedName(trimmed)) return false;

   // Pelo menos uma vogal
   if (!/[aeiouáéíóúâêîôûãõàèìòùäëïöü]/i.test(cleanLetters)) return false;

   return true;
}

export function formatName(name: string): string {
  if (!name) return '';
  // Filtra tudo que NÃO for letra ou espaço (remove números e caracteres especiais)
  const cleaned = name.replace(/[^a-zA-Z\u00C0-\u00FF\s]/g, '').replace(/\s{2,}/g, ' ');
  const hasTrailingSpace = /\s$/.test(cleaned);
  const words = cleaned.trim().split(' ').filter(Boolean);
  
  // Máscara: Primeira letra maiúscula de cada palavra, restante minúsculo (ex: Cristiano Garcia, Ale Caldas)
  const formattedWords = words.map(word => {
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });
  
  const joined = formattedWords.join(' ');
  const result = hasTrailingSpace && joined.length > 0 ? joined + ' ' : joined;
  return result.slice(0, 60);
}

export function validateName(name: string, fieldName: string = 'Nome'): { isValid: boolean; message: string; error?: string; formatted: string } {
  const formatted = formatName(name);
  const fail = (msg: string) => ({ isValid: false, message: msg, error: msg, formatted });

  if (!name || !name.trim()) {
    return fail(`${fieldName} é obrigatório`);
  }

  const trimmed = name.trim();

  // Não pode conter números nem caracteres especiais
  if (!/^[a-zA-Z\u00C0-\u00FF\s]+$/.test(trimmed)) {
    return fail(`${fieldName} deve conter apenas letras (sem números ou caracteres especiais)`);
  }

  const cleanLetters = trimmed.replace(/\s/g, '');
  // Mínimo de 3 caracteres
  if (cleanLetters.length < 3) {
    return fail(`${fieldName} deve ter no mínimo 3 caracteres`);
  }

  if (cleanLetters.length > 60 || trimmed.length > 60) {
    return fail(`${fieldName} deve ter no máximo 60 caracteres`);
  }

  if (hasRepeatedSequences(trimmed)) {
    return fail(`Insira um ${fieldName.toLowerCase()} válido (sem repetições)`);
  }

  const lower = trimmed.toLowerCase();
  for (const pattern of NON_NAME_PATTERNS) {
    if (pattern.test(lower)) {
      return fail(`Digite apenas o ${fieldName.toLowerCase()} (não digite frases ou perguntas)`);
    }
  }

  if (isBlockedName(trimmed)) {
    return fail('Cadastro não permitido no sistema.');
  }

  if (!/[aeiouáéíóúâêîôûãõàèìòùäëïöü]/i.test(cleanLetters)) {
    return fail(`Insira um ${fieldName.toLowerCase()} válido`);
  }

  return { isValid: true, message: '', error: undefined, formatted };
}

export function validateSobrenome(sobrenome: string, firstName?: string): { isValid: boolean; message: string; error?: string; formatted: string } {
  const full = `${firstName || ''} ${sobrenome}`.trim();
  if (isBlockedName(full) || isBlockedName(sobrenome)) {
    return { isValid: false, message: 'Cadastro não permitido no sistema.', error: 'Cadastro não permitido no sistema.', formatted: formatName(sobrenome) };
  }
  return validateName(sobrenome, 'Sobrenome');
}

export const VALID_BRAZILIAN_DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, // SP
  21, 22, 24,                         // RJ
  27, 28,                             // ES
  31, 32, 33, 34, 35, 37, 38,         // MG
  41, 42, 43, 44, 45, 46,             // PR
  47, 48, 49,                         // SC
  51, 53, 54, 55,                     // RS
  61,                                 // DF
  62, 64,                             // GO
  63,                                 // TO
  65, 66,                             // MT
  67,                                 // MS
  68,                                 // AC
  69,                                 // RO
  71, 73, 74, 75, 77,                 // BA
  79,                                 // SE
  81, 87,                             // PE
  82,                                 // AL
  83,                                 // PB
  84,                                 // RN
  85, 88,                             // CE
  86, 89,                             // PI
  91, 93, 94,                         // PA
  92, 97,                             // AM
  95,                                 // RR
  96,                                 // AP
  98, 99                              // MA
]);

export const BLOCKED_EMAILS = [
  'andergomessp@gmail.com',
  'andergomes.sp@gmail.com',
  'andergomes.sp@gmail',
  'andersogmesx@gmail.com',
  'andergomesx@gmail.com',
  'rgbarclub@gmail.com',
  'rgbarclub33@gmail.com',
  'rgbarclubleathers@gmail.com',
  'contato@upgradeclub.com.br',
  // Contatos e e-mails bloqueados para cadastro e acesso:
  'aaa@yahoo.com',
  'adrianinhogurulhos@gmail.com',
  'aisian_brito@hotmail.com',
  'alexandrepusch14@gmail.com',
  'andersonfranceschini64@gmail.com',
  'andreo@gmail.com',
  'arthurgsanches98@gmail.con',
  'cadusp@usp.br',
  'carvalho1.tiago@gmail.com',
  'causa@usp.br',
  'coelhogustav@gmail.com',
  'comissariomarcosherwig@gmail.com',
  'danibotelho101223@gmail.com',
  'danielapolloh869@icloud.com',
  'delcigomes88@gmail.com',
  'diasevangivaldo373@gmail.com',
  'eduardo@usp.br',
  'englishmaster@ig.com.br',
  'errantedirtyroulette@gmail.com',
  'fabioisrael@hotamail.com',
  'fatoctbap@gotmail.com',
  'fe-henmrique@hotmail.com',
  'fernandofdimiao@gmail.com',
  'fishgiro@hotmail.co',
  'gabrielcabralpt@gmail.com',
  'gigho@glail.com',
  'glsbus@yahoo.com',
  'guestevam@seventhinkers.com',
  'guiilhermeyago@yahoo.com',
  'heeygus@icloud.com',
  'incognito.discr@outlook.com',
  'infinitykitchenmex@gmail.com',
  'isaqueoliver10@hmail.com',
  'jleme888@gmail.com',
  'joaogaspa.brr@gmail.com',
  'joaogaspar.br@gmail.co',
  'jon.holguon17@gmail.com',
  'jonesmiguelsouza@gmail.com',
  'josenirsous@uol.com.br',
  'juliomaia8@proton.com',
  'juliomassoterapeutacesar@gmail.com',
  'jun.ju@hotmail.com',
  'junior@gmail.com',
  'kleberparta@hotmail.com',
  'leandromuradj.free@gmail.com',
  'leomrlima@gmail.com',
  'leonardoleo6641@gmail.com',
  'levi.tavares.jr@gmail.com',
  'levitavares@globo.com',
  'limaferreirajoelson@gmail.com',
  'litosp2020@otmail.com',
  'loastoloasto&@gmail.com',
  'loirodotadosubisso@gmail.com',
  'lucasbrazz000@outlook.com',
  'lucasfrwncisco80@hotmail.com',
  'lucca_guy@gmail.com',
  'marciopereiraoliveira93@gmail.com',
  'markuslevu@gmail.com',
  'martinswalisson39@gmail.com',
  'matheustoledodecampos@gmail.com',
  'mhgobbi@hot.com',
  'mr.gratida@gmail.com',
  'naotem@gmail.com',
  'naouestrada@gmail.com',
  'nd@gmail.com',
  'nyllsouza@gmail.com',
  'o_quim99@yahoo.com',
  'orabolds@gmail.com',
  'osmarferreiraosmar82@gmail.com',
  'oswaldo2020h@gmail.com',
  'pablohenrickleite@gmail.com',
  'paulinhacd@proton.me',
  'paulo.everton@live.com',
  'pauloramos1996@hotmai.com',
  'pedro_tancini@gmail.com',
  'pedroasi7@gmail.com',
  'penetra@gmail.com',
  'praianosol2012@outlook.com',
  'reinaldoarteixeira@gmail.co',
  'renata.2013.freitas@gmail.com',
  'rodrigovedeschi@gmail.com',
  'rogger.fernandes10@gmail.co',
  'samuel.pereir.2012@gmail.com',
  'silvaarcanjo_6@hotmai.com',
  'silverthechoixe@gmail.com',
  'snsj@gmail.com',
  'spicom83@gmail.com.br',
  'ssabatine@hotmai.com',
  'summerdado10@hotmail.com',
  'teusil2013@gmail.com',
  'tgoncalves2__@gmail.com',
  'thiago.tavares.silva98@gmail.com',
  'vitor.neri93@icloud.com.br',
  'yousaf@gamil.com',
  'jornalistarogeraugusto@hotmail.com',
  'jornalisstarogeraugusto@hotmail.com',
  'victorlamotta@hotmail.com',
  'simplyeidi@yahoo.com',
  'simplyeidi@gmail.com',
  'marcos@multimaxmkt.com.br',
  'isaacporpinobraz@yahoo.com',
  'adrianonegreiros@icloud.com',
  'guztavosilva@icloud.com',
  'smauelsme@hormail.com',
  'leandrocarmostro@gmail.com',
  'kayguy97@gmail.com',
  'carlos.pirespanzarini@gmail.com',
  'gabriel.albiere91@gmail.com',
  'costamarron076@gmail.com',
  'fabriciocardoso2025@putlook.com',
  'hnrqalmada@gmail.com',
  'tomrufino2018@gmail.com',
  'arquomedesborges58@gmail.com',
  'eduardo@gmail.com',
  'jhon@uol.com.br',
  'arnaldogula13@gmail.com',
  'wadsonsmachado@gmail.com',
  'ocris@gmail.com',
  'edsongeraldo2025@gmail.com',
  'jhsnajed@gmail.com',
  'rosariooliveirarosario0333@gmail.com',
  'izaquelosblanco@usp.br',
  'redias1005@gmail.com',
  'valter_paws@yahoo.com',
  'eloriachar.possani@gmail.com',
  'leonardoramos221002@gmail.com',
  'marciogouvs@yahoo.com',
  'mendespk78@gmail.com',
  'mariacicera0811989@gmail.com',
  'euguioliver@gmail.com',
  'alexabdre.com@hotmail.com',
  'ascavalcante1987@gmail.com',
  'accounts@blockchainshipping.com',
  'souzamc14@gmail.com',
  'marioasmaranhao@icloud.com',
  // Lista de e-mails com erro/bounce adicionados em 14/11:
  'martiorimauro@gmail.com',
  'jpmartignoni@icloud.com',
  'boardwalk155@icloud.com',
  'spotyjock1123@gmail.com',
  'nelson.maldi2704@gmail.com',
  'lucaseduardoalves31@icloud.com',
  'adidoes.handstand@gmail.com',
  'rborghepi@gmail.com',
  'contatoalexysafosto@gmail.com',
  'fabiofernandesdemoraes6@gmail.com',
  'kijsssskk@gmail.com',
  'thiagoagalvao@icloud.com',
  'vandomar36@yahoo.com',
  'mrx.sp91@gmail.com',
  'vanderson_alvarenga@yahoo.com',
  'rycharlisondantas6@gmail.com',
  'leo_r.c@gmail.com',
  'isf.preto18@gmail.com',
  'miguelvilelafranca@icloud.com',
  'pradeco@icloud.com',
  'eduwelsker@icloud.com',
  // Lista de e-mails com erro/bounce adicionados em 15/11:
  'wandersonsilvacorrea23@gmail.com',
  'francisco.cardoso.antonelli@gmail.com',
  'prof.daniel.ctba@gmail.com',
  'aloisiosoares7@gmail.com',
  'klayserton@gmail.com',
  'yamauti2007@gmail.com',
  'wendellmpi@gmail.com',
  'ruijdb@gmail.com',
  'raphaelsneves@gmail.com',
  // Lista de e-mails com erro/bounce adicionados em 17/11:
  'wiltonnunes632@gmail.com',
  'iagorsergio@gmail.com',
  'wesleydelrioalbernaz@gmail.com',
  'hugocmedeiros6@gmail.com',
  'paixaopedrocarloslimadapaixao@gmail.com',
  // Lista de e-mails com erro/bounce adicionados em 23/11:
  'ssmdlca@gmail.com',
  'klebercol@gmail.com',
  'roberthol@gmail.com'
];

export function isBlockedEmail(email: string): boolean {
  if (!email) return false;
  const clean = email.toLowerCase().trim();
  if (BLOCKED_EMAILS.includes(clean)) return true;
  if (clean.startsWith('andergomessp@') || clean.startsWith('andergomes.sp@') || clean.startsWith('andersogmesx@') || clean.startsWith('andergomesx@')) return true;
  if (clean.startsWith('rgbarclub') && clean.includes('@')) return true;
  if (clean.includes('jornalistarogeraugusto') || clean.includes('jornalisstarogeraugusto') || clean.includes('victorlamotta') || clean.includes('simplyeidi') || clean.includes('multimaxmkt') || clean.includes('marioasmaranhao')) return true;
  return false;
}

export const BLOCKED_PHONES = [
  '11983353793',
  '5511983353793',
  '983353793',
  '13992000505',
  '5513992000505',
  '992000505',
  '19996806912',
  '5519996806912',
  '996806912',
  '11933145051',
  '5511933145051',
  '933145051',
  '11988675200',
  '5511988675200',
  '988675200',
  '11990001690',
  '5511990001690',
  '990001690'
];

export function isBlockedPhone(phone: string): boolean {
  if (!phone) return false;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return false;
  if (BLOCKED_PHONES.some(p => digits === p || digits.endsWith(p) || p.endsWith(digits))) return true;
  return false;
}

export const BLOCKED_CPFS = [
  '10213960877',
  '29597096838',
  '37626480856'
];

export function isBlockedCPF(cpf: string): boolean {
  if (!cpf) return false;
  const digits = cpf.replace(/\D/g, '');
  if (BLOCKED_CPFS.includes(digits) || digits.includes('29597096838') || digits.includes('37626480856')) return true;
  return false;
}

export const BLOCKED_NAMES = [
  'anderson alberto gomes',
  'anderson gomes',
  'marcelo dogao',
  'marcelo dogão',
  'rogerio augusto filgueiras',
  'rogerio filgueiras',
  'victor la motta',
  'victor lamotta',
  'eidi',
  'eidi san',
  'mario maranhao',
  'mario maranhão'
];

export function isBlockedName(name: string): boolean {
  if (!name) return false;
  const clean = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  if (clean.length < 3) return false;
  if (BLOCKED_NAMES.some(bn => clean === bn)) return true;
  if (clean.includes('anderson') && clean.includes('alberto') && clean.includes('gomes')) return true;
  if (clean.includes('anderson') && clean.includes('gomes') && (clean.length < 25)) return true;
  if (clean.includes('marcelo') && (clean.includes('dogao') || clean.includes('dogão'))) return true;
  if (clean.includes('rogerio') && clean.includes('filgueiras')) return true;
  if (clean.includes('victor') && clean.includes('motta')) return true;
  if (clean.includes('mario') && clean.includes('maranhao')) return true;
  if (clean === 'eidi' || clean.includes('eidi san') || (clean.startsWith('eidi ') && clean.length < 15)) return true;
  return false;
}

// Provedores e domínios permitidos em todos os cadastros e formulários do sistema:
// 1. Gmail / Google: @gmail.com
// 2. Microsoft Outlook: @outlook.com, @outlook.com.br
// 3. Hotmail / Microsoft: @hotmail.com, @hotmail.com.br
// 4. Yahoo Mail: @yahoo.com.br, @yahoo.com
// 5. iCloud Mail / Apple: @icloud.com, @me.com, @mac.com
// 6. UOL Mail: @uol.com.br
// 7. BOL Mail: @bol.com.br
// 8. Terra Mail: @terra.com.br
// 9. Globo / antigos e-mails Globo: @globo.com, @globomail.com
// 10. iG Mail: @ig.com.br
// 11. Live / Microsoft: @live.com, @live.com.br
// 12. MSN / Microsoft: @msn.com
// 13. AOL Mail: @aol.com
export const ALLOWED_EMAIL_DOMAINS = [
  'gmail.com',
  'outlook.com',
  'outlook.com.br',
  'hotmail.com',
  'hotmail.com.br',
  'yahoo.com.br',
  'yahoo.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'uol.com.br',
  'bol.com.br',
  'terra.com.br',
  'globo.com',
  'globomail.com',
  'ig.com.br',
  'live.com',
  'live.com.br',
  'msn.com',
  'aol.com'
] as const;

export const ALLOWED_EMAIL_DOMAINS_SET = new Set<string>(ALLOWED_EMAIL_DOMAINS);

export function isAllowedEmailDomain(emailOrDomain: string): boolean {
  if (!emailOrDomain) return false;
  let domain = emailOrDomain.trim().toLowerCase();
  if (domain.includes('@')) {
    const parts = domain.split('@');
    domain = parts[parts.length - 1];
  }
  return ALLOWED_EMAIL_DOMAINS_SET.has(domain);
}

export function isValidEmail(email: string): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  
  if (isBlockedEmail(clean)) return false;

  // Basic structure
  if (clean.includes(' ') || clean.includes(',') || clean.includes(';') || clean.includes('/') || clean.includes('\\')) return false;
  if (clean.includes('..') || clean.includes('@.') || clean.includes('.@')) return false;

  const parts = clean.split('@');
  if (parts.length !== 2) return false;

  const [user, domain] = parts;
  if (!user || user.length < 2 || !domain || domain.length < 3) return false;
  if (user.startsWith('.') || user.endsWith('.')) return false;

  // User regex
  if (!/^[a-z0-9._%+-]+$/.test(user)) return false;

  // Domain structure: must have at least one dot
  if (!domain.includes('.')) return false;
  if (domain.startsWith('.') || domain.endsWith('.')) return false;

  const domainParts = domain.split('.');
  if (domainParts.some(p => p.length < 2)) return false;

  const tld = domainParts[domainParts.length - 1];
  if (!/^[a-z]{2,}$/.test(tld)) return false;

  // Detect common domain typos
  const invalidTlds = ['con', 'cm', 'cpm', 'comm', 'coom', 'gmai', 'hotmial', 'yaho'];
  if (invalidTlds.includes(tld)) return false;

  const commonTypos = ['gmai.com', 'gmaill.com', 'gamil.com', 'gmial.com', 'gmeil.com', 'gmail.com.br', 'hotmial.com', 'hotmaill.com', 'hotmai.com', 'outlok.com', 'yaho.com', 'yahooo.com'];
  if (commonTypos.includes(domain)) return false;

  // Block disposable email domains
  const disposable = ['mailinator.com', 'yopmail.com', 'tempmail.com', '10minutemail.com', 'guerrillamail.com', 'sharklasers.com', 'dispostable.com', 'trashmail.com', 'throwawaymail.com', 'maildrop.cc', 'temp-mail.org', 'fakeinbox.com'];
  if (disposable.includes(domain)) return false;

  // Detect repeating dummy sequences
  if (/^([a-z0-9])\1{4,}@/.test(clean)) return false;

  // Verificar se o provedor do e-mail pertence aos servidores autorizados
  if (!ALLOWED_EMAIL_DOMAINS_SET.has(domain)) {
    return false;
  }

  return true;
}

export function isValidWhatsApp(phone: string): boolean {
  return validatePhone(phone).isValid;
}

export function formatWhatsApp(phone: string): string {
  return formatPhone(phone);
}

export function validateCPF(cpf: string): boolean {
  if (!cpf) return false;
  const clean = cpf.replace(/\D/g, '');
  if (clean.length !== 11) return false;
  
  if (isBlockedCPF(clean)) return false;

  // Rejeita todos os 11 dígitos iguais (00000000000, 11111111111, etc.)
  if (/^(\d)\1{10}$/.test(clean)) return false;

  // Rejeita sequências conhecidas de testes ou números falsos comuns
  const fakeSequences = [
    '00000000000', '11111111111', '22222222222', '33333333333', 
    '44444444444', '55555555555', '66666666666', '77777777777', 
    '88888888888', '99999999999', '12345678909', '01234567890',
    '98765432100', '12345678900', '00000000191', '12345678910',
    '11122233344', '01010101010', '12121212121'
  ];
  if (fakeSequences.includes(clean)) return false;
  
  // Validação oficial do 1º dígito verificador (Módulo 11)
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(clean.charAt(i), 10) * (10 - i);
  }
  let rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(9), 10)) return false;
  
  // Validação oficial do 2º dígito verificador (Módulo 11)
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(clean.charAt(i), 10) * (11 - i);
  }
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(10), 10)) return false;
  
  return true;
}

export function formatCPF(cpf: string): string {
  const digits = cpf.replace(/\D/g, '');
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0,3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0,3)}.${digits.slice(3,6)}.${digits.slice(6)}`;
  return `${digits.slice(0,3)}.${digits.slice(3,6)}.${digits.slice(6,9)}-${digits.slice(9,11)}`;
}

export function formatEmail(email: string): string {
  if (!email) return '';
  return email.trim().toLowerCase().replace(/[^a-z0-9._%+-@]/g, '');
}

export function validateEmail(email: string): { isValid: boolean; message: string; formatted: string } {
  if (!email || !email.trim()) {
    return { isValid: false, message: 'E-mail é obrigatório', formatted: '' };
  }
  const formatted = formatEmail(email);

  if (isBlockedEmail(formatted)) {
    return { isValid: false, message: 'Este e-mail não é permitido para cadastro de clientes', formatted };
  }

  if (formatted.includes(' ') || formatted.includes(',') || formatted.includes(';') || formatted.includes('/') || formatted.includes('\\')) {
    return { isValid: false, message: 'E-mail contém caracteres inválidos (espaços ou símbolos)', formatted };
  }

  if (formatted.includes('..') || formatted.includes('@.') || formatted.includes('.@')) {
    return { isValid: false, message: 'E-mail com sequência de pontos inválida', formatted };
  }

  const parts = formatted.split('@');
  if (parts.length === 1) {
    return { isValid: false, message: 'E-mail inválido: falta o "@" no endereço', formatted };
  }
  if (parts.length > 2) {
    return { isValid: false, message: 'E-mail inválido: contém múltiplos símbolos "@"', formatted };
  }

  const [user, domain] = parts;
  if (!user || user.length < 2) {
    return { isValid: false, message: 'Nome de usuário do e-mail muito curto antes do @', formatted };
  }
  if (!domain || !domain.includes('.')) {
    return { isValid: false, message: 'Domínio do e-mail incompleto (ex: .com ou .com.br)', formatted };
  }

  const domainParts = domain.split('.');
  const tld = domainParts[domainParts.length - 1];
  if (['con', 'cm', 'cpm', 'comm', 'coom'].includes(tld)) {
    return { isValid: false, message: `Final de e-mail inválido ".${tld}". Você quis dizer ".com"?`, formatted };
  }

  // Verificação de provedor/servidor de e-mail autorizado
  if (!isAllowedEmailDomain(domain)) {
    return { 
      isValid: false, 
      message: 'Provedor de e-mail não válido. Por favor, utilize um e-mail Gmail ou similar (Outlook, Hotmail, Yahoo, iCloud).', 
      formatted 
    };
  }

  if (isBlockedEmail(formatted)) {
    return { isValid: false, message: 'Este e-mail é inválido. Por favor, utilize um e-mail válido.', formatted };
  }

  if (!isValidEmail(formatted)) {
    return { isValid: false, message: 'Este e-mail é inválido. Verifique os dados digitados.', formatted };
  }

  return { isValid: true, message: '', formatted };
}

export function formatCPFPlain(cpf: string): string {
  return cpf.replace(/\D/g, '');
}

export function validateCPFDetailed(cpf: string): { isValid: boolean; message: string; formatted: string } {
  if (!cpf) {
    return { isValid: false, message: 'CPF é obrigatório', formatted: '' };
  }
  const clean = cpf.replace(/\D/g, '');
  const formatted = formatCPF(clean);
  
  if (clean.length === 0) {
    return { isValid: false, message: 'CPF é obrigatório', formatted: '' };
  }

  if (isBlockedCPF(clean)) {
    return { isValid: false, message: 'Este CPF não é permitido para cadastro de clientes', formatted };
  }

  if (clean.length !== 11) {
    return { isValid: false, message: 'CPF deve conter exatamente 11 dígitos', formatted };
  }
  if (/^(\d)\1{10}$/.test(clean)) {
    return { isValid: false, message: 'CPF inválido (todos os dígitos repetidos)', formatted };
  }
  
  if (!validateCPF(clean)) {
    return { isValid: false, message: 'CPF inválido ou falso. Verifique os dígitos digitados.', formatted };
  }

  return { isValid: true, message: '', formatted };
}

export function formatBrazilianPhoneDigits(digits: string): string {
  const clean = digits.substring(0, 11);
  if (clean.length === 0) return '';
  if (clean.length === 1) return `(${clean}`;
  if (clean.length === 2) return `(${clean}) `;
  if (clean.length <= 6) return `(${clean.substring(0, 2)}) ${clean.substring(2)}`;
  if (clean.length <= 10) {
    return `(${clean.substring(0, 2)}) ${clean.substring(2, 6)}-${clean.substring(6)}`;
  }
  // 11 dígitos: (11) 98029-5452
  return `(${clean.substring(0, 2)}) ${clean.substring(2, 7)}-${clean.substring(7, 11)}`;
}

export function formatInternationalPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '').substring(0, 15);
  if (!digits) return '+';
  if (digits.length <= 3) return `+${digits}`;
  if (digits.length <= 6) return `+${digits.substring(0, 2)} ${digits.substring(2)}`;
  if (digits.length <= 10) return `+${digits.substring(0, 2)} ${digits.substring(2, 6)} ${digits.substring(6)}`;
  return `+${digits.substring(0, 2)} ${digits.substring(2, 6)} ${digits.substring(6, 10)} ${digits.substring(10)}`;
}

export function formatPhone(phone: string): string {
  if (!phone) return '';
  const trimmed = String(phone).trim();

  // Caso internacional com +
  if (trimmed.startsWith('+')) {
    const rawDigits = trimmed.replace(/\D/g, '');
    // Se for +55 seguido de 10 ou 11 dígitos brasileiros, converter para o padrão BR (XX) 9XXXX-XXXX
    if (rawDigits.startsWith('55') && (rawDigits.length === 12 || rawDigits.length === 13)) {
      return formatBrazilianPhoneDigits(rawDigits.substring(2));
    }
    return formatInternationalPhone(trimmed);
  }

  let digits = trimmed.replace(/\D/g, '');

  // Se o usuário colou com DDI 55 nacional (ex: 5511980295452)
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    digits = digits.substring(2);
  }

  // Se tiver mais de 11 dígitos sem + e sem 55, trata como internacional
  if (digits.length > 11) {
    return formatInternationalPhone(digits);
  }

  return formatBrazilianPhoneDigits(digits);
}

export function cleanPhone(phone: string): string {
  if (!phone) return '';
  const trimmed = String(phone).trim();
  if (trimmed.startsWith('+')) {
    const digits = trimmed.replace(/\D/g, '');
    if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
      return digits.substring(2);
    }
    return `+${digits}`;
  }
  let digits = trimmed.replace(/\D/g, '');
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    digits = digits.substring(2);
  }
  return digits;
}

export function toWhatsAppApiNumber(phone: string): string {
  if (!phone) return '';
  const cleaned = cleanPhone(phone);
  if (cleaned.startsWith('+')) {
    return cleaned.replace(/\D/g, '');
  }
  if (cleaned.length === 10 || cleaned.length === 11) {
    return `55${cleaned}`;
  }
  return cleaned;
}

export function validatePhone(phone: string): { isValid: boolean; message: string; error?: string; formatted: string } {
  if (!phone || !String(phone).trim()) {
    return { isValid: false, message: 'WhatsApp é obrigatório', error: 'WhatsApp é obrigatório', formatted: '' };
  }

  const trimmed = String(phone).trim();
  const formatted = formatPhone(trimmed);
  const fail = (msg: string) => ({ isValid: false, message: msg, error: msg, formatted });

  const isInternational = trimmed.startsWith('+') && !trimmed.replace(/\D/g, '').startsWith('55');

  // Validação para número internacional (gringo)
  if (isInternational) {
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length < 8) {
      return fail('Número internacional incompleto (mínimo 8 dígitos)');
    }
    if (digits.length > 15) {
      return fail('Número internacional inválido (máximo 15 dígitos conforme padrão E.164)');
    }
    // DDI não pode começar com 0
    if (digits.startsWith('0')) {
      return fail('Número internacional inválido (código de país não pode iniciar com 0)');
    }
    if (isBlockedPhone(digits)) {
      return fail('Este número não é permitido no sistema');
    }
    // Todos os dígitos iguais (ex: +1 1111111111)
    if (/^(\d)\1+$/.test(digits)) {
      return fail('Número internacional inválido (todos os dígitos repetidos)');
    }
    // Sequência de 6 ou mais dígitos iguais seguidos (ex: 555555)
    if (/(.)\1{5,}/.test(digits)) {
      return fail('Número internacional inválido (sequência de 6 ou mais dígitos repetidos)');
    }
    // Padrão repetitivo de blocos (ex: 12121212, 123123123)
    if (/^(\d{2})\1{3,}$/.test(digits) || /^(\d{3})\1{2,}$/.test(digits) || /^(\d{4})\1+$/.test(digits)) {
      return fail('Número internacional inválido (padrão de repetição detectado)');
    }
    // Pouca variedade de dígitos (mínimo 4 dígitos distintos para 9+ dígitos, ou 3 para menores)
    const minVariety = digits.length >= 9 ? 4 : 3;
    if (new Set(digits).size < minVariety) {
      return fail('Número internacional inválido (pouca variedade de dígitos)');
    }
    // Sequências óbvias contínuas
    const fakeSeqInt = [
      '012345', '123456', '234567', '345678', '456789', '567890',
      '987654', '876543', '765432', '654321', '543210',
      '12341234', '121212', '989898'
    ];
    if (fakeSeqInt.some(seq => digits.includes(seq))) {
      return fail('Número internacional de teste ou sequência falsa não permitido');
    }

    return { isValid: true, message: '', error: undefined, formatted };
  }

  // Validação de número Nacional (Brasil)
  let rawDigits = trimmed.replace(/\D/g, '');
  if (rawDigits.startsWith('55') && (rawDigits.length === 12 || rawDigits.length === 13)) {
    rawDigits = rawDigits.substring(2);
  }

  if (isBlockedPhone(rawDigits) || isBlockedPhone(`55${rawDigits}`)) {
    return fail('Este WhatsApp não é permitido para cadastro de clientes');
  }

  if (rawDigits.length < 11) {
    return fail('WhatsApp incompleto: celular com DDD deve ter 11 dígitos no formato (11) 98029-5452');
  }
  if (rawDigits.length > 11) {
    return fail('WhatsApp brasileiro deve conter exatamente 11 dígitos com DDD (ex: (11) 98029-5452)');
  }

  // 1. DDD válido oficial da Anatel
  const ddd = parseInt(rawDigits.substring(0, 2), 10);
  if (!VALID_BRAZILIAN_DDDS.has(ddd)) {
    return fail(`DDD (${rawDigits.substring(0, 2)}) inválido. Informe um DDD brasileiro válido (ex: 11, 21, 31, etc.)`);
  }

  // 2. Nono dígito obrigatório
  if (rawDigits[2] !== '9') {
    return fail('Celular com DDD deve iniciar com o dígito 9 (ex: (11) 98029-5452)');
  }

  // 3. Segundo dígito do celular não pode ser 0 ou 1 (não existem faixas móveis ativas 90 ou 91 no Brasil)
  if (rawDigits[3] === '0' || rawDigits[3] === '1') {
    return fail('Número de celular inválido após o dígito 9 (não existem celulares iniciados em 90 ou 91)');
  }

  // 4. Inteligência Anti-Fake: Todos os dígitos iguais (ex: 11111111111, 99999999999, 00000000000)
  if (/^(\d)\1{10}$/.test(rawDigits)) {
    return fail('Número de WhatsApp inválido (todos os dígitos repetidos)');
  }

  // 5. Sequência de 6 ou mais dígitos iguais repetidos seguidos (ex: 119888888, 119000000)
  if (/(.)\1{5,}/.test(rawDigits)) {
    return fail('Número de WhatsApp inválido (sequência de 6 ou mais dígitos repetidos)');
  }

  // 6. Repetição excessiva no corpo do telefone (os últimos 8 dígitos não podem ter 7 ou mais repetições do mesmo dígito)
  const phoneBody = rawDigits.substring(3); // 8 dígitos após DDD + 9
  const digitCounts: Record<string, number> = {};
  for (const char of phoneBody) {
    digitCounts[char] = (digitCounts[char] || 0) + 1;
    if (digitCounts[char] >= 7) {
      return fail('Número de WhatsApp inválido (dígitos repetidos excessivamente)');
    }
  }

  // 7. Padrões alternados em blocos (ex: 82828282)
  if (/^(\d{2})\1{3}$/.test(phoneBody)) {
    return fail('Número de WhatsApp inválido (padrão de repetição detectado)');
  }

  // 8. Variedade mínima de dígitos: no mínimo 4 dígitos distintos
  if (new Set(rawDigits).size < 4) {
    return fail('Número de WhatsApp inválido ou suspeito (pouca variedade de dígitos)');
  }

  // 9. Sequências contínuas óbvias (crescentes ou decrescentes de 5 ou mais dígitos)
  const continuousSequences = [
    '01234', '12345', '23456', '34567', '45678', '56789',
    '98765', '87654', '76543', '65432', '54321', '43210'
  ];
  if (continuousSequences.some(seq => rawDigits.includes(seq))) {
    return fail('Número de WhatsApp inválido (sequência numérica contínua detectada)');
  }

  // 10. Sequências e padrões falsos conhecidos
  const fakeSequences = [
    '123456', '234567', '345678', '456789', '012345',
    '987654', '876543', '765432', '654321', '543210',
    '121212', '989898', '101010', '010101', '12341234', '98769876',
    '12345678', '87654321'
  ];
  if (fakeSequences.some(seq => rawDigits.includes(seq))) {
    return fail('Número de WhatsApp de teste ou sequência falsa não permitido');
  }

  // 11. Telefones falsos e de teste conhecidos
  const fakePhones = [
    '11999999999', '11988888888', '11977777777', '11966666666', '11955555555',
    '11944444444', '11933333333', '11922222222', '11911111111', '11900000000',
    '11912345678', '11987654321', '11901234567', '12345678901', '1234567890',
    '9876543210'
  ];
  if (fakePhones.includes(rawDigits)) {
    return fail('Número de WhatsApp de teste ou falso não permitido');
  }

  return { isValid: true, message: '', error: undefined, formatted };
}

export function formatTextStartingWithCapital(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}
