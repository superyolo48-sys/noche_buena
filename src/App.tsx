import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BUILTIN_IMAGES,
  GAME_BY_ID,
  GAMES_CATALOG,
  pickQuip,
} from './data/gamesCatalog';
import { festiveAudio } from './lib/audio';
import {
  buildDuelBracket,
  buildRoundConfigs,
  clearSavedState,
  createInitialState,
  getPlayerScoreTotal,
  loadState,
  saveState,
  seededShuffle,
} from './lib/storage';
import type {
  GameId,
  Player,
  TournamentState,
  TurnRecord,
  TurnScoreBreakdown,
} from './types/tournament';
import { DuelBracketView } from './components/DuelBracketView';
import { DuelResultView } from './components/DuelResultView';
import { KahootScoreboard } from './components/KahootScoreboard';
import { McDrawer } from './components/McDrawer';
import { PodiumCeremony } from './components/PodiumCeremony';
import { SetupScreen } from './components/SetupScreen';
import { PlayerAvatar, SmartImage } from './components/SmartMedia';
import { CazaElNumero } from './components/games/CazaElNumero';
import { ColorTraidor } from './components/games/ColorTraidor';
import { CuentaLaPosada } from './components/games/CuentaLaPosada';
import { ElArbolNumerado } from './components/games/ElArbolNumerado';
import { ElIntrusoDeLaCena } from './components/games/ElIntrusoDeLaCena';
import { LaMesaDeLaAbuela } from './components/games/LaMesaDeLaAbuela';
import { LucesDelPino } from './components/games/LucesDelPino';
import { PalabraRevuelta } from './components/games/PalabraRevuelta';
import { QueFaltaEnLaPosada } from './components/games/QueFaltaEnLaPosada';

