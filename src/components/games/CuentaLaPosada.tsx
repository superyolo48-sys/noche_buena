import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRng, seededShuffle } from '../../lib/storage';
import type { GameComponentProps } from '../../types/tournament';
import { useTurnTimer } from './useTurnTimer';

interface MathQuestion {
  prompt: string;
  answer: number;
  options: number[];
}

function generateQuestion(rng: () => number, level: number): MathQuestion {
  const roll = rng();
  const mode =
    level < 2
      ? roll < 0.65
        ? 0
        : 1
      : level < 5
        ? roll < 0.35
          ? 0
          : roll < 0.72
            ? 1
            : 2
        : roll < 0.25
          ? 1
          : roll < 0.55
            ? 2
            : roll < 0.8
              ? 3
              : 4;

  let prompt = '';
  let answer = 0;

  if (mode === 0) {
    // Slightly larger sums and subtractions
    const a = 12 + Math.floor(rng() * (18 + level * 2));
    const b = 7 + Math.floor(rng() * (14 + level));
    if (rng() < 0.5) {
      answer = a + b;
      prompt = `${a} + ${b}`;
    } else {
      const big = a + b + 3;
      const small = b;
      answer = big - small;
      prompt = `${big} − ${small}`;
    }
  } else if (mode === 1) {
    // Friendly multiplication (3..9 × 3..9, occasional 11/12)
    const a = 3 + Math.floor(rng() * (level >= 4 ? 10 : 7));
    const b = 3 + Math.floor(rng() * 7);
    answer = a * b;
    prompt = `${a} × ${b}`;
  } else if (mode === 2) {
    // Three-term sum/subtraction
    const a = 10 + Math.floor(rng() * 16);
    const b = 6 + Math.floor(rng() * 12);
    const c = 3 + Math.floor(rng() * 10);
    answer = a + b - c;
    prompt = `${a} + ${b} − ${c}`;
  } else if (mode === 3) {
    // Clean exact division
    const divisor = 3 + Math.floor(rng() * 7);
    const quotient = 3 + Math.floor(rng() * 9);
    const dividend = divisor * quotient;
    answer = quotient;
    prompt = `${dividend} ÷ ${divisor}`;
  } else {
    // Gentle two-step multiply + add/subtract
    const a = 2 + Math.floor(rng() * 5);
    const b = 3 + Math.floor(rng() * 6);
    const c = 2 + Math.floor(rng() * 8);
    if (rng() < 0.5) {
      answer = a * b + c;
      prompt = `${a} × ${b} + ${c}`;
    } else {
      answer = a * b - Math.min(c, a * b - 1);
      prompt = `${a} × ${b} − ${Math.min(c, a * b - 1)}`;
    }
  }

  const distractors = new Set<number>([answer]);
  const offsets = [-10, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 10];
  while (distractors.size < 4) {
    const delta = offsets[Math.floor(rng() * offsets.length)];
    const candidate = answer + delta;
    if (candidate >= 0 && candidate !== answer) {
      distractors.add(candidate);
    }
  }

  return {
    prompt,
    answer,
    options: seededShuffle(Array.from(distractors), Math.floor(rng() * 99999)),
  };
}

export const CuentaLaPosada: React.FC<GameComponentProps> = ({
  seed,
  durationSec,
  difficultyBias,
  isPaused,
  onLiveStats,
  onTimeLeft,
  onFinish,
  playFx,
}) => {
  const rngRef = useRef<() => number>(createRng(seed + 193));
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

  const [question, setQuestion] = useState<MathQuestion | null>(null);
  const [flash, setFlash] = useState<'none' | 'ok' | 'bad'>('none');
  const [locked, setLocked] = useState(false);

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

  const nextQuestion = useCallback(
    (hitsCount: number) => {
      setQuestion(generateQuestion(rngRef.current, hitsCount + difficultyBias * 2));
      setLocked(false);
      shownAtRef.current = Date.now();
    },
    [difficultyBias]
  );

  useEffect(() => {
    rngRef.current = createRng(seed + 193);
    nextQuestion(0);
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, [nextQuestion, seed]);

  const handleChoose = (val: number) => {
    if (isPaused || locked || !question || finishedRef.current) return;
    const s = statsRef.current;
    const elapsed = (Date.now() - shownAtRef.current) / 1000;

    if (val === question.answer) {
      s.hits += 1;
      s.streak += 1;
      if (s.streak > s.maxStreak) s.maxStreak = s.streak;
      s.basePoints += 110;
      s.streakBonus += Math.min(s.streak - 1, 6) * 20;
      if (elapsed < 2.2) s.speedBonus += 45;
      if (s.hits % 5 === 0) s.levelsCleared += 1;
      setFlash('ok');
      playFx('hit');
    } else {
      s.mistakes += 1;
      s.streak = 0;
      setFlash('bad');
      playFx('miss');
    }
    pushLive();
    setLocked(true);

    timeoutRef.current = window.setTimeout(() => {
      setFlash('none');
      nextQuestion(s.hits);
    }, 260);
  };

  if (!question) return null;

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-3xl mx-auto gap-7 select-none">
      <p className="text-xl md:text-2xl font-semibold text-[#FBF7EE]">
        ¿Cuánto da esta cuenta?
      </p>

      <div
        key={question.prompt + statsRef.current.hits}
        className={`animate-card-deal w-full max-w-xl py-12 px-6 rounded-[2rem] bg-[#FBF7EE] text-[#0B241C] shadow-2xl flex items-center justify-center transition-transform duration-150 ${
          flash === 'ok'
            ? 'ring-6 ring-[#2EB67D] scale-[1.03]'
            : flash === 'bad'
              ? 'animate-tile-shake ring-6 ring-[#C82D3B]'
              : 'ring-2 ring-[#E5B34A]/65'
        }`}
      >
        <span className="font-mono-nums font-bold text-6xl sm:text-7xl">
          {question.prompt}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 w-full max-w-xl">
        {question.options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => handleChoose(opt)}
            disabled={locked || isPaused}
            className="py-5 px-6 rounded-2xl bg-[#184436] hover:bg-[#245A48] border border-[#E5B34A]/55 text-[#FBF7EE] font-mono-nums font-bold text-4xl shadow-lg transition-transform duration-100 hover:scale-[1.03] active:scale-95"
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
};
