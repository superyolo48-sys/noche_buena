import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { createRng } from '../../lib/storage';
import type { GameComponentProps } from '../../types/tournament';
import { useTurnTimer } from './useTurnTimer';

const TOTAL_CELLS = 20; // 5 columns x 4 rows

interface PlacedCell {
  cellIdx: number;
  num: number;
}

export const ElArbolNumerado: React.FC<GameComponentProps> = ({
  seed,
  durationSec,
  difficultyBias,
  isPaused,
  onLiveStats,
  onTimeLeft,
  onFinish,
  playFx,
}) => {
  const rngRef = useRef<() => number>(createRng(seed + 23));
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
  const boardStartRef = useRef(Date.now());

  const [count, setCount] = useState(4 + difficultyBias);
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [nextExpected, setNextExpected] = useState(1);
  const [masked, setMasked] = useState(false);
  const [cleared, setCleared] = useState<number[]>([]);
  const [wrongCell, setWrongCell] = useState<number | null>(null);
  const [banner, setBanner] = useState('Memoriza y toca el 1 para empezar');
  const [locked, setLocked] = useState(false);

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

  const buildBoard = useCallback((n: number) => {
    const rng = rngRef.current;
    const indices = Array.from({ length: TOTAL_CELLS }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const map: Record<number, number> = {};
    const list: PlacedCell[] = [];
    for (let k = 0; k < n; k++) {
      map[indices[k]] = k + 1;
      list.push({ cellIdx: indices[k], num: k + 1 });
    }
    setPlaced(map);
    setNextExpected(1);
    setMasked(false);
    setCleared([]);
    setWrongCell(null);
    setLocked(false);
    setBanner(`Memoriza ${n} números y toca el 1`);
    boardStartRef.current = Date.now();
  }, []);

  useEffect(() => {
    rngRef.current = createRng(seed + 23);
    buildBoard(4 + difficultyBias);
    return () => clearScheduled();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const handleCellClick = (cellIdx: number) => {
    if (isPaused || locked || finishedRef.current) return;
    const val = placed[cellIdx];
    if (!val || cleared.includes(val)) return;

    if (val === nextExpected) {
      const s = statsRef.current;
      s.hits += 1;
      s.streak += 1;
      if (s.streak > s.maxStreak) s.maxStreak = s.streak;
      s.basePoints += 95;
      s.streakBonus += Math.min(s.streak - 1, 6) * 20;
      playFx('note', val - 1);

      if (val === 1) {
        setMasked(true);
        setBanner('¡Ahora en orden de memoria!');
      }

      const nextCleared = [...cleared, val];
      setCleared(nextCleared);

      if (val === count) {
        const elapsed = (Date.now() - boardStartRef.current) / 1000;
        const speedPts = Math.max(0, Math.round((count * 1.6 - elapsed) * 20));
        s.levelsCleared += 1;
        s.speedBonus += speedPts;
        s.perfectBonus += 160;
        pushLive();
        playFx('level');
        setLocked(true);
        const nextCount = Math.min(9, count + 1);
        setCount(nextCount);
        setBanner(`¡Excelente! Ahora van ${nextCount}`);
        schedule(() => buildBoard(nextCount), 650);
      } else {
        setNextExpected(val + 1);
        pushLive();
      }
    } else {
      const s = statsRef.current;
      s.mistakes += 1;
      s.streak = 0;
      pushLive();
      playFx('miss');
      setWrongCell(cellIdx);
      setMasked(false);
      setLocked(true);
      const nextCount = Math.max(4, count - 1);
      setCount(nextCount);
      setBanner(`Era el ${nextExpected}. ¡Va otro intento!`);
      schedule(() => buildBoard(nextCount), 820);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-3xl mx-auto gap-5 select-none">
      <div className="flex items-center justify-center gap-3 text-center">
        <span className="text-xl md:text-2xl font-semibold text-[#FBF7EE]">{banner}</span>
        <span className="font-mono-nums text-sm text-[#E5B34A]">
          · Buscas el {nextExpected}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-3 sm:gap-4 w-full max-w-[660px] p-4 rounded-3xl bg-[#071913]/65 border border-[#245A48]">
        {Array.from({ length: TOTAL_CELLS }, (_, idx) => {
          const val = placed[idx];
          const isCleared = val !== undefined && cleared.includes(val);
          const isWrong = wrongCell === idx;

          if (!val || isCleared) {
            return (
              <div
                key={idx}
                className="aspect-square rounded-2xl bg-[#113328]/35 border border-transparent"
                aria-hidden="true"
              />
            );
          }

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleCellClick(idx)}
              disabled={locked || isPaused}
              className={`aspect-square rounded-2xl flex items-center justify-center font-mono-nums font-bold text-3xl sm:text-5xl transition-transform duration-150 ${
                isWrong
                  ? 'animate-tile-shake bg-[#C82D3B] text-[#FBF7EE] ring-4 ring-[#F9D8DC]'
                  : masked
                    ? 'bg-[#E5B34A] text-[#0B241C] hover:bg-[#F4CB6E] active:scale-95 shadow-md'
                    : 'bg-[#FBF7EE] text-[#0B241C] hover:scale-[1.03] active:scale-95 shadow-md'
              }`}
            >
              {masked ? <Star className="w-8 h-8 sm:w-11 sm:h-11 fill-[#0B241C]" /> : val}
            </button>
          );
        })}
      </div>
    </div>
  );
};
