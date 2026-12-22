import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FESTIVE_ITEMS, type FestiveItem } from '../../data/gamesCatalog';
import { createRng } from '../../lib/storage';
import type { GameComponentProps } from '../../types/tournament';
import { FestiveGlyph } from '../FestiveGlyphs';
import { useTurnTimer } from './useTurnTimer';

interface RoundPuzzle {
  dim: number;
  baseItem: FestiveItem;
  oddItem: FestiveItem;
  oddIndex: number;
  twist: 'item' | 'rotate' | 'hue' | 'flipX' | 'scale';
}

const SYMMETRIC_GLYPHS = new Set(['estrella', 'esfera', 'corona']);
const MIRROR_SAFE_GLYPHS = new Set(['bota', 'bunuelo', 'ponche', 'baston']);

export const ElIntrusoDeLaCena: React.FC<GameComponentProps> = ({
  seed,
  durationSec,
  difficultyBias,
  isPaused,
  onLiveStats,
  onTimeLeft,
  onFinish,
  playFx,
}) => {
  const rngRef = useRef<() => number>(createRng(seed + 137));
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
  const shownAtRef = useRef(Date.now());
  const timeoutRef = useRef<number | null>(null);

  const [puzzle, setPuzzle] = useState<RoundPuzzle | null>(null);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [foundFlash, setFoundFlash] = useState(false);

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
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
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
  }, [onFinish, playFx]);

  useTurnTimer({
    durationSec,
    isPaused,
    onTick: onTimeLeft,
    onExpire: finishTurn,
    playTick: () => playFx('tick'),
  });

  const buildPuzzle = useCallback(
    (hitsCount: number) => {
      const rng = rngRef.current;
      const lvl = hitsCount + difficultyBias * 2;
      // Smooth progression up to 7x7 maximum
      const dim = lvl >= 11 ? 7 : lvl >= 7 ? 6 : lvl >= 3 ? 5 : 4;
      const total = dim * dim;
      const baseItem = FESTIVE_ITEMS[Math.floor(rng() * FESTIVE_ITEMS.length)];
      const others = FESTIVE_ITEMS.filter((i) => i.id !== baseItem.id);
      const oddItem = others[Math.floor(rng() * others.length)];
      const oddIndex = Math.floor(rng() * total);

      // Middle-ground visual twists matched to each figure's silhouette
      const allowOrient = !SYMMETRIC_GLYPHS.has(baseItem.id);
      const allowMirror = MIRROR_SAFE_GLYPHS.has(baseItem.id);
      const pool: RoundPuzzle['twist'][] = ['hue', 'scale'];
      if (allowOrient) pool.push('rotate', 'rotate');
      if (allowMirror) pool.push('flipX');
      if (lvl < 5) pool.push('item');
      const twist = pool[Math.floor(rng() * pool.length)];

      setPuzzle({ dim, baseItem, oddItem, oddIndex, twist });
      setWrongIdx(null);
      setFoundFlash(false);
      shownAtRef.current = Date.now();
    },
    [difficultyBias]
  );

  useEffect(() => {
    rngRef.current = createRng(seed + 137);
    buildPuzzle(0);
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, [buildPuzzle, seed]);

  const handlePick = (idx: number) => {
    if (isPaused || !puzzle || foundFlash || finishedRef.current) return;
    const s = statsRef.current;

    if (idx === puzzle.oddIndex) {
      s.hits += 1;
      s.streak += 1;
      if (s.streak > s.maxStreak) s.maxStreak = s.streak;
      const elapsed = (Date.now() - shownAtRef.current) / 1000;
      const speedPts = Math.max(0, Math.round((5.0 - elapsed) * 26));
      s.basePoints +=
        puzzle.dim === 7 ? 185 : puzzle.dim === 6 ? 160 : puzzle.dim === 5 ? 140 : 125;
      s.streakBonus += Math.min(s.streak - 1, 6) * 25;
      s.speedBonus += speedPts;
      if (s.hits % 4 === 0) s.levelsCleared += 1;
      setFoundFlash(true);
      playFx('hit');
      pushLive();
      timeoutRef.current = window.setTimeout(() => buildPuzzle(s.hits), 280);
    } else {
      s.mistakes += 1;
      s.streak = 0;
      setWrongIdx(idx);
      playFx('miss');
      pushLive();
      timeoutRef.current = window.setTimeout(() => setWrongIdx(null), 280);
    }
  };

  if (!puzzle) return null;

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-2xl mx-auto gap-5 select-none">
      <div className="flex items-center justify-center gap-3 text-center">
        <span className="text-xl md:text-2xl font-semibold text-[#FBF7EE]">
          ¡Encuentra la figura distinta!
        </span>
        <span className="font-mono-nums text-sm text-[#E5B34A]">
          · {puzzle.dim}×{puzzle.dim}
        </span>
      </div>

      <div
        className={`grid w-full max-w-[600px] aspect-square p-3 sm:p-4 rounded-3xl bg-[#071913]/65 border border-[#245A48] ${
          puzzle.dim === 7
            ? 'grid-cols-7 gap-1.5'
            : puzzle.dim === 6
              ? 'grid-cols-6 gap-2'
              : puzzle.dim === 5
                ? 'grid-cols-5 gap-2.5'
                : 'grid-cols-4 gap-3'
        }`}
      >
        {Array.from({ length: puzzle.dim * puzzle.dim }, (_, idx) => {
          const isOdd = idx === puzzle.oddIndex;
          const isWrong = wrongIdx === idx;
          const item = isOdd && puzzle.twist === 'item' ? puzzle.oddItem : puzzle.baseItem;

          const transformStyle =
            isOdd && puzzle.twist === 'rotate'
              ? 'rotate(45deg)'
              : isOdd && puzzle.twist === 'flipX'
                ? 'scaleX(-1)'
                : isOdd && puzzle.twist === 'scale'
                  ? 'scale(0.76)'
                  : undefined;

          const filterStyle =
            isOdd && puzzle.twist === 'hue'
              ? 'hue-rotate(68deg) saturate(1.3)'
              : undefined;

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handlePick(idx)}
              disabled={isPaused || foundFlash}
              aria-label={`Figura ${idx + 1}`}
              className={`rounded-2xl flex items-center justify-center transition-transform duration-120 ${
                foundFlash && isOdd
                  ? 'bg-[#2EB67D] ring-4 ring-[#FBF7EE] scale-105'
                  : isWrong
                    ? 'animate-tile-shake bg-[#C82D3B] ring-3 ring-[#F9D8DC]'
                    : 'bg-[#FBF7EE] hover:scale-[1.03] active:scale-95 shadow-md'
              }`}
            >
              <div style={{ transform: transformStyle, filter: filterStyle }}>
                <FestiveGlyph
                  id={item.id}
                  className={
                    puzzle.dim === 7
                      ? 'w-9 h-9 sm:w-10 sm:h-10'
                      : puzzle.dim === 6
                        ? 'w-10 h-10 sm:w-11 sm:h-11'
                        : puzzle.dim === 5
                          ? 'w-13 h-13'
                          : 'w-16 h-16'
                  }
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
