import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRng } from '../../lib/storage';
import type { GameComponentProps } from '../../types/tournament';
import { useTurnTimer } from './useTurnTimer';

const GRID_SIZE = 9; // 3x3 giant glowing ornaments

const BAUBLE_COLORS = [
  '#C82D3B',
  '#E5B34A',
  '#2EB67D',
  '#D96B43',
  '#5D9B9B',
  '#B88627',
  '#C45562',
  '#3A8C6C',
  '#D49A3A',
];

export const LucesDelPino: React.FC<GameComponentProps> = ({
  seed,
  durationSec,
  difficultyBias,
  isPaused,
  onLiveStats,
  onTimeLeft,
  onFinish,
  playFx,
}) => {
  const rngRef = useRef<() => number>(createRng(seed + 11));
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

  const [seqLength, setSeqLength] = useState(3 + difficultyBias);
  const [sequence, setSequence] = useState<number[]>([]);
  const [inputIndex, setInputIndex] = useState(0);
  const [activeTile, setActiveTile] = useState<number | null>(null);
  const [mode, setMode] = useState<'SHOWING' | 'INPUT' | 'FEEDBACK'>('SHOWING');
  const [wrongTile, setWrongTile] = useState<number | null>(null);
  const [correctFlash, setCorrectFlash] = useState<number | null>(null);
  const [banner, setBanner] = useState<string>('Observa el orden…');
  const [popText, setPopText] = useState<string | null>(null);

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

  const startRound = useCallback(
    (len: number) => {
      clearScheduled();
      const seq: number[] = [];
      for (let i = 0; i < len; i++) {
        let pick = Math.floor(rngRef.current() * GRID_SIZE);
        // Avoid identical adjacent lights so it reads cleanly
        if (i > 0 && pick === seq[i - 1]) {
          pick = (pick + 1 + Math.floor(rngRef.current() * (GRID_SIZE - 1))) % GRID_SIZE;
        }
        seq.push(pick);
      }
      setSequence(seq);
      setInputIndex(0);
      setWrongTile(null);
      setCorrectFlash(null);
      setMode('SHOWING');
      setBanner(`Observa ${len} luces…`);

      const stepMs = len >= 6 ? 560 : 650;
      seq.forEach((tileIdx, i) => {
        schedule(() => {
          setActiveTile(tileIdx);
          playFx('note', tileIdx);
        }, 380 + i * stepMs);
        schedule(() => {
          setActiveTile(null);
        }, 380 + i * stepMs + Math.round(stepMs * 0.68));
      });
      schedule(() => {
        setActiveTile(null);
        setMode('INPUT');
        setBanner('¡Tu turno! Tócalas igual');
        roundStartRef.current = Date.now();
      }, 380 + len * stepMs + 80);
    },
    [clearScheduled, playFx, schedule]
  );

  // Initialize first round on mount / seed change
  useEffect(() => {
    rngRef.current = createRng(seed + 11);
    startRound(3 + difficultyBias);
    return () => clearScheduled();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const showPop = useCallback((txt: string) => {
    setPopText(txt);
    schedule(() => setPopText(null), 780);
  }, [schedule]);

  const handleTap = (idx: number) => {
    if (isPaused || mode !== 'INPUT' || finishedRef.current) return;

    const expected = sequence[inputIndex];
    if (idx === expected) {
      const s = statsRef.current;
      s.hits += 1;
      s.streak += 1;
      if (s.streak > s.maxStreak) s.maxStreak = s.streak;
      const streakPts = Math.min(s.streak - 1, 6) * 20;
      s.basePoints += 90;
      s.streakBonus += streakPts;
      setCorrectFlash(idx);
      playFx('note', idx);
      schedule(() => setCorrectFlash((curr) => (curr === idx ? null : curr)), 210);

      const nextIndex = inputIndex + 1;
      setInputIndex(nextIndex);

      if (nextIndex >= sequence.length) {
        const elapsedSec = (Date.now() - roundStartRef.current) / 1000;
        const speedPts = Math.max(0, Math.round((sequence.length * 1.4 - elapsedSec) * 20));
        s.levelsCleared += 1;
        s.speedBonus += speedPts;
        s.perfectBonus += 140;
        pushLive();
        playFx('level');
        setMode('FEEDBACK');
        setBanner(`¡Bien! Sube a ${Math.min(8, seqLength + 1)} luces`);
        showPop(`+${140 + speedPts} ¡Perfecto!`);
        const nextLen = Math.min(8, seqLength + 1);
        setSeqLength(nextLen);
        schedule(() => startRound(nextLen), 680);
      } else {
        pushLive();
        showPop(`+${90 + streakPts}`);
      }
    } else {
      const s = statsRef.current;
      s.mistakes += 1;
      s.streak = 0;
      pushLive();
      playFx('miss');
      setWrongTile(idx);
      setMode('FEEDBACK');
      setBanner('¡Casi! Se apaga un poco y va de nuevo');
      showPop('¡Ups!');
      const nextLen = Math.max(3, seqLength - 1);
      setSeqLength(nextLen);
      schedule(() => {
        setWrongTile(null);
        startRound(nextLen);
      }, 760);
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full max-w-2xl mx-auto gap-5 select-none">
      {popText && (
        <div
          key={popText + Math.random()}
          className="animate-float-score pointer-events-none absolute -top-4 left-1/2 z-30 font-mono-nums text-2xl font-bold text-[#F4CB6E] drop-shadow"
        >
          {popText}
        </div>
      )}

      <div className="flex items-center justify-center gap-4 text-center">
        <span className="text-xl md:text-2xl font-semibold text-[#FBF7EE]">
          {banner}
        </span>
        <span className="text-sm font-mono-nums text-[#E5B34A]">
          · {inputIndex}/{sequence.length}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-4 sm:gap-5 w-full max-w-[460px] aspect-square p-4 sm:p-5 rounded-3xl bg-[#071913]/65 border border-[#245A48]">
        {Array.from({ length: GRID_SIZE }, (_, idx) => {
          const isLit = activeTile === idx;
          const isHit = correctFlash === idx;
          const isWrong = wrongTile === idx;
          const color = BAUBLE_COLORS[idx];

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTap(idx)}
              disabled={mode !== 'INPUT' || isPaused}
              aria-label={`Esfera ${idx + 1}`}
              className={`relative rounded-2xl transition-transform duration-150 flex items-center justify-center min-h-[84px] ${
                isWrong
                  ? 'animate-tile-shake bg-[#C82D3B] ring-4 ring-[#F9D8DC]'
                  : isLit || isHit
                    ? 'scale-105 bg-[#F4CB6E] ring-4 ring-[#FBF7EE] shadow-[0_0_32px_rgba(244,203,110,0.85)]'
                    : 'bg-[#113328] hover:bg-[#184436] active:scale-95 border border-[#245A48]'
              }`}
            >
              {/* Ornament cap */}
              <span
                className="w-4 h-2.5 rounded-t-sm absolute top-3"
                style={{ backgroundColor: isLit || isHit ? '#0B241C' : '#E5B34A', opacity: 0.85 }}
                aria-hidden="true"
              />
              {/* Glowing bauble circle */}
              <span
                className="w-12 h-12 sm:w-16 sm:h-16 rounded-full transition-opacity duration-150 flex items-center justify-center shadow-inner"
                style={{
                  backgroundColor: isLit || isHit ? '#FBF7EE' : color,
                  opacity: isLit || isHit ? 1 : mode === 'SHOWING' ? 0.52 : 0.88,
                }}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full -translate-x-2 -translate-y-2.5 bg-[#FBF7EE]/40"
                  aria-hidden="true"
                />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
