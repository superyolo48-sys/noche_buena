import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, RotateCcw } from 'lucide-react';
import { seededShuffle } from '../../lib/storage';
import type { GameComponentProps } from '../../types/tournament';
import { useTurnTimer } from './useTurnTimer';

interface WordEntry {
  word: string; // clean uppercase no accents for fast taps
  display: string;
  hint: string;
}

const CHRISTMAS_WORDS: WordEntry[] = [
  { word: 'PONCHE', display: 'PONCHE', hint: 'Bebida caliente de frutas' },
  { word: 'PINATA', display: 'PIÑATA', hint: 'Se rompe con palo y cantando' },
  { word: 'TAMAL', display: 'TAMAL', hint: 'Envuelto en hoja de maíz' },
  { word: 'POSADA', display: 'POSADA', hint: 'Fiesta con velitas y canto' },
  { word: 'ESFERA', display: 'ESFERA', hint: 'Adorno redondo del pino' },
  { word: 'REGALO', display: 'REGALO', hint: 'Va envuelto con moño' },
  { word: 'CANELA', display: 'CANELA', hint: 'Le da aroma al ponche' },
  { word: 'TRINEO', display: 'TRINEO', hint: 'El transporte de Santa' },
  { word: 'CENA', display: 'CENA', hint: 'Lo mejor de la noche' },
  { word: 'BRINDIS', display: 'BRINDIS', hint: '¡Salud con toda la familia!' },
  { word: 'LUCES', display: 'LUCES', hint: 'Se enredan cada diciembre' },
  { word: 'MUERDAGO', display: 'MUÉRDAGO', hint: 'Beso si pasas abajo' },
  { word: 'PAVO', display: 'PAVO', hint: 'Clásico del horno navideño' },
  { word: 'NIEVE', display: 'NIEVE', hint: 'Cae blanca en las postales' },
  { word: 'RENO', display: 'RENO', hint: 'Rodolfo es el más famoso' },
  { word: 'VELA', display: 'VELA', hint: 'Ilumina la cena familiar' },
];

