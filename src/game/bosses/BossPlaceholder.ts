import type { RegionId } from '../../types/game';

/**
 * Architectural contract for multi-phase Dark Fantasy Bosses (Stage 5).
 * Upcoming Boss Roster:
 * - O Carrasco de Cinzas (Catacumbas do Silêncio)
 * - A Santa de Sangue (Catedral Sangrenta)
 * - O Rei Sem Rosto (Fortaleza dos Reis Mortos)
 * - O Devorador do Abismo (Abismo)
 */
export interface BossBlueprint {
  id: string;
  name: string;
  title: string;
  regionId: RegionId;
  maxHp: number;
  phases: number;
  soulsReward: number;
}

export const PLANNED_BOSSES: BossBlueprint[] = [
  {
    id: 'carrasco_de_cinzas',
    name: 'O Carrasco de Cinzas',
    title: 'Guardião da Soleira das Catacumbas',
    regionId: 'catacumbas_do_silencio',
    maxHp: 520,
    phases: 2,
    soulsReward: 950,
  },
  {
    id: 'santa_de_sangue',
    name: 'A Santa de Sangue',
    title: 'Mártir da Catedral Abandonada',
    regionId: 'catedral_sangrenta',
    maxHp: 780,
    phases: 2,
    soulsReward: 1850,
  },
  {
    id: 'rei_sem_rosto',
    name: 'O Rei Sem Rosto',
    title: 'Último Soberano de Ashenfall',
    regionId: 'fortaleza_dos_reis_mortos',
    maxHp: 1120,
    phases: 3,
    soulsReward: 3400,
  },
  {
    id: 'devorador_do_abismo',
    name: 'O Devorador do Abismo',
    title: 'Origem da Ruína Cinzenta',
    regionId: 'abismo',
    maxHp: 1600,
    phases: 3,
    soulsReward: 6500,
  },
];
