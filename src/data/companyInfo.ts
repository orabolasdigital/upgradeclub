export const UPGRADE_CLUB_COMPANY_INFO = {
  cnpj: '10.691.604/0001-85',
  cnpjTipo: 'Matriz',
  razaoSocial: 'Santta Isabel LTDA',
  nomeFantasia: 'Upgrade Club',
  situacaoCadastral: 'Ativa',
  dataAbertura: '26/02/2009',
  openingDateISO: '2009-02-26',
  porteNaturezaJuridica: 'Microempresa (ME), Sociedade Empresária Limitada',
  capitalSocial: 'R$ 80.000,00',
  cnaePrincipal: '93.12-3/00, Clubes sociais, esportivos e similares',
  enderecoMatriz:
    'Rua Santa Isabel, 200 (1º e 2º andares), Vila Buarque, São Paulo, SP, CEP 01221-010',
} as const;

export function resolveOfficialOpeningDate(savedDate?: string): string {
  const trimmed = (savedDate || '').trim();
  if (!trimmed || trimmed === '2009-04-17' || trimmed === '1999-04-25') {
    return UPGRADE_CLUB_COMPANY_INFO.openingDateISO;
  }
  return trimmed;
}

export function calculateCompanyAgeYears(openingDate?: string): number {
  const source = resolveOfficialOpeningDate(openingDate);
  const today = new Date();

  let year = 2009;
  let month = 2;
  let day = 26;

  if (/^\d{4}-\d{2}-\d{2}$/.test(source)) {
    const [y, m, d] = source.split('-').map(Number);
    year = y;
    month = m;
    day = d;
  } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(source)) {
    const [d, m, y] = source.split('/').map(Number);
    year = y;
    month = m;
    day = d;
  } else {
    const parsed = new Date(source);
    if (!Number.isNaN(parsed.getTime())) {
      year = parsed.getFullYear();
      month = parsed.getMonth() + 1;
      day = parsed.getDate();
    }
  }

  let age = today.getFullYear() - year;
  const currentMonth = today.getMonth() + 1;
  const currentDay = today.getDate();

  if (currentMonth < month || (currentMonth === month && currentDay < day)) {
    age--;
  }

  return Math.max(0, age);
}
