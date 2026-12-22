import type { GameCategory, GameId, GameMeta } from '../types/tournament';

export const BUILTIN_IMAGES = {
  heroBackdrop: '/src/assets/images/nochebuena_hero_backdrop_1797969149042.jpg',
  roundBackdrop: '/src/assets/images/round_decor_pino_1797969149656.jpg',
  podiumBackdrop: '/src/assets/images/podium_ceremony_backdrop_1797969149656.jpg',
  emblemNochebuena: '/src/assets/images/emblem_nochebuena_1797969149848.jpg',
  prizeCanasta: '/src/assets/images/prize_canasta_1797969150253.jpg',
};

export const GAME_CATEGORIES: Array<{ id: GameCategory; label: string }> = [
  { id: 'atencion', label: 'Atención' },
  { id: 'calculo', label: 'Cálculo' },
  { id: 'palabras', label: 'Palabras' },
  { id: 'memoria', label: 'Memoria' },
];

export const CATEGORY_LABEL: Record<GameCategory, string> = GAME_CATEGORIES.reduce(
  (acc, c) => {
    acc[c.id] = c.label;
    return acc;
  },
  {} as Record<GameCategory, string>
);

export const GAMES_CATALOG: GameMeta[] = [
  // Atención y Velocidad
  {
    id: 'color_traidor',
    order: 1,
    category: 'atencion',
    title: 'Color Traidor',
    shortTitle: 'Color Traidor',
    originalRef: 'Stroop Test',
    folderName: 'r7_color_traidor',
    oneLineRule: 'Ignora lo que dice la palabra y toca el color de la tinta.',
    durationSec: 36,
    colorHex: '#1D3E34',
    accentHex: '#C82D3B',
    tag: 'Atención',
  },
  {
    id: 'caza_el_numero',
    order: 2,
    category: 'atencion',
    title: 'Caza el Número',
    shortTitle: 'Caza Número',
    originalRef: 'Schulte Table',
    folderName: 'r8_caza_el_numero',
    oneLineRule: 'Encuentra y toca los números en orden del 1 al 16 lo más rápido posible.',
    durationSec: 38,
    colorHex: '#184436',
    accentHex: '#E5B34A',
    tag: 'Velocidad visual',
  },
  {
    id: 'el_intruso_de_la_cena',
    order: 3,
    category: 'atencion',
    title: 'El Intruso de la Cena',
    shortTitle: 'El Intruso',
    originalRef: 'Visual Search · Odd One Out',
    folderName: 'r9_el_intruso_de_la_cena',
    oneLineRule: 'Encuentra y toca la única figura distinta antes de que te gane el reloj.',
    durationSec: 36,
    colorHex: '#173E33',
    accentHex: '#F4CB6E',
    tag: 'Ojo de águila',
  },
  // Cálculo
  {
    id: 'cuenta_la_posada',
    order: 4,
    category: 'calculo',
    title: 'Cuenta la Posada',
    shortTitle: 'Cuenta Posada',
    originalRef: 'Calculation Sprint',
    folderName: 'r10_cuenta_la_posada',
    oneLineRule: 'Resuelve rápido la operación y elige la respuesta correcta.',
    durationSec: 38,
    colorHex: '#1A3B31',
    accentHex: '#E5B34A',
    tag: 'Cálculo exprés',
  },
  // Palabras
  {
    id: 'palabra_revuelta',
    order: 5,
    category: 'palabras',
    title: 'Palabra Revuelta',
    shortTitle: 'Revuelta',
    originalRef: 'Anagrams · Word Sprint',
    folderName: 'r13_palabra_revuelta',
    oneLineRule: 'Toca las letras en orden para armar la palabra navideña escondida.',
    durationSec: 42,
    colorHex: '#1D3E34',
    accentHex: '#E5B34A',
    tag: 'Palabras',
  },
  // Memoria
  {
    id: 'luces_del_pino',
    order: 6,
    category: 'memoria',
    title: 'Luces del Pino',
    shortTitle: 'Luces del Pino',
    originalRef: 'Corsi Blocks · Sequence Memory',
    folderName: 'r1_luces_del_pino',
    oneLineRule: 'Memoriza el orden en que se encienden las esferas y tócalas igual.',
    durationSec: 38,
    colorHex: '#184436',
    accentHex: '#E5B34A',
    tag: 'Secuencia',
  },
  {
    id: 'el_arbol_numerado',
    order: 7,
    category: 'memoria',
    title: 'El Árbol Numerado',
    shortTitle: 'Árbol Numerado',
    originalRef: 'Chimp Test',
    folderName: 'r2_el_arbol_numerado',
    oneLineRule: 'Memoriza dónde está cada número, toca el 1 y síguelos en orden.',
    durationSec: 40,
    colorHex: '#153A30',
    accentHex: '#F4CB6E',
    tag: 'Posición',
  },
  {
    id: 'la_mesa_de_la_abuela',
    order: 8,
    category: 'memoria',
    title: 'La Mesa de la Abuela',
    shortTitle: 'La Mesa',
    originalRef: 'Memory Matrix · Pattern Recall',
    folderName: 'r3_la_mesa_de_la_abuela',
    oneLineRule: 'Recuerda los lugares iluminados del mantel y márcalos todos.',
    durationSec: 40,
    colorHex: '#1B4332',
    accentHex: '#E5B34A',
    tag: 'Patrón',
  },
  {
    id: 'que_falta_en_la_posada',
    order: 9,
    category: 'memoria',
    title: '¿Qué Había en la Posada?',
    shortTitle: 'En la Posada',
    originalRef: 'Grocery List · Visual Recall',
    folderName: 'r4_que_falta_en_la_posada',
    oneLineRule: 'Mira la charola antes del apagón y toca solo los que sí estaban.',
    durationSec: 42,
    colorHex: '#1D3E34',
    accentHex: '#C82D3B',
    tag: 'Lista',
  },
];

