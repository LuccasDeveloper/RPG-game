import type { RegionId } from '../../types/game';

export type QuestStatus = 'available' | 'active' | 'completed' | 'failed';

export interface QuestObjective {
  id: string;
  description: string;
  completed: boolean;
}

export interface QuestDefinition {
  id: string;
  title: string;
  giverNpcId?: string;
  regionId: RegionId;
  summary: string;
  status: QuestStatus;
  objectives: QuestObjective[];
}

export const INITIAL_QUESTS: QuestDefinition[] = [
  {
    id: 'ruina_cinzenta_despertar',
    title: 'As Cinzas de Ashenfall',
    regionId: 'ashenfall',
    summary:
      'Você despertou junto a um santuário antigo sem memória do passado. Explore as ruínas de Ashenfall e descubra o destino do reino.',
    status: 'active',
    objectives: [
      {
        id: 'inspect_monolith',
        description: 'Ler a Estela do Primeiro Despertar no Pátio do Santuário',
        completed: false,
      },
      {
        id: 'explore_chapel',
        description: 'Alcançar a Nave da Capela Ruída a nordeste',
        completed: false,
      },
      {
        id: 'find_catacombs_gate',
        description: 'Localizar o Portão das Catacumbas do Silêncio',
        completed: false,
      },
    ],
  },
];
