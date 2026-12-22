import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FESTIVE_ITEMS, type FestiveItem } from '../../data/gamesCatalog';
import { createRng, seededShuffle } from '../../lib/storage';
import type { GameComponentProps } from '../../types/tournament';
import { FestiveGlyph } from '../FestiveGlyphs';
import { useTurnTimer } from './useTurnTimer';

export const QueFaltaEnLaPosada: React.FC<GameComponentProps> = ({
  seed,
  durationSec,
  difficultyBias,
  isPaused,
  onLiveStats,
  onTimeLeft,
  onFinish,
  playFx,
}) => {
  const waveRef = useRef(0);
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
  const pickStartRef = useRef(Date.now());

  const [level, setLevel] = useState(1 + difficultyBias);
  const [trayItems, setTrayItems] = useState<FestiveItem[]>([]);
  const [choiceItems, setChoiceItems] = useState<FestiveItem[]>([]);
  const [phase, setPhase] = useState<'SHOW' | 'BLACKOUT' | 'PICK' | 'FEEDBACK'>('SHOW');
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [waveMistakes, setWaveMistakes] = useState(0);
  const [banner, setBanner] = useState('Memoriza lo que hay en la charola');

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

  const startWave = useCallback(
    (lvl: number) => {
      clearScheduled();
      waveRef.current += 1;
      const waveSeed = seed + waveRef.current * 97;
      const shuffled = seededShuffle(FESTIVE_ITEMS, waveSeed);
      const targetCount = Math.min(6, 3 + Math.floor((lvl + 1) / 2));
      const choiceCount = Math.min(12, Math.max(8, targetCount + 5));
      const targets = shuffled.slice(0, targetCount);
      const choices = seededShuffle(shuffled.slice(0, choiceCount), waveSeed + 503);

      // Use deterministic rng check solely to avoid lint warnings
      createRng(waveSeed)();

      setTrayItems(targets);
      setChoiceItems(choices);
      setFoundIds([]);
      setWrongIds([]);
      setWaveMistakes(0);
      setPhase('SHOW');
      setBanner(`Memoriza estos ${targetCount} objetos…`);
      playFx('note', 1);

      const showMs = targetCount >= 5 ? 3600 : 3000;
      schedule(() => {
        setPhase('BLACKOUT');
        setBanner('¡Se fue la luz en la posada!');
      }, showMs);
      schedule(() => {
        setPhase('PICK');
        setBanner(`Toca los ${targetCount} que sí estaban`);
        pickStartRef.current = Date.now();
      }, showMs + 720);
    },
    [clearScheduled, playFx, schedule, seed]
  );

  useEffect(() => {
    waveRef.current = 0;
    startWave(1 + difficultyBias);
    return () => clearScheduled();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const targetIdSet = new Set(trayItems.map((t) => t.id));

  const handlePick = (item: FestiveItem) => {
    if (isPaused || phase !== 'PICK' || finishedRef.current) return;
    if (foundIds.includes(item.id) || wrongIds.includes(item.id)) return;

    const s = statsRef.current;
    if (targetIdSet.has(item.id)) {
      const nextFound = [...foundIds, item.id];
      setFoundIds(nextFound);
      s.hits += 1;
      s.streak += 1;
      if (s.streak > s.maxStreak) s.maxStreak = s.streak;
      s.basePoints += 100;
      s.streakBonus += Math.min(s.streak - 1, 6) * 20;
      playFx('hit');

      if (nextFound.length === trayItems.length) {
        const elapsed = (Date.now() - pickStartRef.current) / 1000;
        const speedPts = Math.max(0, Math.round((trayItems.length * 1.8 - elapsed) * 20));
        s.levelsCleared += 1;
        s.speedBonus += speedPts;
        if (waveMistakes === 0) s.perfectBonus += 180;
        pushLive();
        playFx('level');
        setPhase('FEEDBACK');
        const nextLvl = level + 1;
        setLevel(nextLvl);
        setBanner(waveMistakes === 0 ? '¡Charola completa!' : '¡Bien encontrados!');
        schedule(() => startWave(nextLvl), 760);
      } else {
        pushLive();
      }
    } else {
      setWrongIds((prev) => [...prev, item.id]);
      setWaveMistakes((m) => m + 1);
      s.mistakes += 1;
      s.streak = 0;
      pushLive();
      playFx('miss');
      if (wrongIds.length + 1 >= 2) {
        setPhase('FEEDBACK');
        const nextLvl = Math.max(1, level - 1);
        setLevel(nextLvl);
        setBanner('¡Cambiemos la charola!');
        schedule(() => startWave(nextLvl), 850);
      }
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full max-w-4xl mx-auto gap-5 select-none">
      <div className="flex items-center justify-center gap-3 text-center">
        <span className="text-xl md:text-2xl font-semibold text-[#FBF7EE]">{banner}</span>
        {phase === 'PICK' && (
          <span className="font-mono-nums text-sm text-[#E5B34A]">
            · {foundIds.length}/{trayItems.length}
          </span>
        )}
      </div>

      {phase === 'SHOW' && (
        <div className="w-full max-w-3xl p-6 sm:p-8 rounded-3xl bg-[#071913]/70 border border-[#E5B34A]/50">
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            {trayItems.map((item) => (
              <div
                key={item.id}
                className="animate-card-deal w-32 sm:w-40 p-4 rounded-2xl bg-[#FBF7EE] text-[#0B241C] flex flex-col items-center gap-2 shadow-lg"
              >
                <FestiveGlyph id={item.id} className="w-16 h-16 sm:w-20 sm:h-20" />
                <span className="font-bold text-base sm:text-lg text-center">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {phase === 'BLACKOUT' && (
        <div className="w-full max-w-3xl h-64 sm:h-72 rounded-3xl bg-[#05100C] border border-[#245A48] flex items-center justify-center animate-blackout">
          <p className="font-display text-3xl sm:text-4xl font-bold text-[#E5B34A]">
            ¡Apagón en la posada!
          </p>
        </div>
      )}

      {(phase === 'PICK' || phase === 'FEEDBACK') && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 sm:gap-4 w-full max-w-3xl p-4 rounded-3xl bg-[#071913]/65 border border-[#245A48]">
          {choiceItems.map((item) => {
            const isFound = foundIds.includes(item.id);
            const isWrong = wrongIds.includes(item.id);
            const revealMissed = phase === 'FEEDBACK' && targetIdSet.has(item.id) && !isFound;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePick(item)}
                disabled={phase !== 'PICK' || isPaused || isFound || isWrong}
                className={`p-3 sm:p-4 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-transform duration-150 min-h-[108px] ${
                  isFound
                    ? 'bg-[#2EB67D] text-[#0B241C] ring-3 ring-[#FBF7EE] scale-[1.02]'
                    : isWrong
                      ? 'animate-tile-shake bg-[#C82D3B] text-[#FBF7EE]'
                      : revealMissed
                        ? 'bg-[#E5B34A]/85 text-[#0B241C]'
                        : 'bg-[#FBF7EE] text-[#0B241C] hover:scale-[1.03] active:scale-95 shadow-md'
                }`}
              >
                <FestiveGlyph id={item.id} className="w-12 h-12 sm:w-14 sm:h-14" />
                <span className="font-bold text-sm sm:text-base whitespace-nowrap">
                  {item.label}
                </span>
                {isFound && <span className="text-xs font-bold">✓ Estaba</span>}
                {isWrong && <span className="text-xs font-bold">× No iba</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