export const PalabraRevuelta: React.FC<GameComponentProps> = ({
  seed,
  durationSec,
  difficultyBias,
  isPaused,
  onLiveStats,
  onTimeLeft,
  onFinish,
  playFx,
}) => {
  const orderRef = useRef<WordEntry[]>(seededShuffle(CHRISTMAS_WORDS, seed + 307));
  const idxRef = useRef(difficultyBias > 0 ? 2 : 0);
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
  const wordStartRef = useRef(Date.now());
  const timeoutRef = useRef<number | null>(null);

  const [entry, setEntry] = useState<WordEntry>(orderRef.current[idxRef.current]);
  const [tiles, setTiles] = useState<Array<{ id: number; ch: string }>>([]);
  const [pickedIds, setPickedIds] = useState<number[]>([]);
  const [flash, setFlash] = useState<'none' | 'ok' | 'bad'>('none');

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

  const loadWord = useCallback(
    (index: number) => {
      const w = orderRef.current[index % orderRef.current.length];
      let letters = w.word.split('').map((ch, i) => ({ id: i, ch }));
      // Ensure scrambled differs from original when length > 2
      for (let attempt = 1; attempt <= 5; attempt++) {
        const candidate = seededShuffle(letters, seed + index * 97 + attempt * 13);
        if (candidate.map((x) => x.ch).join('') !== w.word) {
          letters = candidate;
          break;
        }
      }
      setEntry(w);
      setTiles(letters);
      setPickedIds([]);
      setFlash('none');
      wordStartRef.current = Date.now();
    },
    [seed]
  );

  useEffect(() => {
    orderRef.current = seededShuffle(CHRISTMAS_WORDS, seed + 307);
    idxRef.current = difficultyBias > 0 ? 2 : 0;
    loadWord(idxRef.current);
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, [difficultyBias, loadWord, seed]);

  const handlePickTile = (tileId: number) => {
    if (isPaused || flash !== 'none' || pickedIds.includes(tileId) || finishedRef.current) return;
    const nextPicked = [...pickedIds, tileId];
    setPickedIds(nextPicked);
    playFx('note', nextPicked.length);

    if (nextPicked.length === entry.word.length) {
      const built = nextPicked
        .map((id) => tiles.find((t) => t.id === id)?.ch ?? '')
        .join('');
      const s = statsRef.current;

      if (built === entry.word) {
        const elapsed = (Date.now() - wordStartRef.current) / 1000;
        const speedPts = Math.max(0, Math.round((entry.word.length * 1.9 - elapsed) * 24));
        s.hits += 1;
        s.levelsCleared += 1;
        s.streak += 1;
        if (s.streak > s.maxStreak) s.maxStreak = s.streak;
        s.basePoints += 140 + entry.word.length * 25;
        s.streakBonus += Math.min(s.streak - 1, 5) * 35;
        s.speedBonus += speedPts;
        s.perfectBonus += 100;
        setFlash('ok');
        playFx('level');
        pushLive();
        idxRef.current += 1;
        timeoutRef.current = window.setTimeout(() => loadWord(idxRef.current), 520);
      } else {
        s.mistakes += 1;
        s.streak = 0;
        setFlash('bad');
        playFx('miss');
        pushLive();
        timeoutRef.current = window.setTimeout(() => {
          setPickedIds([]);
          setFlash('none');
        }, 420);
      }
    }
  };

  const skipWord = () => {
    if (isPaused || flash !== 'none') return;
    idxRef.current += 1;
    loadWord(idxRef.current);
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-3xl mx-auto gap-7 select-none">
      <div className="text-center">
        <p className="text-sm text-[#E5B34A] font-medium">Pista</p>
        <p className="text-2xl md:text-3xl font-bold text-[#FBF7EE] mt-1">
          {entry.hint}
        </p>
      </div>

      {/* Answer slots */}
      <div
        className={`flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 min-h-[76px] px-4 py-3 rounded-3xl bg-[#071913]/65 border ${
          flash === 'ok'
            ? 'border-[#2EB67D] ring-4 ring-[#2EB67D]/40'
            : flash === 'bad'
              ? 'animate-tile-shake border-[#C82D3B] ring-4 ring-[#C82D3B]/40'
              : 'border-[#245A48]'
        }`}
      >
        {Array.from({ length: entry.word.length }, (_, slotIdx) => {
          const pickedId = pickedIds[slotIdx];
          const ch = pickedId !== undefined ? tiles.find((t) => t.id === pickedId)?.ch : '';
          return (
            <div
              key={slotIdx}
              className={`w-14 h-16 sm:w-16 sm:h-18 rounded-2xl flex items-center justify-center font-display font-bold text-3xl sm:text-4xl transition-all ${
                ch
                  ? 'bg-[#E5B34A] text-[#0B241C] shadow-md'
                  : 'bg-[#113328] border border-dashed border-[#367861] text-transparent'
              }`}
            >
              {ch || '_'}
            </div>
          );
        })}
      </div>

      {/* Scrambled letter buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {tiles.map((tile) => {
          const used = pickedIds.includes(tile.id);
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => handlePickTile(tile.id)}
              disabled={used || isPaused || flash !== 'none'}
              className={`w-16 h-16 sm:w-18 sm:h-18 rounded-2xl font-display font-bold text-3xl sm:text-4xl shadow-lg transition-transform duration-100 ${
                used
                  ? 'bg-[#113328]/40 text-[#C9C0AE]/25 scale-90'
                  : 'bg-[#FBF7EE] text-[#0B241C] hover:scale-105 active:scale-95'
              }`}
            >
              {tile.ch}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setPickedIds((prev) => prev.slice(0, -1))}
          disabled={pickedIds.length === 0 || isPaused}
          className="py-2.5 px-5 rounded-xl bg-[#113328] hover:bg-[#184436] border border-[#245A48] text-sm font-semibold text-[#FBF7EE] flex items-center gap-2 disabled:opacity-40"
        >
          <Delete className="w-4 h-4" />
          Borrar letra
        </button>
        <button
          type="button"
          onClick={skipWord}
          disabled={isPaused}
          className="py-2.5 px-5 rounded-xl bg-[#113328] hover:bg-[#184436] border border-[#245A48] text-sm font-semibold text-[#C9C0AE] flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Cambiar palabra
        </button>
      </div>
    </div>
  );
};
