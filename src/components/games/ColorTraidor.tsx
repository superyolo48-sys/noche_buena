import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRng, seededShuffle } from '../../lib/storage';
import type { GameComponentProps } from '../../types/tournament';
import { useTurnTimer } from './useTurnTimer';

interface StroopColor {
  id: string;
  label: string;
  hex: string;
  btnText: string;
}

const STROOP_COLORS: StroopColor[] = [
  { id: 'rojo', label: 'ROJO', hex: '#C82D3B', btnText: '#FBF7EE' },
  { id: 'verde', label: 'VERDE', hex: '#2EB67D', btnText: '#0B241C' },
  { id: 'dorado', label: 'DORADO', hex: '#E5B34A', btnText: '#0B241C' },
  { id: 'azul', label: 'AZUL', hex: '#3B82B8', btnText: '#FBF7EE' },
];

interface PromptCard {
  word: StroopColor;
  ink: StroopColor;
  inverted: boolean;
}

export const ColorTraidor: React.FC<GameComponentProps> = ({
  seed,
  durationSec,
  difficultyBias,
  isPaused,
  onLiveStats,
  onTimeLeft,
  onFinish,
  playFx,
}) => {
  const rngRef = useRef<() => number>(createRng(seed + 101));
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

  const [card, setCard] = useState<PromptCard | null>(null);
  const [options, setOptions] = useState<StroopColor[]>(STROOP_COLORS);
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

  const nextPrompt = useCallback(
    (hitsCount: number) => {
      const rng = rngRef.current;
      const ink = STROOP_COLORS[Math.floor(rng() * STROOP_COLORS.length)];
      // 80% incongruent to maximize laughs!
      let word = ink;
      if (rng() < 0.82) {
        const others = STROOP_COLORS.filter((c) => c.id !== ink.id);
        word = others[Math.floor(rng() * others.length)];
      }
      // Subtle twist after 10 hits: alternate "TEXTO" vs "TINTA" occasionally
      const inverted = (hitsCount >= 10 || difficultyBias > 0) && rng() < 0.3;
      setCard({ word, ink, inverted });
      setOptions(
        hitsCount >= 6
          ? seededShuffle(STROOP_COLORS, Math.floor(rng() * 100000))
          : STROOP_COLORS
      );
      setLocked(false);
      shownAtRef.current = Date.now();
    },
    [difficultyBias]
  );

  useEffect(() => {
    rngRef.current = createRng(seed + 101);
    nextPrompt(0);
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, [nextPrompt, seed]);

  const handleChoose = useCallback(
    (chosen: StroopColor) => {
      if (isPaused || locked || !card || finishedRef.current) return;
      const target = card.inverted ? card.word : card.ink;
      const correct = chosen.id === target.id;
      const s = statsRef.current;
      const reactionMs = Date.now() - shownAtRef.current;

      if (correct) {
        s.hits += 1;
        s.streak += 1;
        if (s.streak > s.maxStreak) s.maxStreak = s.streak;
        s.basePoints += card.inverted ? 120 : 90;
        s.streakBonus += Math.min(s.streak - 1, 6) * 20;
        if (reactionMs < 1300) s.speedBonus += 35;
        if (s.hits % 8 === 0) s.levelsCleared += 1;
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
        nextPrompt(s.hits);
      }, 220);
    },
    [card, isPaused, locked, nextPrompt, playFx, pushLive]
  );

  if (!card) return null;

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-3xl mx-auto gap-6 select-none">
      <div className="text-center">
        <span
          className={`text-xl md:text-2xl font-bold ${
            card.inverted ? 'text-[#F4CB6E]' : 'text-[#FBF7EE]'
          }`}
        >
          {card.inverted
            ? '¡Giro! Ahora toca lo que DICE el texto'
            : 'Toca el color de la TINTA (ignora la palabra)'}
        </span>
      </div>

      <div
        key={`${statsRef.current.hits}_${statsRef.current.mistakes}_${card.word.id}_${card.ink.id}`}
        className={`animate-card-deal w-full max-w-xl py-12 px-6 rounded-[2rem] bg-[#FBF7EE] shadow-2xl flex items-center justify-center transition-transform duration-150 ${
          flash === 'ok'
            ? 'ring-6 ring-[#2EB67D] scale-[1.03]'
            : flash === 'bad'
              ? 'animate-tile-shake ring-6 ring-[#C82D3B]'
              : 'ring-2 ring-[#E5B34A]/65'
        }`}
      >
        <span
          className="font-display font-bold text-6xl sm:text-8xl tracking-tight"
          style={{ color: card.ink.hex }}
        >
          {card.word.label}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 w-full max-w-xl">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleChoose(opt)}
            disabled={locked || isPaused}
            className="py-5 px-6 rounded-2xl font-bold text-2xl shadow-lg transition-transform duration-100 hover:scale-[1.03] active:scale-95 whitespace-nowrap"
            style={{ backgroundColor: opt.hex, color: opt.btnText }}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
};