export const DEFAULT_MIXED_GAMES: GameId[] = [
  'color_traidor',
  'caza_el_numero',
  'el_intruso_de_la_cena',
  'cuenta_la_posada',
  'palabra_revuelta',
  'el_arbol_numerado',
];

export const GAME_BY_ID: Record<GameId, GameMeta> = GAMES_CATALOG.reduce(
  (acc, g) => {
    acc[g.id] = g;
    return acc;
  },
  {} as Record<GameId, GameMeta>
);

export const DEFAULT_PLAYER_NAMES = [
  'Sofía',
  'Mateo',
  'Tía Lupita',
  'Carlos',
  'Ana',
  'Diego',
  'Valeria',
  'Tío Beto',
  'Fer',
  'Mariana',
  'Jorge',
];

export const PLAYER_ACCENTS = [
  '#C82D3B',
  '#E5B34A',
  '#2EB67D',
  '#D96B43',
  '#5D9B9B',
  '#C97C8B',
  '#8C9B52',
  '#B87B3A',
];

export const DEFAULT_PRIZES = {
  first: 'Canasta Navideña Especial',
  second: 'Botella para el Brindis',
  third: 'Caja de Galletas y Ponche',
};

export type FestiveItemId =
  | 'bota'
  | 'pinata'
  | 'ponche'
  | 'campana'
  | 'estrella'
  | 'regalo'
  | 'tamal'
  | 'vela'
  | 'esfera'
  | 'baston'
  | 'bunuelo'
  | 'corona'
  | 'arbol';

export interface FestiveItem {
  id: FestiveItemId;
  label: string;
  color: string;
}

export const FESTIVE_ITEMS: FestiveItem[] = [
  { id: 'bota', label: 'Bota', color: '#C82D3B' },
  { id: 'pinata', label: 'Piñata', color: '#D96B43' },
  { id: 'ponche', label: 'Ponche', color: '#9E3235' },
  { id: 'campana', label: 'Campana', color: '#C9962B' },
  { id: 'estrella', label: 'Estrella', color: '#B88627' },
  { id: 'regalo', label: 'Regalo', color: '#2EB67D' },
  { id: 'tamal', label: 'Tamal', color: '#8A6F3B' },
  { id: 'vela', label: 'Vela', color: '#C95A2B' },
  { id: 'esfera', label: 'Esfera', color: '#B22A3A' },
  { id: 'baston', label: 'Bastón', color: '#A3333D' },
  { id: 'bunuelo', label: 'Buñuelo', color: '#9C6234' },
  { id: 'corona', label: 'Corona', color: '#1F6A4F' },
  { id: 'arbol', label: 'Pino', color: '#1B7A54' },
];

export interface PairColor {
  id: string;
  label: string;
  hex: string;
  textHex: string;
}

export const PAIR_COLORS: PairColor[] = [
  { id: 'rojo', label: 'Rojo', hex: '#C82D3B', textHex: '#FBF7EE' },
  { id: 'dorado', label: 'Dorado', hex: '#E5B34A', textHex: '#0B241C' },
  { id: 'pino', label: 'Pino', hex: '#1B7A54', textHex: '#FBF7EE' },
  { id: 'canela', label: 'Canela', hex: '#A4572E', textHex: '#FBF7EE' },
  { id: 'cobalto', label: 'Azul', hex: '#2B5B84', textHex: '#FBF7EE' },
  { id: 'ciruela', label: 'Ciruela', hex: '#6E355B', textHex: '#FBF7EE' },
];

export const COMIC_QUIPS = {
  legendary: [
    '¡Ni el ponche te detiene!',
    'Memoria de abuela con lentes nuevos.',
    '¡Así sí dan ganas de darte doble tamal!',
    'Jugando como si mañana fuera el recalentado.',
  ],
  good: [
    'Sólido. Todavía no te pega la cena.',
    'Buena ronda, ya te ganaste otro buñuelo.',
    'Nada mal para llevar una copita encima.',
    'Vas firme rumbo a la canasta.',
  ],
  funny: [
    'Se te fue la señal como en la posada.',
    'Culpa oficial del ponche y del ruido del sillón.',
    'Al menos nos hiciste reír, eso cuenta doble.',
    'No te preocupes: en el recalentado te desquitas.',
  ],
};

export function pickQuip(points: number, seed: number): string {
  const pool =
    points >= 1100 ? COMIC_QUIPS.legendary : points >= 500 ? COMIC_QUIPS.good : COMIC_QUIPS.funny;
  return pool[Math.abs(seed) % pool.length];
}
