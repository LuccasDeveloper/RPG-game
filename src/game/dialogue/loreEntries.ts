import type { LoreEntry } from '../../types/game';

export const LORE_ENTRIES: Record<string, LoreEntry> = {
  monolito_despertar: {
    id: 'monolito_despertar',
    title: 'Estela do Primeiro Despertar',
    subtitle: 'Pátio do Santuário · Ashenfall',
    regionId: 'ashenfall',
    body: [
      'A pedra está fria, mas os entalhes ainda preservam marcas recentes de cinza e ferro.',
      '"Quando o sino da Catedral Sangrenta tocou pela sétima vez sem mãos que o puxassem, o céu sobre Ashenfall perdeu sua cor. Primeiro silenciaram os campos; depois, os próprios reis desapareceram atrás dos muros da Fortaleza."',
      '"Aquele que despertar junto à brasa sem nome e sem passado ainda carrega o juramento esquecido: atravessar as ruínas, enfrentar os restos da coroa e extinguir a Ruína Cinzenta em sua raiz."',
    ],
  },
  lapide_cemiterio: {
    id: 'lapide_cemiterio',
    title: 'Epitáfio da Guarda Sem Túmulo',
    subtitle: 'Cemitério dos Esquecidos · Ashenfall',
    regionId: 'ashenfall',
    body: [
      'Dezenas de nomes foram riscados desta lápide com a ponta de uma adaga.',
      '"Enterramos nossos mortos duas vezes — e duas vezes eles romperam a terra com olhos de brasa fria. Não são mais homens, nem descansam sob preces."',
      '"Os santuários são a única chama que a maldição não consegue apagar. Contudo, quem morre longe da brasa perde tudo o que reuniu — a menos que retorne ao lugar de sua queda antes de perecer outra vez."',
    ],
  },
  altar_capela: {
    id: 'altar_capela',
    title: 'Códice Queimado da Capela',
    subtitle: 'Nave da Capela Ruída · Ashenfall',
    regionId: 'ashenfall',
    body: [
      'Folhas ressecadas repousam sob um cálice partido e coberto de fuligem.',
      '"A Santa de Sangue não chegou de terras distantes; ela nasceu da última súplica feita no altar principal. Quando os monges tentaram selar as Catacumbas do Silêncio, o antigo carrasco do reino recusou-se a abandonar seu posto."',
      '"Mesmo sem carne, o Carrasco de Cinzas guarda a descida a leste. Não avance com lâmina cega nem com a guarda baixa."',
    ],
  },
  portao_catacumbas: {
    id: 'portao_catacumbas',
    title: 'Portão das Catacumbas do Silêncio',
    subtitle: 'Fronteira Leste · Região Bloqueada na Etapa 1',
    regionId: 'ashenfall',
    body: [
      'Pesadas correntes negras prendem o gradeado de ferro que desce para a escuridão subterrânea.',
      'Um vento gélido sobe das escadarias abaixo, trazendo o arrastar metálico de um grande machado contra a pedra.',
      'Esta passagem conduzirá às Catacumbas do Silêncio e ao primeiro chefe — O Carrasco de Cinzas — nas próximas etapas da jornada.',
    ],
  },
  trilha_floresta: {
    id: 'trilha_floresta',
    title: 'Marco da Floresta dos Lamentos',
    subtitle: 'Fronteira Sul · Região Bloqueada na Etapa 1',
    regionId: 'ashenfall',
    body: [
      'A névoa densa engole a estrada antiga além dos troncos mortos. Uivos distantes ecoam entre os galhos retorcidos.',
      'Os lobos que rondam a orla já carregam a corrupção cinzenta. A travessia completa para a Floresta dos Lamentos será aberta na expansão de regiões.',
    ],
  },
};
