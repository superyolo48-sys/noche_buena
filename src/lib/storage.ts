import {
  DEFAULT_MIXED_GAMES,
  DEFAULT_PLAYER_NAMES,
  DEFAULT_PRIZES,
  GAME_BY_ID,
  GAMES_CATALOG,
  PLAYER_ACCENTS,
} from '../data/gamesCatalog';
import type {
  DuelMatch,
  GameId,
  Player,
  RoundConfig,
  TournamentState,
} from '../types/tournament';

const STORAGE_KEY = 'memoria_nochebuena_state_v1';

// Deterministic seeded PRNG for fair 1v1 duels
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(arr: T[], seed: number): T[] {
  const rng = createRng(seed);
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function makeSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || 'jugador';
}

export function makePlayer(name: string, index: number): Player {
  const clean = name.trim() || `Jugador ${index + 1}`;
  const firstLetter = clean
    .replace(/^(tía|tío|tia|tio|don|doña|dona)\s+/i, '')
    .trim()
    .charAt(0)
    .toUpperCase() || clean.charAt(0).toUpperCase();
  return {
    id: `p_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
    name: clean,
    slug: makeSlug(clean),
    accentHex: PLAYER_ACCENTS[index % PLAYER_ACCENTS.length],
    initial: firstLetter,
  };
}

export function makeDefaultPlayers(): Player[] {
  return DEFAULT_PLAYER_NAMES.map((name, idx) => makePlayer(name, idx));
}

export function buildRoundConfigs(
  selectedGames: GameId[],
  durationSec: number,
  finalMultiplier: boolean
): RoundConfig[] {
  const games = selectedGames.length > 0 ? selectedGames : GAMES_CATALOG.map((g) => g.id);
  return games.map((gameId, idx) => ({
    roundIndex: idx,
    gameId,
    durationSec,
    multiplier: finalMultiplier && games.length > 1 && idx === games.length - 1 ? 1.25 : 1,
  }));
}

function getStageLabel(totalStages: number, stageIndex: number): string {
  const remaining = totalStages - stageIndex;
  if (remaining === 1) return 'Gran Final';
  if (remaining === 2) return 'Semifinales';
  if (remaining === 3) return 'Cuartos';
  if (remaining === 4) return 'Octavos';
  return `Ronda ${stageIndex + 1}`;
}

export function buildDuelBracket(
  players: Player[],
  gamePool: GameId[],
  durationSec: number,
  baseSeed: number
): DuelMatch[] {
  const shuffled = seededShuffle(players, baseSeed);
  const count = shuffled.length;
  if (count < 2) return [];

  let bracketSize = 2;
  while (bracketSize < count) bracketSize *= 2;
  const totalStages = Math.log2(bracketSize);
  const pool = gamePool.length > 0 ? gamePool : GAMES_CATALOG.map((g) => g.id);

  // Create matches stage by stage from final down to stage 0
  const matchesByStage: DuelMatch[][] = [];
  for (let s = 0; s < totalStages; s++) {
    const matchCount = bracketSize / Math.pow(2, s + 1);
    const stageMatches: DuelMatch[] = [];
    for (let m = 0; m < matchCount; m++) {
      const gameId = pool[(s + m) % pool.length];
      stageMatches.push({
        id: `m_${s}_${m}`,
        stageIndex: s,
        stageLabel: getStageLabel(totalStages, s),
        matchIndex: m,
        gameId,
        seed: (baseSeed + s * 1009 + m * 131) >>> 0,
        durationSec: Math.min(35, Math.max(30, durationSec)),
        playerAId: null,
        playerBId: null,
        isBye: false,
        scoreA: null,
        scoreB: null,
        winnerId: null,
        loserId: null,
        nextMatchId: s + 1 < totalStages ? `m_${s + 1}_${Math.floor(m / 2)}` : null,
        nextSlot: s + 1 < totalStages ? (m % 2 === 0 ? 'A' : 'B') : null,
      });
    }
    matchesByStage.push(stageMatches);
  }

  // Distribute players into stage 0 using standard pairing so byes are spread fairly
  const firstStageCount = matchesByStage[0].length;
  const slots: (string | null)[] = new Array(firstStageCount * 2).fill(null);
  // First fill A slots so every match gets at least one player
  for (let i = 0; i < firstStageCount; i++) {
    slots[i * 2] = shuffled[i]?.id ?? null;
  }
  // Then fill B slots with remaining players
  for (let i = firstStageCount; i < count; i++) {
    slots[(i - firstStageCount) * 2 + 1] = shuffled[i]?.id ?? null;
  }

  const allMatches = matchesByStage.flat();
  const findMatch = (id: string | null) => allMatches.find((m) => m.id === id);

  for (let m = 0; m < firstStageCount; m++) {
    const match = matchesByStage[0][m];
    match.playerAId = slots[m * 2];
    match.playerBId = slots[m * 2 + 1];
    if (match.playerAId && !match.playerBId) {
      match.isBye = true;
      match.winnerId = match.playerAId;
      const next = findMatch(match.nextMatchId);
      if (next && match.nextSlot) {
        if (match.nextSlot === 'A') next.playerAId = match.winnerId;
        else next.playerBId = match.winnerId;
      }
    }
  }

  // Add 3rd place match when >= 4 players
  if (count >= 4 && totalStages >= 2) {
    const semis = matchesByStage[totalStages - 2];
    const thirdMatch: DuelMatch = {
      id: 'm_third_place',
      stageIndex: totalStages - 1,
      stageLabel: '3.er Lugar',
      matchIndex: 1,
      gameId: pool[(totalStages + 2) % pool.length],
      seed: (baseSeed + 99991) >>> 0,
      durationSec: Math.min(35, Math.max(30, durationSec)),
      playerAId: null,
      playerBId: null,
      isBye: false,
      scoreA: null,
      scoreB: null,
      winnerId: null,
      loserId: null,
      nextMatchId: null,
      nextSlot: null,
      isThirdPlaceMatch: true,
    };
    semis.forEach((semi, idx) => {
      semi.loserNextMatchId = thirdMatch.id;
      semi.loserNextSlot = idx === 0 ? 'A' : 'B';
    });
    allMatches.push(thirdMatch);
  }

  return allMatches;
}

export function getNextPlayableDuelMatch(matches: DuelMatch[]): DuelMatch | null {
  // Play earliest stages first; 3rd place match right before Final so Final closes the night!
  const sorted = [...matches].sort((a, b) => {
    if (a.stageIndex !== b.stageIndex) return a.stageIndex - b.stageIndex;
    const aIsFinal = !a.nextMatchId && !a.isThirdPlaceMatch;
    const bIsFinal = !b.nextMatchId && !b.isThirdPlaceMatch;
    if (aIsFinal !== bIsFinal) return aIsFinal ? 1 : -1;
    if (a.isThirdPlaceMatch !== b.isThirdPlaceMatch) return a.isThirdPlaceMatch ? -1 : 1;
    return a.matchIndex - b.matchIndex;
  });

  return (
    sorted.find(
      (m) => !m.isBye && !m.winnerId && m.playerAId !== null && m.playerBId !== null
    ) ?? null
  );
}

export function createInitialState(): TournamentState {
  const players = makeDefaultPlayers();
  const scores: Record<string, number> = {};
  players.forEach((p) => {
    scores[p.id] = 0;
  });
  const selectedGames = [...DEFAULT_MIXED_GAMES];

  return {
    version: 1,
    phase: 'HOME',
    mode: 'puntos',
    players,
    settings: {
      durationSec: 38,
      finalMultiplier: true,
      selectedGames,
      muted: false,
      prizes: { ...DEFAULT_PRIZES },
    },
    rounds: buildRoundConfigs(selectedGames, 38, true),
    currentRoundIndex: 0,
    turnOrder: players.map((p) => p.id),
    currentTurnIndex: 0,
    scoresByPlayer: scores,
    prevScoresByPlayer: { ...scores },
    manualAdjustments: {},
    turnHistory: [],
    lastTurnResult: null,
    bracketMatches: [],
    activeMatchId: null,
    activeDuelSide: 'A',
    activeSeed: Date.now() % 999999,
    wasRefreshedMidTurn: false,
    updatedAt: Date.now(),
  };
}

export function loadState(): TournamentState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as TournamentState;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.players) || parsed.players.length < 2) {
      return createInitialState();
    }
    const validSelected = (parsed.settings?.selectedGames ?? []).filter((id) => Boolean(GAME_BY_ID[id]));
    const safeSelected = validSelected.length > 0 ? validSelected : [...DEFAULT_MIXED_GAMES];
    const safeSettings = {
      ...parsed.settings,
      selectedGames: safeSelected,
    };
    const safeRounds = (parsed.rounds ?? []).map((r, i) =>
      GAME_BY_ID[r.gameId] ? r : { ...r, gameId: safeSelected[i % safeSelected.length] }
    );
    const safeMatches = (parsed.bracketMatches ?? []).map((m, i) =>
      GAME_BY_ID[m.gameId] ? m : { ...m, gameId: safeSelected[i % safeSelected.length] }
    );
    const safeState: TournamentState = {
      ...parsed,
      settings: safeSettings,
      rounds: safeRounds.length > 0 ? safeRounds : buildRoundConfigs(safeSelected, safeSettings.durationSec ?? 38, Boolean(safeSettings.finalMultiplier)),
      bracketMatches: safeMatches,
    };
    // If user accidentally refreshed mid-turn, safely return to TURN_READY with alert flag
    if (safeState.phase === 'PLAYING') {
      return {
        ...safeState,
        phase: 'TURN_READY',
        wasRefreshedMidTurn: true,
      };
    }
    return safeState;
  } catch {
    return createInitialState();
  }
}

export function saveState(state: TournamentState): void {
  try {
    const toSave = { ...state, updatedAt: Date.now() };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch {
    // Ignore quota errors
  }
}

export function clearSavedState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function getPlayerScoreTotal(
  state: TournamentState,
  playerId: string
): number {
  return (state.scoresByPlayer[playerId] ?? 0) + (state.manualAdjustments[playerId] ?? 0);
}

export function getRankedPlayers(state: TournamentState): Array<{
  player: Player;
  score: number;
  prevScore: number;
  rank: number;
  prevRank: number;
  delta: number;
}> {
  const prevSorted = [...state.players].sort((a, b) => {
    const diff =
      (state.prevScoresByPlayer[b.id] ?? 0) +
      (state.manualAdjustments[b.id] ?? 0) -
      ((state.prevScoresByPlayer[a.id] ?? 0) + (state.manualAdjustments[a.id] ?? 0));
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name, 'es');
  });
  const prevRankMap: Record<string, number> = {};
  prevSorted.forEach((p, idx) => {
    prevRankMap[p.id] = idx + 1;
  });

  const currSorted = [...state.players].sort((a, b) => {
    const diff = getPlayerScoreTotal(state, b.id) - getPlayerScoreTotal(state, a.id);
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name, 'es');
  });

  return currSorted.map((player, idx) => {
    const rank = idx + 1;
    const prevRank = prevRankMap[player.id] ?? rank;
    return {
      player,
      score: getPlayerScoreTotal(state, player.id),
      prevScore:
        (state.prevScoresByPlayer[player.id] ?? 0) + (state.manualAdjustments[player.id] ?? 0),
      rank,
      prevRank,
      delta: prevRank - rank, // positive = climbed up!
    };
  });
}

export function getDuelPodium(state: TournamentState): {
  first: Player | null;
  second: Player | null;
  third: Player | null;
} {
  const byId = (id: string | null | undefined) =>
    state.players.find((p) => p.id === id) ?? null;

  const finalMatch = state.bracketMatches.find(
    (m) => !m.nextMatchId && !m.isThirdPlaceMatch
  );
  const thirdMatch = state.bracketMatches.find((m) => m.isThirdPlaceMatch);

  const first = byId(finalMatch?.winnerId);
  const second = byId(finalMatch?.loserId);
  let third = byId(thirdMatch?.winnerId);

  if (!third && state.players.length >= 3 && !thirdMatch) {
    // Fallback: semifinal loser with highest score
    const semiLosers = state.bracketMatches
      .filter((m) => m.nextMatchId === finalMatch?.id && m.loserId)
      .map((m) => ({
        id: m.loserId!,
        pts: m.loserId === m.playerAId ? m.scoreA?.totalPoints ?? 0 : m.scoreB?.totalPoints ?? 0,
      }))
      .sort((a, b) => b.pts - a.pts);
    if (semiLosers[0]) third = byId(semiLosers[0].id);
  }

  return { first, second, third };
}
