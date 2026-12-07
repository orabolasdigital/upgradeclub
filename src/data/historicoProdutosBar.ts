// =========================================================================
// HISTÓRICO MULTIANUAL CONSOLIDADO DE PRODUTOS DE BAR & CONSUMAÇÃO (2022-2026)
// Fonte: Fechamentos de Caixa Oficiais Upgrade Club (125 Produtos Catalogados)
// =========================================================================

export interface HistoricoProdutoAnual {
  '2022': number;
  '2023': number;
  '2024': number;
  '2025': number;
  '2026': number;
  total: number;
}

export interface HistoricoProdutoMensal {
  m1: number;
  m2: number;
  m3: number;
  m4: number;
  m5: number;
  m6: number;
  m7: number;
  m8: number;
  m9: number;
  m10: number;
  m11: number;
  m12: number;
  total: number;
}

export interface HistoricoProdutoDiaSemana {
  seg: number;
  ter: number;
  qua: number;
  qui: number;
  sex: number;
  sab: number;
  dom: number;
  total: number;
}

export interface ItemHistoricoProduto {
  nomeOriginal: string;
  categoria: string;
  anual: HistoricoProdutoAnual;
  mensal: HistoricoProdutoMensal;
  diasSemana: HistoricoProdutoDiaSemana;
}

