import React, { useCallback, useEffect, useRef, useState } from 'react';
import { seededShuffle } from '../../lib/storage';
import type { GameComponentProps } from '../../types/tournament';
import { useTurnTimer } from './useTurnTimer';

export const CazaElNumero: React.FC<GameComponentProps> = ({
  seed,
  durationSec,
  difficultyBias,
  isPaused,
  onLiveStats,
  onTimeLeft,
  onFinish,
  playFx,
}) => {
  const boardRef = useRef(0);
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
  const boardStartRef = useRef(Date.now());
  const timeoutRef = useRef<number | null>(null);

  const dim = difficultyBias > 0 ? 5 : 4;
  const maxNum = dim * dim;

  const [numbers, setNumbers] = useState<number[]>([]);
  const [nextExpected, setNextExpected] = useState(1);
  const [wrongVal, setWrongVal] = useState<number | null>(null);
  const [boardMistakes, setBoardMistakes] = useState(0);
  const [banner, setBanner] = useState(`Toca del 1 al ${maxNum} en orden`);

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

  const buildBoard = useCallback(() => {
    boardRef.current += 1;
    const base = Array.from({ length: maxNum }, (_, i) => i + 1);
    setNumbers(seededShuffle(base, seed + boardRef.current * 211));
    setNextExpected(1);
    setWrongVal(null);
    setBoardMistakes(0);
    setBanner(`Encuentra del 1 al ${maxNum}`);
    boardStartRef.current = Date.now();
  }, [maxNum, seed]);

  useEffect(() => {
    boardRef.current = 0;
    buildBoard();
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, [buildBoard]);

  const handleTap = (val: number) => {
    if (isPaused || finishedRef.current || val < nextExpected) return;
    const s = statsRef.current;

    if (val === nextExpected) {
      s.hits += 1;
      s.streak += 1;
      if (s.streak > s.maxStreak) s.maxStreak = s.streak;
      s.basePoints += 60;
      s.streakBonus += Math.min(s.streak - 1, 6) * 15;
      playFx('note', (val - 1) % 9);

      if (val === maxNum) {
        const elapsed = (Date.now() - boardStartRef.current) / 1000;
        const speedPts = Math.max(0, Math.round((maxNum * 1.15 - elapsed) * 20));
        s.levelsCleared += 1;
        s.speedBonus += speedPts;
        if (boardMistakes === 0) s.perfectBonus += 180;
        pushLive();
        playFx('level');
        setBanner('¡Tablero completo! Va otro nuevo');
        timeoutRef.current = window.setTimeout(buildBoard, 480);
      } else {
        setNextExpected(val + 1);
        pushLive();
      }
    } else {
      s.mistakes += 1;
      s.streak = 0;
      setBoardMistakes((m) => m + 1);
      setWrongVal(val);
      playFx('miss');
      pushLive();
      timeoutRef.current = window.setTimeout(() => setWrongVal(null), 260);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-2xl mx-auto gap-5 select-none">
      <div className="flex items-center justify-center gap-3 text-center">
        <span className="text-xl md:text-2xl font-semibold text-[#FBF7EE]">{banner}</span>
        <span className="font-mono-nums text-lg font-bold text-[#F4CB6E]">
          · Buscas el {nextExpected}
        </span>
      </div>

      <div
        className={`grid gap-3 w-full max-w-[490px] aspect-square p-4 rounded-3xl bg-[#071913]/65 border border-[#245A48] ${
          dim === 5 ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        {numbers.map((val) => {
          const isFound = val < nextExpected;
          const isWrong = wrongVal === val;

          return (
            <button
              key={val}
              type="button"
              onClick={() => handleTap(val)}
              disabled={isFound || isPaused}
              className={`rounded-2xl font-mono-nums font-bold flex items-center justify-center transition-transform duration-100 ${
                dim === 5 ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
              } ${
                isFound
                  ? 'bg-[#184436]/55 text-[#2EB67D]/70 border border-[#2EB67D]/30'
                  : isWrong
                    ? 'animate-tile-shake bg-[#C82D3B] text-[#FBF7EE] ring-3 ring-[#F9D8DC]'
                    : 'bg-[#FBF7EE] text-[#0B241C] hover:scale-[1.03] active:scale-95 shadow-md'
              }`}
            >
              {val}
            </button>
          );
        })}
      </div>
    </div>
  );
};
