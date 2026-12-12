import {
  EVOVE_PROJECT_PATH,
  HOME_PAGE_PATH,
  INFINITV_PROJECT_PATH,
  ST_CLOCK_PROJECT_PATH,
} from '../../../shared/presentation/page-paths.js';

export const WEB_PROJECTS = [
  {
    id: 'evove',
    index: '01',
    name: 'EVOVE',
    category: 'Progressão',
    routeLabel: '/evove',
    href: EVOVE_PROJECT_PATH,
    description:
      'Sistema pessoal de progressão com árvore de atributos, agenda, marcas, ciclos e economia de tokens.',
    stack: ['Svelte 5', 'TypeScript', 'FastAPI'],
    meta: 'API em api.voide.shop',
    accent: 'evove',
  },
  {
    id: 'infinitv',
    index: '02',
    name: 'InfiniTV',
    category: 'Entretenimento',
    routeLabel: '/infinitv',
    href: INFINITV_PROJECT_PATH,
    description:
      'Simulador de TV a cabo retrô com tela CRT, chiado analógico, guia EPG e zapping contínuo no YouTube.',
    stack: ['HTML', 'Canvas', 'YouTube API'],
    meta: '24 canais integrados',
    accent: 'infinitv',
  },
  {
    id: 'st-clock',
    index: '03',
    name: 'ST-Clock',
    category: 'Experimento',
    routeLabel: '/st-clock',
    href: ST_CLOCK_PROJECT_PATH,
    description:
      'Relógio ábaco minimalista em matriz 6×6 que representa segundos, minutos, horas, dias, meses e anos.',
    stack: ['JavaScript', 'CSS Grid'],
    meta: 'Doras Minimalist Clock',
    accent: 'st-clock',
  },
  {
    id: 'voide-store',
    index: '04',
    name: 'VOIDE Store',
    category: 'E-commerce',
    routeLabel: '/loja',
    href: HOME_PAGE_PATH,
    description:
      'Loja virtual da VOIDE com vitrine, catálogo pesquisável, carrinho, cálculo de frete e checkout.',
    stack: ['React', 'Vite', 'NestJS'],
    meta: 'Loja oficial',
    accent: 'store',
  },
];