export function App() {
  const [state, setState] = useState<TournamentState>(() => loadState());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [gameInstanceKey, setGameInstanceKey] = useState(1);
  const [liveStats, setLiveStats] = useState({ score: 0, streak: 0, hits: 0, mistakes: 0 });
  const [timeLeft, setTimeLeft] = useState(state.settings.durationSec);
  const prevStateRef = useRef(state);

  // Sync mute state
  useEffect(() => {
    festiveAudio.setMuted(state.settings.muted);
  }, [state.settings.muted]);

  // Persist every change immediately to localStorage
  useEffect(() => {
    saveState(state);
    prevStateRef.current = state;
  }, [state]);

  // Track fullscreen changes
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Optional local background music matched to phase sequence
  useEffect(() => {
    if (state.phase === 'HOME') {
      festiveAudio.playMusic('/media/00_inicio/musica_intro.mp3', 0.22);
    } else if (state.phase === 'SETUP') {
      festiveAudio.playMusic('/media/01_configuracion/musica_lobby.mp3', 0.2);
    } else if (state.phase === 'ROUND_INTRO') {
      const round = state.rounds[state.currentRoundIndex];
      const match = state.bracketMatches.find((m) => m.id === state.activeMatchId);
      const gId = state.mode === 'duelo' && match ? match.gameId : round?.gameId;
      if (gId) {
        festiveAudio.playMusic(`/media/02_rondas/${GAME_BY_ID[gId].folderName}/intro.mp3`, 0.25);
      }
    } else if (state.phase === 'SCOREBOARD' || state.phase === 'DUEL_RESULT') {
      festiveAudio.playMusic('/media/05_marcador/musica_kahoot.mp3', 0.26);
    } else if (state.phase === 'PLAYING' || state.phase === 'PODIUM') {
      festiveAudio.stopMusic();
    }
  }, [state.phase, state.mode, state.currentRoundIndex, state.activeMatchId, state.rounds, state.bracketMatches]);

  const activeRound = state.rounds[state.currentRoundIndex] ?? state.rounds[0];
  const activeMatch = useMemo(
    () => state.bracketMatches.find((m) => m.id === state.activeMatchId) ?? null,
    [state.bracketMatches, state.activeMatchId]
  );

  const activeGameId: GameId =
    state.mode === 'duelo' && activeMatch
      ? activeMatch.gameId
      : activeRound?.gameId ?? 'luces_del_pino';

  const activeGameMeta = GAME_BY_ID[activeGameId];
  const activeDuration =
    state.mode === 'duelo' && activeMatch
      ? activeMatch.durationSec
      : activeRound?.durationSec ?? state.settings.durationSec;

  const activeMultiplier =
    state.mode === 'duelo' ? 1 : activeRound?.multiplier ?? 1;

  const activePlayer: Player | undefined = useMemo(() => {
    if (state.mode === 'duelo' && activeMatch) {
      const pId = state.activeDuelSide === 'A' ? activeMatch.playerAId : activeMatch.playerBId;
      return state.players.find((p) => p.id === pId);
    }
    const pId = state.turnOrder[state.currentTurnIndex];
    return state.players.find((p) => p.id === pId);
  }, [state.mode, state.turnOrder, state.currentTurnIndex, state.players, activeMatch, state.activeDuelSide]);

  const toggleMute = useCallback(() => {
    festiveAudio.unlock();
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, muted: !prev.settings.muted },
    }));
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const startTournament = useCallback(() => {
    festiveAudio.unlock();
    setState((prev) => {
      const scores: Record<string, number> = {};
      prev.players.forEach((p) => {
        scores[p.id] = 0;
      });
      const baseSeed = Date.now() % 999999;

      if (prev.mode === 'duelo') {
        const bracket = buildDuelBracket(
          prev.players,
          prev.settings.selectedGames,
          prev.settings.durationSec,
          baseSeed
        );
        return {
          ...prev,
          phase: 'BRACKET',
          bracketMatches: bracket,
          activeMatchId: null,
          activeDuelSide: 'A',
          scoresByPlayer: scores,
          prevScoresByPlayer: { ...scores },
          manualAdjustments: {},
          turnHistory: [],
          lastTurnResult: null,
          activeSeed: baseSeed,
          wasRefreshedMidTurn: false,
        };
      }

      const rounds = buildRoundConfigs(
        prev.settings.selectedGames,
        prev.settings.durationSec,
        prev.settings.finalMultiplier
      );
      const order = seededShuffle(
        prev.players.map((p) => p.id),
        baseSeed
      );
      return {
        ...prev,
        phase: 'ROUND_INTRO',
        rounds,
        currentRoundIndex: 0,
        turnOrder: order,
        currentTurnIndex: 0,
        scoresByPlayer: scores,
        prevScoresByPlayer: { ...scores },
        manualAdjustments: {},
        turnHistory: [],
        lastTurnResult: null,
        activeSeed: baseSeed,
        wasRefreshedMidTurn: false,
      };
    });
  }, []);

  const startTurnPlay = useCallback(() => {
    festiveAudio.unlock();
    setIsPaused(false);
    setLiveStats({ score: 0, streak: 0, hits: 0, mistakes: 0 });
    setTimeLeft(activeDuration);
    setGameInstanceKey((k) => k + 1);
    setState((prev) => ({
      ...prev,
      phase: 'PLAYING',
      wasRefreshedMidTurn: false,
    }));
  }, [activeDuration]);

  const repeatCurrentTurn = useCallback(() => {
    festiveAudio.unlock();
    setIsPaused(false);
    setLiveStats({ score: 0, streak: 0, hits: 0, mistakes: 0 });
    setTimeLeft(activeDuration);
    setGameInstanceKey((k) => k + 1);
    setState((prev) => ({
      ...prev,
      phase: 'PLAYING',
      wasRefreshedMidTurn: false,
    }));
  }, [activeDuration]);

  const handleTurnFinish = useCallback(
    (raw: Omit<TurnScoreBreakdown, 'multiplier' | 'totalPoints'>) => {
      const subtotal =
        raw.basePoints + raw.streakBonus + raw.speedBonus + raw.perfectBonus;
      const mult = state.mode === 'duelo' ? 1 : activeMultiplier;
      const totalPoints = Math.round(subtotal * mult);
      const breakdown: TurnScoreBreakdown = {
        ...raw,
        multiplier: mult,
        totalPoints,
      };

      setState((prev) => {
        if (prev.mode === 'duelo') {
          const match = prev.bracketMatches.find((m) => m.id === prev.activeMatchId);
          if (!match) return prev;
          const updatedMatches = prev.bracketMatches.map((m) => {
            if (m.id !== match.id) return m;
            const nextM = { ...m };
            if (prev.activeDuelSide === 'A') {
              nextM.scoreA = breakdown;
            } else {
              nextM.scoreB = breakdown;
              // Resolve winner & advance bracket
              const aPts = nextM.scoreA?.totalPoints ?? 0;
              const bPts = breakdown.totalPoints;
              if (aPts !== bPts) {
                nextM.winnerId = aPts > bPts ? nextM.playerAId : nextM.playerBId;
                nextM.loserId = aPts > bPts ? nextM.playerBId : nextM.playerAId;
              } else {
                nextM.winnerId = null;
                nextM.loserId = null;
              }
            }
            return nextM;
          });

          // Propagate winner/loser to next matches if resolved
          const resolved = updatedMatches.find((m) => m.id === match.id);
          const finalMatches = updatedMatches.map((m) => {
            if (!resolved?.winnerId) return m;
            if (resolved.nextMatchId && m.id === resolved.nextMatchId) {
              return resolved.nextSlot === 'A'
                ? { ...m, playerAId: resolved.winnerId }
                : { ...m, playerBId: resolved.winnerId };
            }
            if (resolved.loserNextMatchId && m.id === resolved.loserNextMatchId && resolved.loserId) {
              return resolved.loserNextSlot === 'A'
                ? { ...m, playerAId: resolved.loserId }
                : { ...m, playerBId: resolved.loserId };
            }
            return m;
          });

          const record: TurnRecord = {
            roundIndex: 0,
            gameId: match.gameId,
            playerId:
              (prev.activeDuelSide === 'A' ? match.playerAId : match.playerBId) ?? '',
            score: breakdown,
            timestamp: Date.now(),
            duelMatchId: match.id,
          };

          return {
            ...prev,
            phase: 'TURN_RESULT',
            bracketMatches: finalMatches,
            turnHistory: [...prev.turnHistory, record],
            lastTurnResult: record,
          };
        }

        // Puntos mode
        const pId = prev.turnOrder[prev.currentTurnIndex];
        const record: TurnRecord = {
          roundIndex: prev.currentRoundIndex,
          gameId: prev.rounds[prev.currentRoundIndex]?.gameId ?? 'luces_del_pino',
          playerId: pId,
          score: breakdown,
          timestamp: Date.now(),
        };
        return {
          ...prev,
          phase: 'TURN_RESULT',
          scoresByPlayer: {
            ...prev.scoresByPlayer,
            [pId]: (prev.scoresByPlayer[pId] ?? 0) + totalPoints,
          },
          turnHistory: [...prev.turnHistory, record],
          lastTurnResult: record,
        };
      });
    },
    [activeMultiplier, state.mode]
  );

  const advanceAfterTurnResult = useCallback(() => {
    setState((prev) => {
      if (prev.mode === 'duelo') {
        if (prev.activeDuelSide === 'A') {
          return {
            ...prev,
            activeDuelSide: 'B',
            phase: 'TURN_READY',
          };
        }
        return {
          ...prev,
          phase: 'DUEL_RESULT',
        };
      }

      // Puntos mode
      const nextTurnIdx = prev.currentTurnIndex + 1;
      if (nextTurnIdx < prev.turnOrder.length) {
        return {
          ...prev,
          currentTurnIndex: nextTurnIdx,
          phase: 'TURN_READY',
        };
      }
      return {
        ...prev,
        phase: 'SCOREBOARD',
      };
    });
  }, []);

  const advanceFromScoreboard = useCallback(() => {
    setState((prev) => {
      const nextRound = prev.currentRoundIndex + 1;
      if (nextRound >= prev.rounds.length) {
        return { ...prev, phase: 'PODIUM' };
      }
      const nextOrder = seededShuffle(
        prev.players.map((p) => p.id),
        prev.activeSeed + nextRound * 37
      );
      return {
        ...prev,
        prevScoresByPlayer: { ...prev.scoresByPlayer },
        currentRoundIndex: nextRound,
        turnOrder: nextOrder,
        currentTurnIndex: 0,
        phase: 'ROUND_INTRO',
      };
    });
  }, []);

  const startDuelMatch = useCallback((matchId: string) => {
    setState((prev) => ({
      ...prev,
      activeMatchId: matchId,
      activeDuelSide: 'A',
      phase: 'ROUND_INTRO',
    }));
  }, []);

  const triggerTiebreaker = useCallback(() => {
    setState((prev) => {
      const match = prev.bracketMatches.find((m) => m.id === prev.activeMatchId);
      if (!match) return prev;
      const gameIds = GAMES_CATALOG.map((g) => g.id);
      const nextGame = gameIds[(gameIds.indexOf(match.gameId) + 1) % gameIds.length];
      const updated = prev.bracketMatches.map((m) =>
        m.id === match.id
          ? {
              ...m,
              gameId: nextGame,
              seed: (m.seed + 7919) >>> 0,
              durationSec: 30,
              scoreA: null,
              scoreB: null,
              winnerId: null,
              loserId: null,
              tiebreakerRound: (m.tiebreakerRound ?? 0) + 1,
            }
          : m
      );
      return {
        ...prev,
        bracketMatches: updated,
        activeDuelSide: 'A',
        phase: 'ROUND_INTRO',
      };
    });
  }, []);

  const handleRestartAll = useCallback(() => {
    clearSavedState();
    setIsPaused(false);
    const fresh = createInitialState();
    setState({ ...fresh, phase: 'SETUP' });
  }, []);

  const handleExportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `memoria_nochebuena_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [state]);

  // Global MC keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setDrawerOpen((v) => !v);
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'm') {
        toggleMute();
        return;
      }
      if (key === 'f') {
        toggleFullscreen();
        return;
      }
      if (key === 'p' && state.phase === 'PLAYING') {
        setIsPaused((p) => !p);
        return;
      }
      if (key === 'r' && state.phase === 'PLAYING') {
        repeatCurrentTurn();
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        if (state.phase === 'ROUND_INTRO') {
          e.preventDefault();
          setState((prev) => ({ ...prev, phase: 'TURN_READY' }));
        } else if (state.phase === 'TURN_READY') {
          e.preventDefault();
          startTurnPlay();
        } else if (state.phase === 'TURN_RESULT') {
          e.preventDefault();
          advanceAfterTurnResult();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    state.phase,
    toggleMute,
    toggleFullscreen,
    repeatCurrentTurn,
    startTurnPlay,
    advanceAfterTurnResult,
  ]);

  const currentBgSrc =
    state.phase === 'HOME'
      ? '/media/00_inicio/portada.jpg'
      : state.phase === 'PODIUM'
        ? '/media/06_podio/fondo.jpg'
        : `/media/02_rondas/${activeGameMeta.folderName}/fondo.jpg`;

  const currentBgFallback =
    state.phase === 'HOME'
      ? BUILTIN_IMAGES.heroBackdrop
      : state.phase === 'PODIUM'
        ? BUILTIN_IMAGES.podiumBackdrop
        : BUILTIN_IMAGES.roundBackdrop;

  const renderActiveGame = () => {
    const seed =
      state.mode === 'duelo' && activeMatch
        ? activeMatch.seed
        : state.activeSeed + state.currentRoundIndex * 499 + state.currentTurnIndex * 17;

    const gameKey = `${activeGameId}_${gameInstanceKey}_${seed}`;
    const commonProps = {
      seed,
      durationSec: activeDuration,
      difficultyBias: state.mode === 'puntos' && state.currentRoundIndex >= 4 ? 1 : 0,
      isPaused,
      onLiveStats: setLiveStats,
      onTimeLeft: setTimeLeft,
      onFinish: handleTurnFinish,
      playFx: (fx: 'hit' | 'miss' | 'level' | 'tick' | 'finish' | 'note', noteIndex?: number) =>
        festiveAudio.playFx(fx, noteIndex),
    };

    switch (activeGameId) {
      case 'color_traidor':
        return <ColorTraidor key={gameKey} {...commonProps} />;
      case 'caza_el_numero':
        return <CazaElNumero key={gameKey} {...commonProps} />;
      case 'el_intruso_de_la_cena':
        return <ElIntrusoDeLaCena key={gameKey} {...commonProps} />;
      case 'cuenta_la_posada':
        return <CuentaLaPosada key={gameKey} {...commonProps} />;
      case 'palabra_revuelta':
        return <PalabraRevuelta key={gameKey} {...commonProps} />;
      case 'luces_del_pino':
        return <LucesDelPino key={gameKey} {...commonProps} />;
      case 'el_arbol_numerado':
        return <ElArbolNumerado key={gameKey} {...commonProps} />;
      case 'la_mesa_de_la_abuela':
        return <LaMesaDeLaAbuela key={gameKey} {...commonProps} />;
      case 'que_falta_en_la_posada':
        return <QueFaltaEnLaPosada key={gameKey} {...commonProps} />;
    }
  };

  const hasSavedProgress =
    state.turnHistory.length > 0 ||
    state.phase === 'ROUND_INTRO' ||
    state.phase === 'TURN_READY' ||
    state.phase === 'SCOREBOARD' ||
    state.phase === 'BRACKET';

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden flex flex-col bg-[#0B241C] text-[#FBF7EE]">
      {/* Ambient Backdrop Layer */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <SmartImage
          primarySrc={currentBgSrc}
          fallbackSrc={currentBgFallback}
          alt=""
          className="w-full h-full object-cover opacity-50 transition-opacity duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B241C]/80 via-[#0B241C]/72 to-[#071913]/92" />
      </div>

      {/* Clean Minimal Top Bar */}
      <header className="relative z-20 flex items-center justify-between gap-6 px-5 sm:px-8 py-4 border-b border-[#245A48]/50">
        <button
          type="button"
          onClick={() => setState((prev) => ({ ...prev, phase: 'HOME' }))}
          className="font-display font-bold text-lg sm:text-xl tracking-tight text-[#FBF7EE] whitespace-nowrap shrink-0 hover:text-[#F4CB6E] transition-colors"
        >
          Memoria en Nochebuena
        </button>

        <div className="hidden md:flex items-center gap-3 text-sm text-[#C9C0AE] whitespace-nowrap">
          {state.phase !== 'HOME' && state.phase !== 'SETUP' ? (
            <>
              <span>{state.mode === 'duelo' ? 'Modo Duelo' : 'Modo Puntos'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {state.mode === 'duelo' && activeMatch
                  ? activeMatch.stageLabel
                  : `Ronda ${state.currentRoundIndex + 1} de ${state.rounds.length}`}
              </span>
            </>
          ) : (
            <span>Torneo familiar navideño</span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={state.settings.muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="p-2.5 rounded-xl bg-[#113328]/80 hover:bg-[#184436] border border-[#245A48] text-[#FBF7EE]"
          >
            {state.settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Pantalla completa"
            className="p-2.5 rounded-xl bg-[#113328]/80 hover:bg-[#184436] border border-[#245A48] text-[#FBF7EE]"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="py-2 px-3.5 rounded-xl bg-[#113328]/80 hover:bg-[#184436] border border-[#245A48] text-xs font-semibold text-[#FBF7EE] flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#E5B34A]" />
            Guía MC
          </button>
        </div>
      </header>

      {/* Main Stage */}
      <main className="relative z-10 flex-1 flex flex-col justify-center px-5 sm:px-8 py-8 sm:py-10">
        {/* HOME */}
        {state.phase === 'HOME' && (
          <div className="w-full max-w-4xl mx-auto flex flex-col items-center text-center gap-7 animate-pop-in">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-2 border-[#E5B34A]/65 shadow-2xl">
              <SmartImage
                primarySrc="/media/00_inicio/emblema.jpg"
                fallbackSrc={BUILTIN_IMAGES.emblemNochebuena}
                alt="Flor de nochebuena"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-col gap-3">
              <p className="text-sm sm:text-base text-[#E5B34A] font-medium">
                {state.players.length} invitados · {GAMES_CATALOG.length} juegos en 4 categorías · Sin vidas
              </p>
              <h1 className="font-display text-5xl sm:text-7xl font-bold leading-[1.06] text-[#FBF7EE]">
                Memoria en Nochebuena
              </h1>
              <p className="text-lg sm:text-xl text-[#D8CFC0] max-w-2xl mx-auto leading-relaxed">
                Atención, cálculo, palabras y memoria. Filtra las categorías antes de empezar y proyecta desde una sola laptop.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => {
                  festiveAudio.unlock();
                  setState((prev) => ({ ...prev, phase: 'SETUP' }));
                }}
                className="py-4 px-9 rounded-2xl bg-[#E5B34A] hover:bg-[#F4CB6E] text-[#0B241C] font-bold text-xl flex items-center gap-2.5 shadow-xl transition-transform active:scale-95 whitespace-nowrap"
              >
                Configurar torneo
                <ArrowRight className="w-5 h-5" />
              </button>

              {hasSavedProgress && (
                <button
                  type="button"
                  onClick={() => {
                    festiveAudio.unlock();
                    setState((prev) => ({
                      ...prev,
                      phase: prev.mode === 'duelo' ? 'BRACKET' : 'ROUND_INTRO',
                    }));
                  }}
                  className="py-4 px-7 rounded-2xl bg-[#113328]/90 hover:bg-[#184436] border border-[#E5B34A]/60 text-[#FBF7EE] font-semibold text-lg whitespace-nowrap"
                >
                  Retomar partida guardada
                </button>
              )}
            </div>
          </div>
        )}

        {/* SETUP */}
        {state.phase === 'SETUP' && (
          <SetupScreen
            mode={state.mode}
            players={state.players}
            settings={state.settings}
            onChangeMode={(mode) => setState((prev) => ({ ...prev, mode }))}
            onChangePlayers={(players) => setState((prev) => ({ ...prev, players }))}
            onChangeSettings={(settings) => setState((prev) => ({ ...prev, settings }))}
            onStartTournament={startTournament}
          />
        )}

        {/* ROUND INTRO */}
        {state.phase === 'ROUND_INTRO' && (
          <div className="w-full max-w-3xl mx-auto flex flex-col items-center text-center gap-7 animate-pop-in">
            <p className="text-base text-[#E5B34A] font-medium">
              {state.mode === 'duelo' && activeMatch
                ? `${activeMatch.stageLabel} · Duelo 1 vs 1`
                : `Ronda ${state.currentRoundIndex + 1} de ${state.rounds.length} · ${activeDuration} segundos`}
              {activeMultiplier > 1 ? ` · Bono final ×${activeMultiplier}` : ''}
            </p>
            <h2 className="font-display text-5xl sm:text-6xl font-bold text-[#FBF7EE]">
              {activeGameMeta.title}
            </h2>
            <p className="text-2xl sm:text-3xl text-[#F0E8D7] font-medium leading-snug max-w-2xl">
              {activeGameMeta.oneLineRule}
            </p>
            <p className="text-sm text-[#C9C0AE]">
              Inspirado en {activeGameMeta.originalRef}
            </p>

            {state.mode === 'duelo' && activeMatch && (
              <div className="flex items-center justify-center gap-6 py-3 px-7 rounded-2xl bg-[#113328]/85 border border-[#245A48] text-xl font-bold">
                <span>{state.players.find((p) => p.id === activeMatch.playerAId)?.name}</span>
                <span className="text-[#E5B34A] font-display">vs</span>
                <span>{state.players.find((p) => p.id === activeMatch.playerBId)?.name}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, phase: 'TURN_READY' }))}
              className="py-4 px-10 rounded-2xl bg-[#E5B34A] hover:bg-[#F4CB6E] text-[#0B241C] font-bold text-2xl flex items-center gap-3 shadow-xl transition-transform active:scale-95 whitespace-nowrap"
            >
              Llamar al primer turno
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        )}

        {/* TURN READY */}
        {state.phase === 'TURN_READY' && activePlayer && (
          <div className="w-full max-w-3xl mx-auto flex flex-col items-center text-center gap-6 animate-pop-in">
            {state.wasRefreshedMidTurn && (
              <div className="px-5 py-2.5 rounded-2xl bg-[#E5B34A]/20 border border-[#E5B34A] text-sm text-[#F4CB6E]">
                Se recargó la página: el turno se pausó de forma segura para repetirlo limpio.
              </div>
            )}

            <p className="text-base text-[#E5B34A] font-medium">
              {activeGameMeta.title} ·{' '}
              {state.mode === 'duelo' && activeMatch
                ? `Turno ${state.activeDuelSide === 'A' ? '1' : '2'} de 2`
                : `Turno ${state.currentTurnIndex + 1} de ${state.turnOrder.length}`}
            </p>

            <PlayerAvatar
              player={activePlayer}
              sizeClass="w-28 h-28 sm:w-32 sm:h-32"
              textClass="text-5xl"
              className="ring-4 ring-[#E5B34A]"
            />

            <div>
              <p className="text-lg text-[#C9C0AE]">Pasa al frente</p>
              <h2 className="font-display text-5xl sm:text-7xl font-bold text-[#FBF7EE] mt-1">
                {activePlayer.name}
              </h2>
            </div>

            <p className="text-lg sm:text-xl text-[#F0E8D7] max-w-xl">
              {activeGameMeta.oneLineRule}
            </p>

            <button
              type="button"
              onClick={startTurnPlay}
              className="py-5 px-12 rounded-2xl bg-[#E5B34A] hover:bg-[#F4CB6E] text-[#0B241C] font-bold text-2xl shadow-xl transition-transform active:scale-95 whitespace-nowrap"
            >
              ¡Empezar ({activeDuration} s)!
            </button>

            <p className="text-xs text-[#C9C0AE]">También puedes presionar Espacio o Enter</p>
          </div>
        )}

        {/* PLAYING */}
        {state.phase === 'PLAYING' && activePlayer && (
          <div className="w-full max-w-5xl mx-auto flex flex-col gap-6">
            {/* Clean compact game HUD */}
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 rounded-2xl bg-[#071913]/80 border border-[#245A48]">
              <div className="flex items-center gap-3 min-w-0">
                <PlayerAvatar player={activePlayer} sizeClass="w-10 h-10" textClass="text-base" />
                <div className="min-w-0">
                  <div className="font-bold text-lg text-[#FBF7EE] truncate">
                    {activePlayer.name}
                  </div>
                  <div className="text-xs text-[#C9C0AE] truncate">
                    {activeGameMeta.title}
                    {liveStats.streak >= 2 ? ` · Racha ×${liveStats.streak}` : ''}
                  </div>
                </div>
              </div>

              <div
                className={`font-mono-nums font-bold text-4xl sm:text-5xl transition-colors ${
                  timeLeft <= 5 ? 'text-[#C82D3B] animate-lantern' : 'text-[#F4CB6E]'
                }`}
                aria-label={`Segundos restantes: ${Math.ceil(timeLeft)}`}
              >
                {Math.ceil(timeLeft)} s
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="font-mono-nums font-bold text-2xl text-[#FBF7EE]">
                    {liveStats.score.toLocaleString('es-MX')}
                  </div>
                  <div className="text-xs text-[#2EB67D]">
                    {liveStats.hits} aciertos
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? 'Reanudar' : 'Pausar'}
                  className="p-2.5 rounded-xl bg-[#113328] hover:bg-[#184436] border border-[#245A48] text-[#FBF7EE]"
                >
                  {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
                </button>
                <button
                  type="button"
                  onClick={repeatCurrentTurn}
                  aria-label="Reiniciar turno"
                  className="p-2.5 rounded-xl bg-[#113328] hover:bg-[#184436] border border-[#245A48] text-[#FBF7EE]"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
            </div>

            {isPaused && (
              <div className="py-24 rounded-3xl bg-[#071913]/90 border border-[#E5B34A]/50 flex flex-col items-center justify-center gap-5">
                <h3 className="font-display text-4xl font-bold text-[#FBF7EE]">
                  Turno en pausa
                </h3>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsPaused(false)}
                    className="py-3.5 px-7 rounded-2xl bg-[#E5B34A] text-[#0B241C] font-bold text-lg"
                  >
                    Reanudar
                  </button>
                  <button
                    type="button"
                    onClick={repeatCurrentTurn}
                    className="py-3.5 px-7 rounded-2xl bg-[#113328] border border-[#245A48] text-[#FBF7EE] font-semibold text-lg"
                  >
                    Empezar de cero
                  </button>
                </div>
              </div>
            )}
            <div className={isPaused ? 'hidden' : 'block'}>
              {renderActiveGame()}
            </div>
          </div>
        )}

        {/* TURN RESULT */}
        {state.phase === 'TURN_RESULT' && state.lastTurnResult && activePlayer && (
          <div className="w-full max-w-2xl mx-auto flex flex-col items-center text-center gap-6 animate-pop-in">
            <PlayerAvatar
              player={activePlayer}
              sizeClass="w-24 h-24"
              textClass="text-4xl"
              className="ring-4 ring-[#E5B34A]"
            />

            <div>
              <p className="text-sm text-[#E5B34A] font-medium">
                {activePlayer.name} · {activeGameMeta.title}
              </p>
              <div className="font-mono-nums font-bold text-6xl sm:text-7xl text-[#F4CB6E] mt-2">
                +{state.lastTurnResult.score.totalPoints.toLocaleString('es-MX')}
              </div>
              <p className="text-xl text-[#F0E8D7] mt-2 font-medium">
                {pickQuip(state.lastTurnResult.score.totalPoints, state.lastTurnResult.timestamp)}
              </p>
            </div>

            <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              {[
                ['Aciertos', `${state.lastTurnResult.score.hits}`],
                ['Bono racha', `+${state.lastTurnResult.score.streakBonus}`],
                ['Rapidez', `+${state.lastTurnResult.score.speedBonus}`],
                ['Perfecto', `+${state.lastTurnResult.score.perfectBonus}`],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="p-3.5 rounded-2xl bg-[#113328]/85 border border-[#245A48]"
                >
                  <div className="font-mono-nums text-2xl font-bold text-[#FBF7EE]">{value}</div>
                  <div className="text-xs text-[#C9C0AE] mt-0.5">{label}</div>
                </div>
              ))}
            </div>

            {state.mode === 'puntos' && (
              <p className="text-sm text-[#C9C0AE]">
                Total acumulado:{' '}
                <span className="font-mono-nums font-bold text-[#FBF7EE]">
                  {getPlayerScoreTotal(state, activePlayer.id).toLocaleString('es-MX')} pts
                </span>
              </p>
            )}

            <button
              type="button"
              onClick={advanceAfterTurnResult}
              className="py-4 px-10 rounded-2xl bg-[#E5B34A] hover:bg-[#F4CB6E] text-[#0B241C] font-bold text-xl flex items-center gap-2.5 shadow-xl transition-transform active:scale-95 whitespace-nowrap"
            >
              {state.mode === 'duelo'
                ? state.activeDuelSide === 'A'
                  ? 'Siguiente rival'
                  : 'Ver resultado del duelo'
                : state.currentTurnIndex + 1 < state.turnOrder.length
                  ? 'Siguiente jugador'
                  : 'Ver marcador de la ronda'}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* SCOREBOARD (Puntos) */}
        {state.phase === 'SCOREBOARD' && (
          <KahootScoreboard
            state={state}
            isFinalRound={state.currentRoundIndex + 1 >= state.rounds.length}
            onNext={advanceFromScoreboard}
            playReveal={() => festiveAudio.playFx('reveal')}
          />
        )}

        {/* BRACKET (Duelo) */}
        {state.phase === 'BRACKET' && (
          <DuelBracketView
            state={state}
            onStartMatch={startDuelMatch}
            onOpenPodium={() => setState((prev) => ({ ...prev, phase: 'PODIUM' }))}
          />
        )}

        {/* DUEL RESULT */}
        {state.phase === 'DUEL_RESULT' && activeMatch && (() => {
          const pA = state.players.find((p) => p.id === activeMatch.playerAId);
          const pB = state.players.find((p) => p.id === activeMatch.playerBId);
          if (!pA || !pB) return null;
          return (
            <DuelResultView
              match={activeMatch}
              playerA={pA}
              playerB={pB}
              onContinue={() => setState((prev) => ({ ...prev, phase: 'BRACKET', activeMatchId: null }))}
              onTiebreaker={triggerTiebreaker}
              playFx={(fx) => festiveAudio.playFx(fx)}
            />
          );
        })()}

        {/* PODIUM CEREMONY */}
        {state.phase === 'PODIUM' && (
          <PodiumCeremony
            state={state}
            onRestart={handleRestartAll}
            onExportJson={handleExportJson}
            playFx={(fx) => festiveAudio.playFx(fx)}
          />
        )}
      </main>

      {/* MC Drawer */}
      <McDrawer
        open={drawerOpen}
        state={state}
        onClose={() => setDrawerOpen(false)}
        onAdjustScore={(playerId, delta) =>
          setState((prev) => ({
            ...prev,
            manualAdjustments: {
              ...prev.manualAdjustments,
              [playerId]: (prev.manualAdjustments[playerId] ?? 0) + delta,
            },
          }))
        }
        onSkipToScoreboard={() => setState((prev) => ({ ...prev, phase: 'SCOREBOARD' }))}
        onOpenPodium={() => setState((prev) => ({ ...prev, phase: 'PODIUM' }))}
        onRestartTournament={handleRestartAll}
      />
    </div>
  );
}

export default App;
