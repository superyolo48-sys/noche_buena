export type TournamentMode = 'puntos' | 'duelo';

export type GameCategory =
  | 'memoria'
  | 'atencion'
  | 'calculo'
  | 'palabras';

export type GameId =
  | 'luces_del_pino'
  | 'el_arbol_numerado'
  | 'la_mesa_de_la_abuela'
  | 'que_falta_en_la_posada'
  | 'color_traidor'
  | 'caza_el_numero'
  | 'el_intruso_de_la_cena'
  | 'cuenta_la_posada'
  | 'palabra_revuelta';

export type ScreenPhase =
  | 'HOME'
  | 'SETUP'
  | 'ROUND_INTRO'
  | 'TURN_READY'
  | 'PLAYING'
  | 'TURN_RESULT'
  | 'SCOREBOARD'
  | 'BRACKET'
  | 'DUEL_RESULT'
  | 'PODIUM';

export interface Player {
  id: string;
  name: string;
  slug: string;
  accentHex: string;
  initial: string;
}

export interface GameMeta {
  id: GameId;
  order: number;
  category: GameCategory;
  title: string;
  shortTitle: string;
  originalRef: string;
  folderName: string;
  oneLineRule: string;
  durationSec: number;
  colorHex: string;
  accentHex: string;
  tag: string;
}

export interface TurnScoreBreakdown {
  basePoints: number;
  streakBonus: number;
  speedBonus: number;
  perfectBonus: number;
  hits: number;
  mistakes: number;
  maxStreak: number;
  levelsCleared: number;
  multiplier: number;
  totalPoints: number;
}

export interface TurnRecord {
  roundIndex: number;
  gameId: GameId;
  playerId: string;
  score: TurnScoreBreakdown;
  timestamp: number;
  duelMatchId?: string;
}

export interface RoundConfig {
  roundIndex: number;
  gameId: GameId;
  durationSec: number;
  multiplier: number;
}

export interface DuelMatch {
  id: string;
  stageIndex: number; // 0 = earliest round, etc.
  stageLabel: string;
  matchIndex: number;
  gameId: GameId;
  seed: number;
  durationSec: number;
  playerAId: string | null; // null = TBD
  playerBId: string | null; // null = TBD or bye
  isBye: boolean;
  scoreA: TurnScoreBreakdown | null;
  scoreB: TurnScoreBreakdown | null;
  winnerId: string | null;
  loserId: string | null;
  nextMatchId: string | null;
  nextSlot: 'A' | 'B' | null;
  loserNextMatchId?: string | null;
  loserNextSlot?: 'A' | 'B' | null;
  isThirdPlaceMatch?: boolean;
  tiebreakerRound?: number;
}

export interface PrizeConfig {
  first: string;
  second: string;
  third: string;
}

export interface TournamentSettings {
  durationSec: number;
  finalMultiplier: boolean;
  selectedGames: GameId[];
  muted: boolean;
  prizes: PrizeConfig;
}

export interface TournamentState {
  version: number;
  phase: ScreenPhase;
  mode: TournamentMode;
  players: Player[];
  settings: TournamentSettings;
  rounds: RoundConfig[];
  currentRoundIndex: number;
  turnOrder: string[]; // player IDs for current round in Puntos
  currentTurnIndex: number;
  // Totals and history (for Puntos & overall)
  scoresByPlayer: Record<string, number>;
  prevScoresByPlayer: Record<string, number>;
  manualAdjustments: Record<string, number>;
  turnHistory: TurnRecord[];
  lastTurnResult: TurnRecord | null;
  // Duel state
  bracketMatches: DuelMatch[];
  activeMatchId: string | null;
  activeDuelSide: 'A' | 'B';
  // Turn safety
  activeSeed: number;
  wasRefreshedMidTurn: boolean;
  updatedAt: number;
}

export interface GameComponentProps {
  seed: number;
  durationSec: number;
  difficultyBias: number; // 0 = normal, 1 = slightly higher
  isPaused: boolean;
  onLiveStats: (stats: { score: number; streak: number; hits: number; mistakes: number }) => void;
  onTimeLeft: (secondsLeft: number) => void;
  onFinish: (breakdown: Omit<TurnScoreBreakdown, 'multiplier' | 'totalPoints'>) => void;
  playFx: (fx: 'hit' | 'miss' | 'level' | 'tick' | 'finish' | 'note', noteIndex?: number) => void;
}
