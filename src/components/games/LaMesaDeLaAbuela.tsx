import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRng } from '../../lib/storage';
import { FESTIVE_ITEMS } from '../../data/gamesCatalog';
import { FestiveGlyph } from '../FestiveGlyphs';
import type { GameComponentProps } from '../../types/tournament';
import { useTurnTimer } from './useTurnTimer';

export const LaMesaDeLaAbuela: React.FC<GameComponentProps> = ({
  seed,
  durationSec,
  difficultyBias,
  isPaused,
  onLiveStats,
  onTimeLeft,
  onFinish,
  playFx,
}) => {
  const rngRef = useRef<() => number>(createRng(seed + 37));
  const statsRef = useRef({
    basePoints: 0,
    streakBonus: 0,
    speedBonus: 0,
    perfectBonus: 0,
    hits: 0,
    mistakes: 0,
    streak: 0,
    maxStreak: 0,
    levelsCleared: 0,
  });
  const finishedRef = useRef(false);
  const timeoutIdsRef = useRef<number[]>([]);
  const roundStartRef = useRef(Date.now());

  const [level, setLevel] = useState(1 + difficultyBias);
  const [gridDim, setGridDim] = useState(4);
  const [targets, setTargets] = useState<number[]>([]);
  const [found, setFound] = useState<number[]>([]);
  const [missedClicks, setMissedClicks] = useState<number[]>([]);
  const [phase, setPhase] = useState<'MEMORIZE' | 'PICK' | 'FEEDBACK'>('MEMORIZE');
  const [banner, setBanner] = useState('Memoriza los platillos iluminados…');
  const [roundMistakes, setRoundMistakes] = useState(0);

  const clearScheduled = useCallback(() => {
    timeoutIdsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutIdsRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timeoutIdsRef.current.push(id);
  }, []);

  const pushLive = useCallback(() => {
    const s = statsRef.current;
    onLiveStats({
      score: s.basePoints + s.streakBonus + s.speedBonus + s.perfectBonus,
      streak: s.streak,
      hits: s.hits,
      mistakes: s.mistakes,
    });
  }, [onLiveStats]);

  const finishTurn = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearScheduled();
    playFx('finish');
    const s = statsRef.current;
    onFinish({
      basePoints: s.basePoints,
      streakBonus: s.streakBonus,
      speedBonus: s.speedBonus,
      perfectBonus: s.perfectBonus,
      hits: s.hits,
      mistakes: s.mistakes,
      maxStreak: s.maxStreak,
      levelsCleared: s.levelsCleared,
    });
  }, [clearScheduled, onFinish, playFx]);

  useTurnTimer({
    durationSec,
    isPaused,
    onTick: onTimeLeft,
    onExpire: finishTurn,
    playTick: () => playFx('tick'),
  });

  const startBoard = useCallback(
    (lvl: number) => {
      clearScheduled();
      const dim = lvl >= 3 ? 5 : 4;
      const total = dim * dim;
      const targetCount = Math.min(dim === 4 ? 8 : 10, 4 + lvl);
      const indices = Array.from({ length: total }, (_, i) => i);
      const rng = rngRef.current;
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
      setGridDim(dim);
      setTargets(indices.slice(0, targetCount));
      setFound([]);
      setMissedClicks([]);
      setRoundMistakes(0);
      setPhase('MEMORIZE');
      setBanner(`Memoriza ${targetCount} lugares iluminados`);
      playFx('note', 2);

      const revealMs = dim === 4 ? 2100 : 2500;
      schedule(() => {
        setPhase('PICK');
        setBanner('¡Toca los que estaban iluminados!');
        roundStartRef.current = Date.now();
      }, revealMs);
    },
    [clearScheduled, playFx, schedule]
  );

  useEffect(() => {
    rngRef.current = createRng(seed + 37);
    startBoard(1 + difficultyBias);
    return () => clearScheduled();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const handleTile = (idx: number) => {
    if (isPaused || phase !== 'PICK' || finishedRef.current) return;
    if (found.includes(idx) || missedClicks.includes(idx)) return;

    const s = statsRef.current;
    if (targets.includes(idx)) {
      const nextFound = [...found, idx];
      setFound(nextFound);
      s.hits += 1;
      s.streak += 1;
      if (s.streak > s.maxStreak) s.maxStreak = s.streak;
      s.basePoints += 85;
      s.streakBonus += Math.min(s.streak - 1, 6) * 20;
      playFx('note', nextFound.length);

      if (nextFound.length === targets.length) {
        const elapsed = (Date.now() - roundStartRef.current) / 1000;
        const speedPts = Math.max(0, Math.round((targets.length * 1.4 - elapsed) * 20));
        s.levelsCleared += 1;
        s.speedBonus += speedPts;
        if (roundMistakes === 0) s.perfectBonus += 180;
        pushLive();
        playFx('level');
        setPhase('FEEDBACK');
        const nextLvl = level + 1;
        setLevel(nextLvl);
        setBanner(roundMistakes === 0 ? '¡Mesa perfecta!' : '¡Bien recuperada!');
        schedule(() => startBoard(nextLvl), 720);
      } else {
        pushLive();
      }
    } else {
      setMissedClicks((prev) => [...prev, idx]);
      setRoundMistakes((m) => m + 1);
      s.mistakes += 1;
      s.streak = 0;
      pushLive();
      playFx('miss');
      if (missedClicks.length + 1 >= 3) {
        setPhase('FEEDBACK');
        const nextLvl = Math.max(1, level - 1);
        setLevel(nextLvl);
        setBanner('Te muestro otra mesa…');
        schedule(() => startBoard(nextLvl), 900);
      }
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-2xl mx-auto gap-5 select-none">
      <div className="flex items-center justify-center gap-3 text-center">
        <span className="text-xl md:text-2xl font-semibold text-[#FBF7EE]">{banner}</span>
        <span className="font-mono-nums text-sm text-[#E5B34A]">
          · {found.length}/{targets.length}
        </span>
      </div>

      <div
        className={`grid gap-3 w-full max-w-[490px] aspect-square p-4 rounded-3xl bg-[#071913]/65 border border-[#245A48] ${
          gridDim === 5 ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        {Array.from({ length: gridDim * gridDim }, (_, idx) => {
          const isTarget = targets.includes(idx);
          const isFound = found.includes(idx);
          const isMiss = missedClicks.includes(idx);
          const showGold = (phase === 'MEMORIZE' && isTarget) || isFound || (phase === 'FEEDBACK' && isTarget);
          const glyphItem = FESTIVE_ITEMS[idx % FESTIVE_ITEMS.length];

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTile(idx)}
              disabled={phase !== 'PICK' || isPaused}
              aria-label={`Casilla ${idx + 1}`}
              className={`rounded-2xl flex items-center justify-center transition-transform duration-150 ${
                isMiss
                  ? 'animate-tile-shake bg-[#C82D3B] text-[#FBF7EE] ring-2 ring-[#F9D8DC]'
                  : showGold
                    ? 'bg-[#FBF7EE] ring-3 ring-[#E5B34A] scale-[1.02] shadow-md'
                    : 'bg-[#113328] hover:bg-[#184436] active:scale-95 border border-[#245A48]'
              }`}
            >
              {showGold ? (
                <FestiveGlyph
                  id={glyphItem.id}
                  className={gridDim === 5 ? 'w-10 h-10' : 'w-12 h-12 sm:w-14 sm:h-14'}
                />
              ) : isMiss ? (
                <span className="text-2xl font-bold">×</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
};