export const HISTORICO_PRODUTOS_BAR: ItemHistoricoProduto[] = [
  {
    "nomeOriginal": "Heineken",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 1148,
      "2023": 1728,
      "2024": 2390,
      "2025": 1882,
      "2026": 605,
      "total": 7753
    },
    "mensal": {
      "m1": 521,
      "m2": 593,
      "m3": 748,
      "m4": 961,
      "m5": 620,
      "m6": 576,
      "m7": 603,
      "m8": 628,
      "m9": 597,
      "m10": 695,
      "m11": 703,
      "m12": 508,
      "total": 7753
    },
    "diasSemana": {
      "seg": 280,
      "ter": 429,
      "qua": 1125,
      "qui": 1242,
      "sex": 1867,
      "sab": 2718,
      "dom": 92,
      "total": 7753
    }
  },
  {
    "nomeOriginal": "Budweiser",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 1153,
      "2023": 1183,
      "2024": 1069,
      "2025": 407,
      "2026": 109,
      "total": 3921
    },
    "mensal": {
      "m1": 369,
      "m2": 383,
      "m3": 412,
      "m4": 474,
      "m5": 391,
      "m6": 358,
      "m7": 350,
      "m8": 283,
      "m9": 188,
      "m10": 317,
      "m11": 224,
      "m12": 172,
      "total": 3921
    },
    "diasSemana": {
      "seg": 404,
      "ter": 198,
      "qua": 700,
      "qui": 460,
      "sex": 1000,
      "sab": 1126,
      "dom": 33,
      "total": 3921
    }
  },
  {
    "nomeOriginal": "Skol (outras)",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 611,
      "2023": 443,
      "2024": 352,
      "2025": 291,
      "2026": 94,
      "total": 1791
    },
    "mensal": {
      "m1": 201,
      "m2": 238,
      "m3": 168,
      "m4": 216,
      "m5": 117,
      "m6": 127,
      "m7": 172,
      "m8": 117,
      "m9": 102,
      "m10": 139,
      "m11": 113,
      "m12": 81,
      "total": 1791
    },
    "diasSemana": {
      "seg": 121,
      "ter": 124,
      "qua": 231,
      "qui": 219,
      "sex": 472,
      "sab": 601,
      "dom": 23,
      "total": 1791
    }
  },
  {
    "nomeOriginal": "Brahma Duplo Malte",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 68,
      "2023": 697,
      "2024": 517,
      "2025": 301,
      "2026": 105,
      "total": 1688
    },
    "mensal": {
      "m1": 118,
      "m2": 92,
      "m3": 153,
      "m4": 187,
      "m5": 147,
      "m6": 100,
      "m7": 166,
      "m8": 177,
      "m9": 113,
      "m10": 171,
      "m11": 170,
      "m12": 94,
      "total": 1688
    },
    "diasSemana": {
      "seg": 20,
      "ter": 101,
      "qua": 254,
      "qui": 207,
      "sex": 490,
      "sab": 599,
      "dom": 17,
      "total": 1688
    }
  },
  {
    "nomeOriginal": "Original",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 33,
      "2023": 452,
      "2024": 449,
      "2025": 574,
      "2026": 135,
      "total": 1643
    },
    "mensal": {
      "m1": 107,
      "m2": 110,
      "m3": 147,
      "m4": 186,
      "m5": 116,
      "m6": 132,
      "m7": 151,
      "m8": 165,
      "m9": 141,
      "m10": 135,
      "m11": 137,
      "m12": 116,
      "total": 1643
    },
    "diasSemana": {
      "seg": 26,
      "ter": 93,
      "qua": 177,
      "qui": 277,
      "sex": 383,
      "sab": 645,
      "dom": 42,
      "total": 1643
    }
  },
  {
    "nomeOriginal": "Stella Artois",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 25,
      "2023": 0,
      "2024": 223,
      "2025": 566,
      "2026": 222,
      "total": 1036
    },
    "mensal": {
      "m1": 89,
      "m2": 63,
      "m3": 95,
      "m4": 97,
      "m5": 47,
      "m6": 62,
      "m7": 112,
      "m8": 81,
      "m9": 90,
      "m10": 111,
      "m11": 136,
      "m12": 53,
      "total": 1036
    },
    "diasSemana": {
      "seg": 3,
      "ter": 43,
      "qua": 96,
      "qui": 169,
      "sex": 206,
      "sab": 483,
      "dom": 36,
      "total": 1036
    }
  },
  {
    "nomeOriginal": "Brahma Puro Malte",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 228,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 228
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 23,
      "m4": 37,
      "m5": 52,
      "m6": 28,
      "m7": 32,
      "m8": 24,
      "m9": 28,
      "m10": 4,
      "m11": 0,
      "m12": 0,
      "total": 228
    },
    "diasSemana": {
      "seg": 39,
      "ter": 25,
      "qua": 75,
      "qui": 9,
      "sex": 32,
      "sab": 48,
      "dom": 0,
      "total": 228
    }
  },
  {
    "nomeOriginal": "Eisenbahn",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 107,
      "2023": 87,
      "2024": 3,
      "2025": 0,
      "2026": 0,
      "total": 197
    },
    "mensal": {
      "m1": 12,
      "m2": 18,
      "m3": 16,
      "m4": 6,
      "m5": 11,
      "m6": 5,
      "m7": 4,
      "m8": 12,
      "m9": 29,
      "m10": 43,
      "m11": 26,
      "m12": 15,
      "total": 197
    },
    "diasSemana": {
      "seg": 40,
      "ter": 15,
      "qua": 42,
      "qui": 23,
      "sex": 37,
      "sab": 40,
      "dom": 0,
      "total": 197
    }
  },
  {
    "nomeOriginal": "Eisenbahn Long Neck",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 172,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 172
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 13,
      "m7": 61,
      "m8": 61,
      "m9": 37,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 172
    },
    "diasSemana": {
      "seg": 44,
      "ter": 11,
      "qua": 29,
      "qui": 13,
      "sex": 46,
      "sab": 29,
      "dom": 0,
      "total": 172
    }
  },
  {
    "nomeOriginal": "Stella Artois Gold",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 7,
      "2026": 121,
      "total": 128
    },
    "mensal": {
      "m1": 19,
      "m2": 24,
      "m3": 26,
      "m4": 52,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 7,
      "total": 128
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 20,
      "qui": 21,
      "sex": 29,
      "sab": 51,
      "dom": 7,
      "total": 128
    }
  },
  {
    "nomeOriginal": "Skol Puro Malte",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 0,
      "2023": 82,
      "2024": 31,
      "2025": 1,
      "2026": 7,
      "total": 121
    },
    "mensal": {
      "m1": 12,
      "m2": 5,
      "m3": 3,
      "m4": 10,
      "m5": 34,
      "m6": 6,
      "m7": 2,
      "m8": 10,
      "m9": 8,
      "m10": 1,
      "m11": 21,
      "m12": 9,
      "total": 121
    },
    "diasSemana": {
      "seg": 10,
      "ter": 15,
      "qua": 30,
      "qui": 28,
      "sex": 13,
      "sab": 25,
      "dom": 0,
      "total": 121
    }
  },
  {
    "nomeOriginal": "Brahma (outras)",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 97,
      "2023": 4,
      "2024": 11,
      "2025": 0,
      "2026": 0,
      "total": 112
    },
    "mensal": {
      "m1": 35,
      "m2": 20,
      "m3": 30,
      "m4": 10,
      "m5": 7,
      "m6": 1,
      "m7": 1,
      "m8": 2,
      "m9": 1,
      "m10": 2,
      "m11": 3,
      "m12": 0,
      "total": 112
    },
    "diasSemana": {
      "seg": 19,
      "ter": 16,
      "qua": 28,
      "qui": 7,
      "sex": 11,
      "sab": 31,
      "dom": 0,
      "total": 112
    }
  },
  {
    "nomeOriginal": "Budweiser Zero",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 64,
      "2025": 20,
      "2026": 10,
      "total": 94
    },
    "mensal": {
      "m1": 6,
      "m2": 2,
      "m3": 4,
      "m4": 5,
      "m5": 0,
      "m6": 0,
      "m7": 14,
      "m8": 20,
      "m9": 15,
      "m10": 17,
      "m11": 8,
      "m12": 3,
      "total": 94
    },
    "diasSemana": {
      "seg": 0,
      "ter": 8,
      "qua": 12,
      "qui": 8,
      "sex": 29,
      "sab": 36,
      "dom": 1,
      "total": 94
    }
  },
  {
    "nomeOriginal": "Itaipava",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 79,
      "2023": 0,
      "2024": 1,
      "2025": 0,
      "2026": 0,
      "total": 80
    },
    "mensal": {
      "m1": 14,
      "m2": 2,
      "m3": 8,
      "m4": 5,
      "m5": 5,
      "m6": 14,
      "m7": 5,
      "m8": 8,
      "m9": 9,
      "m10": 10,
      "m11": 0,
      "m12": 0,
      "total": 80
    },
    "diasSemana": {
      "seg": 10,
      "ter": 15,
      "qua": 14,
      "qui": 7,
      "sex": 9,
      "sab": 25,
      "dom": 0,
      "total": 80
    }
  },
  {
    "nomeOriginal": "Heineken Zero",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 5,
      "2025": 35,
      "2026": 19,
      "total": 59
    },
    "mensal": {
      "m1": 3,
      "m2": 9,
      "m3": 8,
      "m4": 12,
      "m5": 2,
      "m6": 1,
      "m7": 2,
      "m8": 0,
      "m9": 2,
      "m10": 4,
      "m11": 12,
      "m12": 4,
      "total": 59
    },
    "diasSemana": {
      "seg": 0,
      "ter": 4,
      "qua": 9,
      "qui": 18,
      "sex": 3,
      "sab": 25,
      "dom": 0,
      "total": 59
    }
  },
  {
    "nomeOriginal": "Heineken Long Neck",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 9,
      "2025": 32,
      "2026": 2,
      "total": 43
    },
    "mensal": {
      "m1": 2,
      "m2": 0,
      "m3": 13,
      "m4": 18,
      "m5": 0,
      "m6": 1,
      "m7": 0,
      "m8": 0,
      "m9": 8,
      "m10": 1,
      "m11": 0,
      "m12": 0,
      "total": 43
    },
    "diasSemana": {
      "seg": 0,
      "ter": 1,
      "qua": 8,
      "qui": 6,
      "sex": 12,
      "sab": 16,
      "dom": 0,
      "total": 43
    }
  },
  {
    "nomeOriginal": "Cerveja não especificada",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 26,
      "2023": 0,
      "2024": 2,
      "2025": 0,
      "2026": 0,
      "total": 28
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 6,
      "m4": 0,
      "m5": 0,
      "m6": 18,
      "m7": 0,
      "m8": 0,
      "m9": 3,
      "m10": 1,
      "m11": 0,
      "m12": 0,
      "total": 28
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 1,
      "qui": 3,
      "sex": 1,
      "sab": 23,
      "dom": 0,
      "total": 28
    }
  },
  {
    "nomeOriginal": "Caracu",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 15,
      "2025": 1,
      "2026": 0,
      "total": 16
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 6,
      "m4": 5,
      "m5": 0,
      "m6": 0,
      "m7": 1,
      "m8": 0,
      "m9": 0,
      "m10": 3,
      "m11": 1,
      "m12": 0,
      "total": 16
    },
    "diasSemana": {
      "seg": 0,
      "ter": 4,
      "qua": 6,
      "qui": 1,
      "sex": 0,
      "sab": 5,
      "dom": 0,
      "total": 16
    }
  },
  {
    "nomeOriginal": "Budweiser Long Neck",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 10,
      "2025": 0,
      "2026": 5,
      "total": 15
    },
    "mensal": {
      "m1": 3,
      "m2": 0,
      "m3": 1,
      "m4": 1,
      "m5": 0,
      "m6": 0,
      "m7": 2,
      "m8": 2,
      "m9": 5,
      "m10": 1,
      "m11": 0,
      "m12": 0,
      "total": 15
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 1,
      "qui": 2,
      "sex": 0,
      "sab": 12,
      "dom": 0,
      "total": 15
    }
  },
  {
    "nomeOriginal": "Corona",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 2,
      "2025": 1,
      "2026": 0,
      "total": 3
    },
    "mensal": {
      "m1": 0,
      "m2": 1,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 2,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 3
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 3,
      "sab": 0,
      "dom": 0,
      "total": 3
    }
  },
  {
    "nomeOriginal": "Bohemia",
    "categoria": "CERVEJAS",
    "anual": {
      "2022": 2,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 2
    },
    "mensal": {
      "m1": 0,
      "m2": 1,
      "m3": 1,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 2
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 2,
      "dom": 0,
      "total": 2
    }
  },
  {
    "nomeOriginal": "Coca-Cola",
    "categoria": "REFRIGERANTES",
    "anual": {
      "2022": 551,
      "2023": 658,
      "2024": 654,
      "2025": 435,
      "2026": 139,
      "total": 2437
    },
    "mensal": {
      "m1": 183,
      "m2": 216,
      "m3": 295,
      "m4": 311,
      "m5": 246,
      "m6": 224,
      "m7": 206,
      "m8": 157,
      "m9": 154,
      "m10": 147,
      "m11": 158,
      "m12": 140,
      "total": 2437
    },
    "diasSemana": {
      "seg": 174,
      "ter": 110,
      "qua": 377,
      "qui": 289,
      "sex": 671,
      "sab": 794,
      "dom": 22,
      "total": 2437
    }
  },
  {
    "nomeOriginal": "Coca-Cola Zero",
    "categoria": "REFRIGERANTES",
    "anual": {
      "2022": 162,
      "2023": 126,
      "2024": 138,
      "2025": 171,
      "2026": 75,
      "total": 672
    },
    "mensal": {
      "m1": 50,
      "m2": 53,
      "m3": 77,
      "m4": 116,
      "m5": 61,
      "m6": 38,
      "m7": 50,
      "m8": 60,
      "m9": 47,
      "m10": 43,
      "m11": 41,
      "m12": 36,
      "total": 672
    },
    "diasSemana": {
      "seg": 31,
      "ter": 52,
      "qua": 98,
      "qui": 59,
      "sex": 179,
      "sab": 240,
      "dom": 13,
      "total": 672
    }
  },
  {
    "nomeOriginal": "H2OH! Limão",
    "categoria": "REFRIGERANTES",
    "anual": {
      "2022": 95,
      "2023": 111,
      "2024": 108,
      "2025": 88,
      "2026": 35,
      "total": 437
    },
    "mensal": {
      "m1": 36,
      "m2": 45,
      "m3": 57,
      "m4": 54,
      "m5": 46,
      "m6": 20,
      "m7": 30,
      "m8": 43,
      "m9": 24,
      "m10": 32,
      "m11": 25,
      "m12": 25,
      "total": 437
    },
    "diasSemana": {
      "seg": 23,
      "ter": 30,
      "qua": 73,
      "qui": 86,
      "sex": 104,
      "sab": 114,
      "dom": 7,
      "total": 437
    }
  },
  {
    "nomeOriginal": "Água tônica",
    "categoria": "REFRIGERANTES",
    "anual": {
      "2022": 50,
      "2023": 52,
      "2024": 101,
      "2025": 83,
      "2026": 17,
      "total": 303
    },
    "mensal": {
      "m1": 13,
      "m2": 38,
      "m3": 38,
      "m4": 39,
      "m5": 24,
      "m6": 23,
      "m7": 23,
      "m8": 30,
      "m9": 15,
      "m10": 36,
      "m11": 13,
      "m12": 11,
      "total": 303
    },
    "diasSemana": {
      "seg": 4,
      "ter": 8,
      "qua": 39,
      "qui": 33,
      "sex": 84,
      "sab": 129,
      "dom": 6,
      "total": 303
    }
  },
  {
    "nomeOriginal": "Guaraná",
    "categoria": "REFRIGERANTES",
    "anual": {
      "2022": 53,
      "2023": 68,
      "2024": 73,
      "2025": 48,
      "2026": 10,
      "total": 252
    },
    "mensal": {
      "m1": 20,
      "m2": 22,
      "m3": 25,
      "m4": 28,
      "m5": 30,
      "m6": 21,
      "m7": 14,
      "m8": 18,
      "m9": 21,
      "m10": 20,
      "m11": 18,
      "m12": 15,
      "total": 252
    },
    "diasSemana": {
      "seg": 13,
      "ter": 11,
      "qua": 25,
      "qui": 25,
      "sex": 69,
      "sab": 106,
      "dom": 3,
      "total": 252
    }
  },
  {
    "nomeOriginal": "Schweppes",
    "categoria": "REFRIGERANTES",
    "anual": {
      "2022": 26,
      "2023": 37,
      "2024": 33,
      "2025": 78,
      "2026": 19,
      "total": 193
    },
    "mensal": {
      "m1": 13,
      "m2": 21,
      "m3": 23,
      "m4": 20,
      "m5": 19,
      "m6": 18,
      "m7": 10,
      "m8": 22,
      "m9": 8,
      "m10": 16,
      "m11": 14,
      "m12": 9,
      "total": 193
    },
    "diasSemana": {
      "seg": 2,
      "ter": 5,
      "qua": 19,
      "qui": 26,
      "sex": 34,
      "sab": 105,
      "dom": 2,
      "total": 193
    }
  },
  {
    "nomeOriginal": "Soda",
    "categoria": "REFRIGERANTES",
    "anual": {
      "2022": 27,
      "2023": 36,
      "2024": 51,
      "2025": 37,
      "2026": 7,
      "total": 158
    },
    "mensal": {
      "m1": 12,
      "m2": 22,
      "m3": 13,
      "m4": 22,
      "m5": 19,
      "m6": 7,
      "m7": 14,
      "m8": 16,
      "m9": 10,
      "m10": 5,
      "m11": 10,
      "m12": 8,
      "total": 158
    },
    "diasSemana": {
      "seg": 12,
      "ter": 8,
      "qua": 18,
      "qui": 23,
      "sex": 31,
      "sab": 64,
      "dom": 2,
      "total": 158
    }
  },
  {
    "nomeOriginal": "Fanta Laranja",
    "categoria": "REFRIGERANTES",
    "anual": {
      "2022": 21,
      "2023": 28,
      "2024": 35,
      "2025": 31,
      "2026": 9,
      "total": 124
    },
    "mensal": {
      "m1": 9,
      "m2": 16,
      "m3": 11,
      "m4": 12,
      "m5": 17,
      "m6": 9,
      "m7": 3,
      "m8": 12,
      "m9": 13,
      "m10": 8,
      "m11": 5,
      "m12": 9,
      "total": 124
    },
    "diasSemana": {
      "seg": 4,
      "ter": 7,
      "qua": 11,
      "qui": 13,
      "sex": 39,
      "sab": 47,
      "dom": 3,
      "total": 124
    }
  },
  {
    "nomeOriginal": "Guaraná Zero",
    "categoria": "REFRIGERANTES",
    "anual": {
      "2022": 5,
      "2023": 5,
      "2024": 12,
      "2025": 31,
      "2026": 8,
      "total": 61
    },
    "mensal": {
      "m1": 2,
      "m2": 7,
      "m3": 11,
      "m4": 6,
      "m5": 8,
      "m6": 5,
      "m7": 1,
      "m8": 2,
      "m9": 5,
      "m10": 5,
      "m11": 2,
      "m12": 7,
      "total": 61
    },
    "diasSemana": {
      "seg": 0,
      "ter": 2,
      "qua": 3,
      "qui": 16,
      "sex": 15,
      "sab": 24,
      "dom": 1,
      "total": 61
    }
  },
  {
    "nomeOriginal": "Fanta Uva",
    "categoria": "REFRIGERANTES",
    "anual": {
      "2022": 10,
      "2023": 8,
      "2024": 13,
      "2025": 19,
      "2026": 7,
      "total": 57
    },
    "mensal": {
      "m1": 5,
      "m2": 4,
      "m3": 8,
      "m4": 8,
      "m5": 5,
      "m6": 2,
      "m7": 4,
      "m8": 4,
      "m9": 5,
      "m10": 3,
      "m11": 8,
      "m12": 1,
      "total": 57
    },
    "diasSemana": {
      "seg": 1,
      "ter": 4,
      "qua": 6,
      "qui": 5,
      "sex": 13,
      "sab": 26,
      "dom": 2,
      "total": 57
    }
  },
  {
    "nomeOriginal": "Água tônica Zero",
    "categoria": "REFRIGERANTES",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 45,
      "2026": 6,
      "total": 51
    },
    "mensal": {
      "m1": 2,
      "m2": 1,
      "m3": 8,
      "m4": 4,
      "m5": 5,
      "m6": 2,
      "m7": 6,
      "m8": 5,
      "m9": 7,
      "m10": 6,
      "m11": 4,
      "m12": 1,
      "total": 51
    },
    "diasSemana": {
      "seg": 0,
      "ter": 3,
      "qua": 6,
      "qui": 15,
      "sex": 10,
      "sab": 15,
      "dom": 2,
      "total": 51
    }
  },
  {
    "nomeOriginal": "Soda Zero",
    "categoria": "REFRIGERANTES",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 8,
      "2026": 8,
      "total": 16
    },
    "mensal": {
      "m1": 1,
      "m2": 1,
      "m3": 5,
      "m4": 5,
      "m5": 1,
      "m6": 0,
      "m7": 0,
      "m8": 1,
      "m9": 1,
      "m10": 1,
      "m11": 0,
      "m12": 0,
      "total": 16
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 1,
      "qui": 5,
      "sex": 4,
      "sab": 6,
      "dom": 0,
      "total": 16
    }
  },
  {
    "nomeOriginal": "Sprite Limão",
    "categoria": "REFRIGERANTES",
    "anual": {
      "2022": 1,
      "2023": 0,
      "2024": 1,
      "2025": 0,
      "2026": 3,
      "total": 5
    },
    "mensal": {
      "m1": 4,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 1,
      "m12": 0,
      "total": 5
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 2,
      "sab": 2,
      "dom": 1,
      "total": 5
    }
  },
  {
    "nomeOriginal": "Smirnoff Ice",
    "categoria": "DRINKS",
    "anual": {
      "2022": 334,
      "2023": 332,
      "2024": 332,
      "2025": 399,
      "2026": 207,
      "total": 1604
    },
    "mensal": {
      "m1": 190,
      "m2": 152,
      "m3": 158,
      "m4": 212,
      "m5": 108,
      "m6": 86,
      "m7": 119,
      "m8": 101,
      "m9": 125,
      "m10": 131,
      "m11": 131,
      "m12": 91,
      "total": 1604
    },
    "diasSemana": {
      "seg": 73,
      "ter": 110,
      "qua": 170,
      "qui": 241,
      "sex": 377,
      "sab": 603,
      "dom": 30,
      "total": 1604
    }
  },
  {
    "nomeOriginal": "Xeque Mate",
    "categoria": "DRINKS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 249,
      "2026": 143,
      "total": 392
    },
    "mensal": {
      "m1": 36,
      "m2": 38,
      "m3": 52,
      "m4": 63,
      "m5": 18,
      "m6": 21,
      "m7": 34,
      "m8": 26,
      "m9": 24,
      "m10": 26,
      "m11": 38,
      "m12": 16,
      "total": 392
    },
    "diasSemana": {
      "seg": 0,
      "ter": 13,
      "qua": 35,
      "qui": 117,
      "sex": 62,
      "sab": 148,
      "dom": 17,
      "total": 392
    }
  },
  {
    "nomeOriginal": "Ousadia",
    "categoria": "DRINKS",
    "anual": {
      "2022": 84,
      "2023": 95,
      "2024": 55,
      "2025": 23,
      "2026": 0,
      "total": 257
    },
    "mensal": {
      "m1": 13,
      "m2": 13,
      "m3": 38,
      "m4": 17,
      "m5": 23,
      "m6": 26,
      "m7": 25,
      "m8": 28,
      "m9": 28,
      "m10": 17,
      "m11": 13,
      "m12": 16,
      "total": 257
    },
    "diasSemana": {
      "seg": 23,
      "ter": 26,
      "qua": 33,
      "qui": 31,
      "sex": 67,
      "sab": 76,
      "dom": 1,
      "total": 257
    }
  },
  {
    "nomeOriginal": "Gin Beefeater",
    "categoria": "DRINKS",
    "anual": {
      "2022": 0,
      "2023": 30,
      "2024": 79,
      "2025": 31,
      "2026": 10,
      "total": 150
    },
    "mensal": {
      "m1": 7,
      "m2": 14,
      "m3": 23,
      "m4": 19,
      "m5": 12,
      "m6": 9,
      "m7": 8,
      "m8": 11,
      "m9": 9,
      "m10": 21,
      "m11": 14,
      "m12": 3,
      "total": 150
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 11,
      "qui": 35,
      "sex": 35,
      "sab": 67,
      "dom": 2,
      "total": 150
    }
  },
  {
    "nomeOriginal": "Campari",
    "categoria": "DRINKS",
    "anual": {
      "2022": 22,
      "2023": 43,
      "2024": 39,
      "2025": 21,
      "2026": 7,
      "total": 132
    },
    "mensal": {
      "m1": 15,
      "m2": 21,
      "m3": 3,
      "m4": 33,
      "m5": 19,
      "m6": 5,
      "m7": 0,
      "m8": 2,
      "m9": 1,
      "m10": 15,
      "m11": 15,
      "m12": 3,
      "total": 132
    },
    "diasSemana": {
      "seg": 2,
      "ter": 14,
      "qua": 12,
      "qui": 16,
      "sex": 27,
      "sab": 61,
      "dom": 0,
      "total": 132
    }
  },
  {
    "nomeOriginal": "Catuaba",
    "categoria": "DRINKS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 39,
      "2025": 61,
      "2026": 14,
      "total": 114
    },
    "mensal": {
      "m1": 6,
      "m2": 12,
      "m3": 11,
      "m4": 7,
      "m5": 14,
      "m6": 5,
      "m7": 9,
      "m8": 8,
      "m9": 31,
      "m10": 3,
      "m11": 7,
      "m12": 1,
      "total": 114
    },
    "diasSemana": {
      "seg": 0,
      "ter": 2,
      "qua": 6,
      "qui": 11,
      "sex": 28,
      "sab": 60,
      "dom": 7,
      "total": 114
    }
  },
  {
    "nomeOriginal": "Gin Tanqueray",
    "categoria": "DRINKS",
    "anual": {
      "2022": 0,
      "2023": 12,
      "2024": 29,
      "2025": 46,
      "2026": 12,
      "total": 99
    },
    "mensal": {
      "m1": 5,
      "m2": 6,
      "m3": 19,
      "m4": 3,
      "m5": 7,
      "m6": 10,
      "m7": 14,
      "m8": 15,
      "m9": 8,
      "m10": 4,
      "m11": 0,
      "m12": 8,
      "total": 99
    },
    "diasSemana": {
      "seg": 0,
      "ter": 6,
      "qua": 6,
      "qui": 19,
      "sex": 27,
      "sab": 38,
      "dom": 3,
      "total": 99
    }
  },
  {
    "nomeOriginal": "Gin (outros)",
    "categoria": "DRINKS",
    "anual": {
      "2022": 6,
      "2023": 0,
      "2024": 13,
      "2025": 41,
      "2026": 0,
      "total": 60
    },
    "mensal": {
      "m1": 1,
      "m2": 0,
      "m3": 4,
      "m4": 1,
      "m5": 6,
      "m6": 6,
      "m7": 11,
      "m8": 15,
      "m9": 9,
      "m10": 1,
      "m11": 5,
      "m12": 1,
      "total": 60
    },
    "diasSemana": {
      "seg": 1,
      "ter": 1,
      "qua": 5,
      "qui": 16,
      "sex": 16,
      "sab": 21,
      "dom": 0,
      "total": 60
    }
  },
  {
    "nomeOriginal": "Saquê",
    "categoria": "DRINKS",
    "anual": {
      "2022": 12,
      "2023": 1,
      "2024": 15,
      "2025": 1,
      "2026": 0,
      "total": 29
    },
    "mensal": {
      "m1": 2,
      "m2": 2,
      "m3": 1,
      "m4": 1,
      "m5": 4,
      "m6": 0,
      "m7": 2,
      "m8": 3,
      "m9": 9,
      "m10": 4,
      "m11": 1,
      "m12": 0,
      "total": 29
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 3,
      "qui": 10,
      "sex": 12,
      "sab": 4,
      "dom": 0,
      "total": 29
    }
  },
  {
    "nomeOriginal": "Drink Bloodplay",
    "categoria": "DRINKS",
    "anual": {
      "2022": 10,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 10
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 8,
      "m6": 0,
      "m7": 1,
      "m8": 0,
      "m9": 1,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 10
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 1,
      "qui": 0,
      "sex": 0,
      "sab": 9,
      "dom": 0,
      "total": 10
    }
  },
  {
    "nomeOriginal": "Gin Eternity",
    "categoria": "DRINKS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 6,
      "2026": 2,
      "total": 8
    },
    "mensal": {
      "m1": 0,
      "m2": 2,
      "m3": 1,
      "m4": 1,
      "m5": 2,
      "m6": 2,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 8
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 2,
      "qui": 1,
      "sex": 1,
      "sab": 4,
      "dom": 0,
      "total": 8
    }
  },
  {
    "nomeOriginal": "Drink Porra",
    "categoria": "DRINKS",
    "anual": {
      "2022": 3,
      "2023": 0,
      "2024": 2,
      "2025": 0,
      "2026": 0,
      "total": 5
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 1,
      "m7": 2,
      "m8": 0,
      "m9": 2,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 5
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 1,
      "sab": 4,
      "dom": 0,
      "total": 5
    }
  },
  {
    "nomeOriginal": "Lambe Lambe",
    "categoria": "DRINKS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 2,
      "2026": 0,
      "total": 2
    },
    "mensal": {
      "m1": 0,
      "m2": 1,
      "m3": 0,
      "m4": 1,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 2
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 1,
      "qui": 0,
      "sex": 1,
      "sab": 0,
      "dom": 0,
      "total": 2
    }
  },
  {
    "nomeOriginal": "Rum Cuba Libre",
    "categoria": "DRINKS",
    "anual": {
      "2022": 2,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 2
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 1,
      "m6": 1,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 2
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 1,
      "qui": 0,
      "sex": 0,
      "sab": 1,
      "dom": 0,
      "total": 2
    }
  },
  {
    "nomeOriginal": "Vinho",
    "categoria": "DRINKS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 2,
      "2026": 0,
      "total": 2
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 1,
      "m6": 1,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 2
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 1,
      "sab": 1,
      "dom": 0,
      "total": 2
    }
  },
  {
    "nomeOriginal": "Drink Pecado",
    "categoria": "DRINKS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 1,
      "2025": 0,
      "2026": 0,
      "total": 1
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 1,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 1
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 1,
      "dom": 0,
      "total": 1
    }
  },
  {
    "nomeOriginal": "Moscatel",
    "categoria": "DRINKS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 1,
      "total": 1
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 1,
      "m11": 0,
      "m12": 0,
      "total": 1
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 1,
      "total": 1
    }
  },
  {
    "nomeOriginal": "São Francisco",
    "categoria": "DOSES",
    "anual": {
      "2022": 4,
      "2023": 21,
      "2024": 17,
      "2025": 49,
      "2026": 23,
      "total": 114
    },
    "mensal": {
      "m1": 8,
      "m2": 4,
      "m3": 12,
      "m4": 24,
      "m5": 3,
      "m6": 12,
      "m7": 13,
      "m8": 13,
      "m9": 17,
      "m10": 0,
      "m11": 2,
      "m12": 6,
      "total": 114
    },
    "diasSemana": {
      "seg": 1,
      "ter": 4,
      "qua": 17,
      "qui": 21,
      "sex": 42,
      "sab": 24,
      "dom": 5,
      "total": 114
    }
  },
  {
    "nomeOriginal": "Vodka Absolut",
    "categoria": "DOSES",
    "anual": {
      "2022": 8,
      "2023": 38,
      "2024": 38,
      "2025": 23,
      "2026": 6,
      "total": 113
    },
    "mensal": {
      "m1": 21,
      "m2": 8,
      "m3": 13,
      "m4": 8,
      "m5": 14,
      "m6": 2,
      "m7": 18,
      "m8": 4,
      "m9": 6,
      "m10": 9,
      "m11": 5,
      "m12": 5,
      "total": 113
    },
    "diasSemana": {
      "seg": 4,
      "ter": 3,
      "qua": 11,
      "qui": 15,
      "sex": 44,
      "sab": 35,
      "dom": 1,
      "total": 113
    }
  },
  {
    "nomeOriginal": "Whisky Red Label",
    "categoria": "DOSES",
    "anual": {
      "2022": 23,
      "2023": 6,
      "2024": 24,
      "2025": 32,
      "2026": 1,
      "total": 86
    },
    "mensal": {
      "m1": 2,
      "m2": 15,
      "m3": 15,
      "m4": 10,
      "m5": 3,
      "m6": 6,
      "m7": 12,
      "m8": 4,
      "m9": 9,
      "m10": 4,
      "m11": 6,
      "m12": 0,
      "total": 86
    },
    "diasSemana": {
      "seg": 2,
      "ter": 2,
      "qua": 5,
      "qui": 16,
      "sex": 25,
      "sab": 36,
      "dom": 0,
      "total": 86
    }
  },
  {
    "nomeOriginal": "Velho Barreiro",
    "categoria": "DOSES",
    "anual": {
      "2022": 37,
      "2023": 14,
      "2024": 15,
      "2025": 12,
      "2026": 3,
      "total": 81
    },
    "mensal": {
      "m1": 11,
      "m2": 12,
      "m3": 3,
      "m4": 6,
      "m5": 7,
      "m6": 6,
      "m7": 1,
      "m8": 2,
      "m9": 13,
      "m10": 13,
      "m11": 2,
      "m12": 5,
      "total": 81
    },
    "diasSemana": {
      "seg": 1,
      "ter": 13,
      "qua": 13,
      "qui": 9,
      "sex": 17,
      "sab": 27,
      "dom": 1,
      "total": 81
    }
  },
  {
    "nomeOriginal": "Vodka Smirnoff",
    "categoria": "DOSES",
    "anual": {
      "2022": 16,
      "2023": 0,
      "2024": 26,
      "2025": 32,
      "2026": 6,
      "total": 80
    },
    "mensal": {
      "m1": 7,
      "m2": 3,
      "m3": 8,
      "m4": 3,
      "m5": 2,
      "m6": 6,
      "m7": 13,
      "m8": 21,
      "m9": 13,
      "m10": 1,
      "m11": 3,
      "m12": 0,
      "total": 80
    },
    "diasSemana": {
      "seg": 1,
      "ter": 6,
      "qua": 13,
      "qui": 10,
      "sex": 20,
      "sab": 30,
      "dom": 0,
      "total": 80
    }
  },
  {
    "nomeOriginal": "Tequila Jose Cuervo",
    "categoria": "DOSES",
    "anual": {
      "2022": 20,
      "2023": 16,
      "2024": 15,
      "2025": 13,
      "2026": 0,
      "total": 64
    },
    "mensal": {
      "m1": 0,
      "m2": 6,
      "m3": 6,
      "m4": 10,
      "m5": 7,
      "m6": 3,
      "m7": 9,
      "m8": 2,
      "m9": 7,
      "m10": 10,
      "m11": 2,
      "m12": 2,
      "total": 64
    },
    "diasSemana": {
      "seg": 6,
      "ter": 6,
      "qua": 8,
      "qui": 8,
      "sex": 10,
      "sab": 26,
      "dom": 0,
      "total": 64
    }
  },
  {
    "nomeOriginal": "Whisky Black Label",
    "categoria": "DOSES",
    "anual": {
      "2022": 1,
      "2023": 9,
      "2024": 7,
      "2025": 24,
      "2026": 3,
      "total": 44
    },
    "mensal": {
      "m1": 0,
      "m2": 13,
      "m3": 4,
      "m4": 4,
      "m5": 1,
      "m6": 7,
      "m7": 10,
      "m8": 1,
      "m9": 2,
      "m10": 0,
      "m11": 2,
      "m12": 0,
      "total": 44
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 5,
      "qui": 5,
      "sex": 5,
      "sab": 29,
      "dom": 0,
      "total": 44
    }
  },
  {
    "nomeOriginal": "Conhaque",
    "categoria": "DOSES",
    "anual": {
      "2022": 22,
      "2023": 9,
      "2024": 3,
      "2025": 4,
      "2026": 0,
      "total": 38
    },
    "mensal": {
      "m1": 6,
      "m2": 8,
      "m3": 3,
      "m4": 3,
      "m5": 2,
      "m6": 7,
      "m7": 4,
      "m8": 1,
      "m9": 1,
      "m10": 1,
      "m11": 1,
      "m12": 1,
      "total": 38
    },
    "diasSemana": {
      "seg": 2,
      "ter": 4,
      "qua": 11,
      "qui": 2,
      "sex": 13,
      "sab": 6,
      "dom": 0,
      "total": 38
    }
  },
  {
    "nomeOriginal": "Cachaça 51",
    "categoria": "DOSES",
    "anual": {
      "2022": 5,
      "2023": 1,
      "2024": 12,
      "2025": 5,
      "2026": 4,
      "total": 27
    },
    "mensal": {
      "m1": 5,
      "m2": 0,
      "m3": 8,
      "m4": 4,
      "m5": 2,
      "m6": 1,
      "m7": 4,
      "m8": 0,
      "m9": 0,
      "m10": 3,
      "m11": 0,
      "m12": 0,
      "total": 27
    },
    "diasSemana": {
      "seg": 1,
      "ter": 1,
      "qua": 5,
      "qui": 4,
      "sex": 4,
      "sab": 12,
      "dom": 0,
      "total": 27
    }
  },
  {
    "nomeOriginal": "Vodka Askov",
    "categoria": "DOSES",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 11,
      "2025": 14,
      "2026": 2,
      "total": 27
    },
    "mensal": {
      "m1": 1,
      "m2": 6,
      "m3": 7,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 1,
      "m8": 0,
      "m9": 1,
      "m10": 7,
      "m11": 4,
      "m12": 0,
      "total": 27
    },
    "diasSemana": {
      "seg": 1,
      "ter": 3,
      "qua": 3,
      "qui": 8,
      "sex": 3,
      "sab": 7,
      "dom": 2,
      "total": 27
    }
  },
  {
    "nomeOriginal": "Bacardi",
    "categoria": "DOSES",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 1,
      "2025": 4,
      "2026": 5,
      "total": 10
    },
    "mensal": {
      "m1": 3,
      "m2": 0,
      "m3": 0,
      "m4": 2,
      "m5": 0,
      "m6": 2,
      "m7": 1,
      "m8": 2,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 10
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 4,
      "sex": 1,
      "sab": 5,
      "dom": 0,
      "total": 10
    }
  },
  {
    "nomeOriginal": "Gin nacional",
    "categoria": "DOSES",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 7,
      "2025": 0,
      "2026": 0,
      "total": 7
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 2,
      "m10": 3,
      "m11": 2,
      "m12": 0,
      "total": 7
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 2,
      "qui": 0,
      "sex": 1,
      "sab": 4,
      "dom": 0,
      "total": 7
    }
  },
  {
    "nomeOriginal": "Amarula",
    "categoria": "DOSES",
    "anual": {
      "2022": 4,
      "2023": 1,
      "2024": 0,
      "2025": 1,
      "2026": 0,
      "total": 6
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 1,
      "m7": 0,
      "m8": 0,
      "m9": 1,
      "m10": 1,
      "m11": 3,
      "m12": 0,
      "total": 6
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 2,
      "qui": 0,
      "sex": 4,
      "sab": 0,
      "dom": 0,
      "total": 6
    }
  },
  {
    "nomeOriginal": "San Remy",
    "categoria": "DOSES",
    "anual": {
      "2022": 1,
      "2023": 5,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 6
    },
    "mensal": {
      "m1": 2,
      "m2": 0,
      "m3": 0,
      "m4": 2,
      "m5": 1,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 1,
      "m11": 0,
      "m12": 0,
      "total": 6
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 1,
      "sab": 5,
      "dom": 0,
      "total": 6
    }
  },
  {
    "nomeOriginal": "Absinto",
    "categoria": "DOSES",
    "anual": {
      "2022": 5,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 5
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 2,
      "m9": 0,
      "m10": 0,
      "m11": 1,
      "m12": 2,
      "total": 5
    },
    "diasSemana": {
      "seg": 0,
      "ter": 2,
      "qua": 2,
      "qui": 0,
      "sex": 1,
      "sab": 0,
      "dom": 0,
      "total": 5
    }
  },
  {
    "nomeOriginal": "Menta",
    "categoria": "DOSES",
    "anual": {
      "2022": 1,
      "2023": 2,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 3
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 1,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 1,
      "m9": 1,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 3
    },
    "diasSemana": {
      "seg": 0,
      "ter": 1,
      "qua": 0,
      "qui": 0,
      "sex": 1,
      "sab": 1,
      "dom": 0,
      "total": 3
    }
  },
  {
    "nomeOriginal": "Cachaça (outras)",
    "categoria": "DOSES",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 2,
      "2025": 0,
      "2026": 0,
      "total": 2
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 1,
      "m8": 1,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 2
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 1,
      "sex": 1,
      "sab": 0,
      "dom": 0,
      "total": 2
    }
  },
  {
    "nomeOriginal": "San Rafael",
    "categoria": "DOSES",
    "anual": {
      "2022": 0,
      "2023": 1,
      "2024": 0,
      "2025": 1,
      "2026": 0,
      "total": 2
    },
    "mensal": {
      "m1": 0,
      "m2": 1,
      "m3": 0,
      "m4": 1,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 2
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 2,
      "dom": 0,
      "total": 2
    }
  },
  {
    "nomeOriginal": "Caipirinha Pinga",
    "categoria": "COQUETEIS",
    "anual": {
      "2022": 128,
      "2023": 144,
      "2024": 179,
      "2025": 119,
      "2026": 62,
      "total": 632
    },
    "mensal": {
      "m1": 47,
      "m2": 50,
      "m3": 74,
      "m4": 81,
      "m5": 73,
      "m6": 46,
      "m7": 38,
      "m8": 52,
      "m9": 40,
      "m10": 47,
      "m11": 39,
      "m12": 45,
      "total": 632
    },
    "diasSemana": {
      "seg": 25,
      "ter": 44,
      "qua": 88,
      "qui": 63,
      "sex": 182,
      "sab": 218,
      "dom": 12,
      "total": 632
    }
  },
  {
    "nomeOriginal": "Caipiroska Vodka",
    "categoria": "COQUETEIS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 23,
      "2025": 45,
      "2026": 14,
      "total": 82
    },
    "mensal": {
      "m1": 1,
      "m2": 7,
      "m3": 8,
      "m4": 11,
      "m5": 5,
      "m6": 4,
      "m7": 10,
      "m8": 9,
      "m9": 9,
      "m10": 5,
      "m11": 13,
      "m12": 0,
      "total": 82
    },
    "diasSemana": {
      "seg": 0,
      "ter": 1,
      "qua": 2,
      "qui": 7,
      "sex": 28,
      "sab": 40,
      "dom": 4,
      "total": 82
    }
  },
  {
    "nomeOriginal": "Aperol Spritz",
    "categoria": "COQUETEIS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 1,
      "2025": 8,
      "2026": 1,
      "total": 10
    },
    "mensal": {
      "m1": 3,
      "m2": 2,
      "m3": 0,
      "m4": 1,
      "m5": 1,
      "m6": 0,
      "m7": 0,
      "m8": 1,
      "m9": 2,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 10
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 1,
      "sex": 1,
      "sab": 7,
      "dom": 1,
      "total": 10
    }
  },
  {
    "nomeOriginal": "Margarita",
    "categoria": "COQUETEIS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 1,
      "2025": 0,
      "2026": 0,
      "total": 1
    },
    "mensal": {
      "m1": 0,
      "m2": 1,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 1
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 1,
      "dom": 0,
      "total": 1
    }
  },
  {
    "nomeOriginal": "Soda Italiana",
    "categoria": "COQUETEIS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Água sem gás",
    "categoria": "AGUAS",
    "anual": {
      "2022": 1028,
      "2023": 1005,
      "2024": 1232,
      "2025": 1174,
      "2026": 481,
      "total": 4920
    },
    "mensal": {
      "m1": 318,
      "m2": 530,
      "m3": 581,
      "m4": 507,
      "m5": 400,
      "m6": 343,
      "m7": 363,
      "m8": 435,
      "m9": 398,
      "m10": 373,
      "m11": 371,
      "m12": 301,
      "total": 4920
    },
    "diasSemana": {
      "seg": 236,
      "ter": 215,
      "qua": 538,
      "qui": 490,
      "sex": 1203,
      "sab": 2182,
      "dom": 56,
      "total": 4920
    }
  },
  {
    "nomeOriginal": "Água com gás",
    "categoria": "AGUAS",
    "anual": {
      "2022": 93,
      "2023": 212,
      "2024": 223,
      "2025": 270,
      "2026": 123,
      "total": 921
    },
    "mensal": {
      "m1": 58,
      "m2": 80,
      "m3": 93,
      "m4": 94,
      "m5": 80,
      "m6": 56,
      "m7": 92,
      "m8": 98,
      "m9": 68,
      "m10": 76,
      "m11": 72,
      "m12": 54,
      "total": 921
    },
    "diasSemana": {
      "seg": 32,
      "ter": 40,
      "qua": 100,
      "qui": 109,
      "sex": 202,
      "sab": 427,
      "dom": 11,
      "total": 921
    }
  },
  {
    "nomeOriginal": "Água de coco",
    "categoria": "AGUAS",
    "anual": {
      "2022": 102,
      "2023": 77,
      "2024": 78,
      "2025": 91,
      "2026": 38,
      "total": 386
    },
    "mensal": {
      "m1": 25,
      "m2": 33,
      "m3": 29,
      "m4": 45,
      "m5": 34,
      "m6": 18,
      "m7": 32,
      "m8": 30,
      "m9": 28,
      "m10": 40,
      "m11": 51,
      "m12": 21,
      "total": 386
    },
    "diasSemana": {
      "seg": 27,
      "ter": 12,
      "qua": 43,
      "qui": 49,
      "sex": 95,
      "sab": 154,
      "dom": 6,
      "total": 386
    }
  },
  {
    "nomeOriginal": "Gatorade",
    "categoria": "ENERGETICOS",
    "anual": {
      "2022": 121,
      "2023": 183,
      "2024": 208,
      "2025": 157,
      "2026": 72,
      "total": 741
    },
    "mensal": {
      "m1": 54,
      "m2": 53,
      "m3": 84,
      "m4": 101,
      "m5": 67,
      "m6": 54,
      "m7": 75,
      "m8": 56,
      "m9": 53,
      "m10": 55,
      "m11": 53,
      "m12": 36,
      "total": 741
    },
    "diasSemana": {
      "seg": 34,
      "ter": 33,
      "qua": 90,
      "qui": 123,
      "sex": 175,
      "sab": 274,
      "dom": 12,
      "total": 741
    }
  },
  {
    "nomeOriginal": "Red Bull",
    "categoria": "ENERGETICOS",
    "anual": {
      "2022": 83,
      "2023": 134,
      "2024": 289,
      "2025": 120,
      "2026": 45,
      "total": 671
    },
    "mensal": {
      "m1": 50,
      "m2": 51,
      "m3": 64,
      "m4": 75,
      "m5": 57,
      "m6": 39,
      "m7": 62,
      "m8": 58,
      "m9": 51,
      "m10": 73,
      "m11": 51,
      "m12": 40,
      "total": 671
    },
    "diasSemana": {
      "seg": 9,
      "ter": 47,
      "qua": 74,
      "qui": 64,
      "sex": 226,
      "sab": 242,
      "dom": 9,
      "total": 671
    }
  },
  {
    "nomeOriginal": "Red Bull Zero",
    "categoria": "ENERGETICOS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 47,
      "2026": 16,
      "total": 63
    },
    "mensal": {
      "m1": 6,
      "m2": 12,
      "m3": 9,
      "m4": 7,
      "m5": 3,
      "m6": 6,
      "m7": 1,
      "m8": 7,
      "m9": 2,
      "m10": 5,
      "m11": 4,
      "m12": 1,
      "total": 63
    },
    "diasSemana": {
      "seg": 0,
      "ter": 5,
      "qua": 1,
      "qui": 13,
      "sex": 15,
      "sab": 28,
      "dom": 1,
      "total": 63
    }
  },
  {
    "nomeOriginal": "Suco Laranja",
    "categoria": "ENERGETICOS",
    "anual": {
      "2022": 15,
      "2023": 25,
      "2024": 12,
      "2025": 7,
      "2026": 2,
      "total": 61
    },
    "mensal": {
      "m1": 4,
      "m2": 0,
      "m3": 11,
      "m4": 6,
      "m5": 11,
      "m6": 11,
      "m7": 4,
      "m8": 0,
      "m9": 5,
      "m10": 1,
      "m11": 4,
      "m12": 4,
      "total": 61
    },
    "diasSemana": {
      "seg": 4,
      "ter": 3,
      "qua": 13,
      "qui": 5,
      "sex": 19,
      "sab": 17,
      "dom": 0,
      "total": 61
    }
  },
  {
    "nomeOriginal": "Suco Maracujá",
    "categoria": "ENERGETICOS",
    "anual": {
      "2022": 16,
      "2023": 18,
      "2024": 15,
      "2025": 2,
      "2026": 0,
      "total": 51
    },
    "mensal": {
      "m1": 7,
      "m2": 6,
      "m3": 3,
      "m4": 4,
      "m5": 5,
      "m6": 4,
      "m7": 8,
      "m8": 5,
      "m9": 2,
      "m10": 1,
      "m11": 0,
      "m12": 6,
      "total": 51
    },
    "diasSemana": {
      "seg": 6,
      "ter": 8,
      "qua": 5,
      "qui": 5,
      "sex": 14,
      "sab": 13,
      "dom": 0,
      "total": 51
    }
  },
  {
    "nomeOriginal": "Suco Uva",
    "categoria": "ENERGETICOS",
    "anual": {
      "2022": 8,
      "2023": 20,
      "2024": 16,
      "2025": 3,
      "2026": 3,
      "total": 50
    },
    "mensal": {
      "m1": 10,
      "m2": 5,
      "m3": 5,
      "m4": 7,
      "m5": 4,
      "m6": 1,
      "m7": 8,
      "m8": 2,
      "m9": 1,
      "m10": 4,
      "m11": 3,
      "m12": 0,
      "total": 50
    },
    "diasSemana": {
      "seg": 3,
      "ter": 3,
      "qua": 7,
      "qui": 8,
      "sex": 12,
      "sab": 16,
      "dom": 1,
      "total": 50
    }
  },
  {
    "nomeOriginal": "Guaraviton",
    "categoria": "ENERGETICOS",
    "anual": {
      "2022": 21,
      "2023": 13,
      "2024": 5,
      "2025": 0,
      "2026": 0,
      "total": 39
    },
    "mensal": {
      "m1": 14,
      "m2": 3,
      "m3": 4,
      "m4": 1,
      "m5": 4,
      "m6": 3,
      "m7": 2,
      "m8": 3,
      "m9": 0,
      "m10": 1,
      "m11": 2,
      "m12": 2,
      "total": 39
    },
    "diasSemana": {
      "seg": 2,
      "ter": 2,
      "qua": 3,
      "qui": 5,
      "sex": 13,
      "sab": 14,
      "dom": 0,
      "total": 39
    }
  },
  {
    "nomeOriginal": "Fusion",
    "categoria": "ENERGETICOS",
    "anual": {
      "2022": 0,
      "2023": 4,
      "2024": 7,
      "2025": 1,
      "2026": 0,
      "total": 12
    },
    "mensal": {
      "m1": 0,
      "m2": 6,
      "m3": 2,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 4,
      "total": 12
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 1,
      "sex": 10,
      "sab": 1,
      "dom": 0,
      "total": 12
    }
  },
  {
    "nomeOriginal": "Energético Vibe",
    "categoria": "ENERGETICOS",
    "anual": {
      "2022": 7,
      "2023": 3,
      "2024": 1,
      "2025": 0,
      "2026": 0,
      "total": 11
    },
    "mensal": {
      "m1": 1,
      "m2": 1,
      "m3": 3,
      "m4": 0,
      "m5": 4,
      "m6": 1,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 1,
      "m12": 0,
      "total": 11
    },
    "diasSemana": {
      "seg": 1,
      "ter": 0,
      "qua": 1,
      "qui": 0,
      "sex": 4,
      "sab": 5,
      "dom": 0,
      "total": 11
    }
  },
  {
    "nomeOriginal": "Monster Energy",
    "categoria": "ENERGETICOS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 1,
      "2025": 0,
      "2026": 0,
      "total": 1
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 1,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 1
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 1,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 1
    }
  },
  {
    "nomeOriginal": "RG Monte",
    "categoria": "AUTORAIS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 11,
      "2026": 1,
      "total": 12
    },
    "mensal": {
      "m1": 1,
      "m2": 3,
      "m3": 2,
      "m4": 0,
      "m5": 2,
      "m6": 0,
      "m7": 1,
      "m8": 1,
      "m9": 0,
      "m10": 1,
      "m11": 1,
      "m12": 0,
      "total": 12
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 2,
      "qui": 3,
      "sex": 3,
      "sab": 3,
      "dom": 1,
      "total": 12
    }
  },
  {
    "nomeOriginal": "RG Dogão",
    "categoria": "AUTORAIS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 6,
      "2026": 2,
      "total": 8
    },
    "mensal": {
      "m1": 1,
      "m2": 4,
      "m3": 0,
      "m4": 0,
      "m5": 3,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 8
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 2,
      "sex": 3,
      "sab": 3,
      "dom": 0,
      "total": 8
    }
  },
  {
    "nomeOriginal": "RG Kiwir",
    "categoria": "AUTORAIS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 1,
      "2026": 1,
      "total": 2
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 1,
      "m5": 0,
      "m6": 0,
      "m7": 1,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 2
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 2,
      "dom": 0,
      "total": 2
    }
  },
  {
    "nomeOriginal": "RG Semew",
    "categoria": "AUTORAIS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 1,
      "2026": 0,
      "total": 1
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 1,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 1
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 1,
      "sab": 0,
      "dom": 0,
      "total": 1
    }
  },
  {
    "nomeOriginal": "Combo Dom",
    "categoria": "COMBOS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 2,
      "2025": 7,
      "2026": 0,
      "total": 9
    },
    "mensal": {
      "m1": 0,
      "m2": 2,
      "m3": 4,
      "m4": 3,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 9
    },
    "diasSemana": {
      "seg": 0,
      "ter": 2,
      "qua": 0,
      "qui": 0,
      "sex": 3,
      "sab": 4,
      "dom": 0,
      "total": 9
    }
  },
  {
    "nomeOriginal": "Combo Hot",
    "categoria": "COMBOS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 5,
      "2026": 0,
      "total": 5
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 2,
      "m8": 0,
      "m9": 2,
      "m10": 0,
      "m11": 1,
      "m12": 0,
      "total": 5
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 1,
      "sex": 0,
      "sab": 4,
      "dom": 0,
      "total": 5
    }
  },
  {
    "nomeOriginal": "Combo Piss",
    "categoria": "COMBOS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 2,
      "2026": 1,
      "total": 3
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 1,
      "m5": 0,
      "m6": 0,
      "m7": 2,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 3
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 2,
      "sab": 1,
      "dom": 0,
      "total": 3
    }
  },
  {
    "nomeOriginal": "Combo Sub",
    "categoria": "COMBOS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 3,
      "2026": 0,
      "total": 3
    },
    "mensal": {
      "m1": 0,
      "m2": 1,
      "m3": 0,
      "m4": 0,
      "m5": 1,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 1,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 3
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 1,
      "sex": 1,
      "sab": 1,
      "dom": 0,
      "total": 3
    }
  },
  {
    "nomeOriginal": "Combo (outros)",
    "categoria": "COMBOS",
    "anual": {
      "2022": 1,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 1
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 1,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 1
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 1,
      "dom": 0,
      "total": 1
    }
  },
  {
    "nomeOriginal": "Combo Fist",
    "categoria": "COMBOS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Combo Hard",
    "categoria": "COMBOS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Toalha Banho",
    "categoria": "SERVICOS",
    "anual": {
      "2022": 142,
      "2023": 161,
      "2024": 190,
      "2025": 165,
      "2026": 40,
      "total": 698
    },
    "mensal": {
      "m1": 69,
      "m2": 52,
      "m3": 73,
      "m4": 64,
      "m5": 61,
      "m6": 45,
      "m7": 50,
      "m8": 46,
      "m9": 66,
      "m10": 65,
      "m11": 61,
      "m12": 46,
      "total": 698
    },
    "diasSemana": {
      "seg": 33,
      "ter": 28,
      "qua": 73,
      "qui": 67,
      "sex": 200,
      "sab": 294,
      "dom": 3,
      "total": 698
    }
  },
  {
    "nomeOriginal": "Chinelo",
    "categoria": "SERVICOS",
    "anual": {
      "2022": 0,
      "2023": 10,
      "2024": 56,
      "2025": 122,
      "2026": 48,
      "total": 236
    },
    "mensal": {
      "m1": 24,
      "m2": 11,
      "m3": 16,
      "m4": 20,
      "m5": 14,
      "m6": 9,
      "m7": 22,
      "m8": 33,
      "m9": 13,
      "m10": 28,
      "m11": 27,
      "m12": 19,
      "total": 236
    },
    "diasSemana": {
      "seg": 1,
      "ter": 10,
      "qua": 15,
      "qui": 20,
      "sex": 42,
      "sab": 147,
      "dom": 1,
      "total": 236
    }
  },
  {
    "nomeOriginal": "Porção (outros)",
    "categoria": "SERVICOS",
    "anual": {
      "2022": 3,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 3
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 2,
      "m8": 1,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 3
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 1,
      "sab": 2,
      "dom": 0,
      "total": 3
    }
  },
  {
    "nomeOriginal": "Café Expresso",
    "categoria": "SERVICOS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 1,
      "total": 1
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 1,
      "m11": 0,
      "m12": 0,
      "total": 1
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 1,
      "dom": 0,
      "total": 1
    }
  },
  {
    "nomeOriginal": "Snacks",
    "categoria": "SERVICOS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 1,
      "total": 1
    },
    "mensal": {
      "m1": 0,
      "m2": 1,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 1
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 1,
      "dom": 0,
      "total": 1
    }
  },
  {
    "nomeOriginal": "Plugs & Dildos M",
    "categoria": "TOYS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 17,
      "2025": 30,
      "2026": 8,
      "total": 55
    },
    "mensal": {
      "m1": 4,
      "m2": 5,
      "m3": 10,
      "m4": 3,
      "m5": 7,
      "m6": 3,
      "m7": 0,
      "m8": 6,
      "m9": 2,
      "m10": 3,
      "m11": 11,
      "m12": 1,
      "total": 55
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 4,
      "qui": 3,
      "sex": 27,
      "sab": 19,
      "dom": 2,
      "total": 55
    }
  },
  {
    "nomeOriginal": "Harness / Jockstrap",
    "categoria": "TOYS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 18,
      "2025": 4,
      "2026": 0,
      "total": 22
    },
    "mensal": {
      "m1": 0,
      "m2": 2,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 7,
      "m8": 12,
      "m9": 0,
      "m10": 1,
      "m11": 0,
      "m12": 0,
      "total": 22
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 2,
      "sab": 20,
      "dom": 0,
      "total": 22
    }
  },
  {
    "nomeOriginal": "Cuecas / Luvas",
    "categoria": "TOYS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 21,
      "2025": 0,
      "2026": 0,
      "total": 21
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 8,
      "m8": 13,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 21
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 21,
      "dom": 0,
      "total": 21
    }
  },
  {
    "nomeOriginal": "Coletes Couro",
    "categoria": "TOYS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 11,
      "2026": 0,
      "total": 11
    },
    "mensal": {
      "m1": 9,
      "m2": 0,
      "m3": 2,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 11
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 11,
      "dom": 0,
      "total": 11
    }
  },
  {
    "nomeOriginal": "Plugs & Dildos G",
    "categoria": "TOYS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 5,
      "2026": 4,
      "total": 9
    },
    "mensal": {
      "m1": 3,
      "m2": 0,
      "m3": 0,
      "m4": 1,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 1,
      "m10": 0,
      "m11": 3,
      "m12": 1,
      "total": 9
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 3,
      "sab": 3,
      "dom": 3,
      "total": 9
    }
  },
  {
    "nomeOriginal": "Chicotes / Floggers",
    "categoria": "TOYS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 5,
      "2026": 0,
      "total": 5
    },
    "mensal": {
      "m1": 5,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 5
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 5,
      "dom": 0,
      "total": 5
    }
  },
  {
    "nomeOriginal": "Jaqueta Couro",
    "categoria": "TOYS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 2,
      "2026": 0,
      "total": 2
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 2,
      "m12": 0,
      "total": 2
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 2,
      "dom": 0,
      "total": 2
    }
  },
  {
    "nomeOriginal": "Botas Militar",
    "categoria": "TOYS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 1,
      "2025": 0,
      "2026": 0,
      "total": 1
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 1,
      "m11": 0,
      "m12": 0,
      "total": 1
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 1,
      "sab": 0,
      "dom": 0,
      "total": 1
    }
  },
  {
    "nomeOriginal": "Calças Couro",
    "categoria": "TOYS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Boné Laranja",
    "categoria": "LOJA",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Boné Preto",
    "categoria": "LOJA",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Camiseta Laranja G",
    "categoria": "LOJA",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Camiseta Laranja GG",
    "categoria": "LOJA",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Camiseta Laranja M",
    "categoria": "LOJA",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Camiseta Laranja P",
    "categoria": "LOJA",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Camiseta Preta G",
    "categoria": "LOJA",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Camiseta Preta GG",
    "categoria": "LOJA",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Camiseta Preta M",
    "categoria": "LOJA",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Camiseta Preta P",
    "categoria": "LOJA",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "Pochete Slim",
    "categoria": "LOJA",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 0,
      "total": 0
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 0
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 0
    }
  },
  {
    "nomeOriginal": "SEX - 1ªHORA",
    "categoria": "OUTROS HISTORICOS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 21,
      "total": 21
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 21,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 0,
      "m11": 0,
      "m12": 0,
      "total": 21
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 0,
      "sex": 12,
      "sab": 9,
      "dom": 0,
      "total": 21
    }
  },
  {
    "nomeOriginal": "H20 LIMONETO",
    "categoria": "OUTROS HISTORICOS",
    "anual": {
      "2022": 0,
      "2023": 0,
      "2024": 0,
      "2025": 0,
      "2026": 1,
      "total": 1
    },
    "mensal": {
      "m1": 0,
      "m2": 0,
      "m3": 0,
      "m4": 0,
      "m5": 0,
      "m6": 0,
      "m7": 0,
      "m8": 0,
      "m9": 0,
      "m10": 1,
      "m11": 0,
      "m12": 0,
      "total": 1
    },
    "diasSemana": {
      "seg": 0,
      "ter": 0,
      "qua": 0,
      "qui": 1,
      "sex": 0,
      "sab": 0,
      "dom": 0,
      "total": 1
    }
  }
];

// Nomes dos meses em português
export const MESES_NOMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

// Função utilitária para normalizar strings de busca
export function normalizarNome(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Buscar dados históricos de um produto por nome
export function buscarHistoricoProduto(nomeProduto: string): ItemHistoricoProduto | undefined {
  const norm = normalizarNome(nomeProduto);
  if (!norm) return undefined;

  // Casos especiais
  if (norm === 'quepes luvas') {
    return HISTORICO_PRODUTOS_BAR.find(h => normalizarNome(h.nomeOriginal).includes('cuecas luvas'));
  }
  if (norm === 'plugs dildos g') {
    return HISTORICO_PRODUTOS_BAR.find(h => normalizarNome(h.nomeOriginal).includes('plugs dildos g'));
  }

  // 1. Match exato
  let found = HISTORICO_PRODUTOS_BAR.find(h => normalizarNome(h.nomeOriginal) === norm);
  if (found) return found;

  // 2. Limpeza de sufixos de embalagem
  const clean = norm.replace(/\b(350ml|500ml|280ml|330ml|lata|long neck)\b/gi, '').trim();
  found = HISTORICO_PRODUTOS_BAR.find(h => {
    const cleanH = normalizarNome(h.nomeOriginal).replace(/\b(350ml|500ml|280ml|330ml|lata|long neck)\b/gi, '').trim();
    return cleanH === clean;
  });
  if (found) return found;

  // 3. Inclusão
  found = HISTORICO_PRODUTOS_BAR.find(h => {
    const normH = normalizarNome(h.nomeOriginal);
    return (normH.includes(clean) || clean.includes(normH)) && clean.length >= 4;
  });

  return found;
}

export interface MetricasEstoqueSazonal {
  mesNumero: number;
  mesNome: string;
  totalHistorico5Anos: number;
  mediaMensal: number;
  estoqueMinimoSemanal: number;
  estoqueMaximoMensal: number;
}

// Calcular métricas de estoque sazonal (mês 1 a 12)
export function getMetricasEstoqueSazonal(
  nomeProduto: string,
  mes: number = new Date().getMonth() + 1,
  defaultMin: number = 0,
  defaultMax: number = 0
): MetricasEstoqueSazonal {
  const hist = buscarHistoricoProduto(nomeProduto);
  const mIndex = Math.max(1, Math.min(12, mes));
  const key = `m${mIndex}` as keyof HistoricoProdutoMensal;
  const mesNome = MESES_NOMES[mIndex - 1];

  const total5y = hist?.mensal ? (hist.mensal[key] || 0) : 0;
  const mediaMensal = Number((total5y / 5).toFixed(1));

  let maxMensal = Math.ceil(mediaMensal);
  let minSemanal = Math.ceil(mediaMensal / 4.33);

  if (total5y === 0 && hist?.anual?.total && hist.anual.total > 0) {
    const mediaAnoGeral = (hist.anual.total / 5) / 12;
    maxMensal = Math.max(1, Math.ceil(mediaAnoGeral));
    minSemanal = Math.max(1, Math.ceil(maxMensal / 4.33));
  } else if (total5y === 0 && (!hist || hist.anual?.total === 0)) {
    minSemanal = defaultMin || 1;
    maxMensal = defaultMax || Math.max(minSemanal * 4, 10);
  }

  if (maxMensal < minSemanal) {
    maxMensal = minSemanal;
  }

  return {
    mesNumero: mIndex,
    mesNome,
    totalHistorico5Anos: total5y,
    mediaMensal,
    estoqueMinimoSemanal: minSemanal,
    estoqueMaximoMensal: maxMensal
  };
}

// Calcular mapa completo de todos os 12 meses para um produto
export function getTodosMesesEstoque(
  nomeProduto: string,
  defaultMin: number = 0,
  defaultMax: number = 0
): Record<number, MetricasEstoqueSazonal> {
  const result: Record<number, MetricasEstoqueSazonal> = {};
  for (let m = 1; m <= 12; m++) {
    result[m] = getMetricasEstoqueSazonal(nomeProduto, m, defaultMin, defaultMax);
  }
  return result;
}

// Demanda estimada por dia da semana aplicando regras operacionais do Upgrade Club:
// 1) Segunda (100%) -> Domingo
// 2) Terça (50% / 50%) -> Quarta e Quinta
export function getDemandaPorDiaSemana(nomeProduto: string): {
  qua: number;
  qui: number;
  sex: number;
  sab: number;
  dom: number;
  totalSemana: number;
} {
  const hist = buscarHistoricoProduto(nomeProduto);
  if (!hist || !hist.diasSemana) {
    return { qua: 0, qui: 0, sex: 0, sab: 0, dom: 0, totalSemana: 0 };
  }

  const d = hist.diasSemana;
  const tercaParte = (d.ter || 0) * 0.5;

  const qua = Math.round(((d.qua || 0) + tercaParte) / 5 / 52); // média por semana
  const qui = Math.round(((d.qui || 0) + tercaParte) / 5 / 52);
  const sex = Math.round((d.sex || 0) / 5 / 52);
  const sab = Math.round((d.sab || 0) / 5 / 52);
  const dom = Math.round(((d.dom || 0) + (d.seg || 0)) / 5 / 52);

  return {
    qua,
    qui,
    sex,
    sab,
    dom,
    totalSemana: qua + qui + sex + sab + dom
  };
}
