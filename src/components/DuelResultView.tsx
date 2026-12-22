import React, { useEffect, useState } from 'react';
import { ArrowRight, Swords, Trophy } from 'lucide-react';
import { GAME_BY_ID } from '../data/gamesCatalog';
import type { DuelMatch, Player } from '../types/tournament';
import { PlayerAvatar } from './SmartMedia';

interface DuelResultViewProps {
  match: DuelMatch;
  playerA: Player;
  playerB: Player;
  onContinue: () => void;
  onTiebreaker: () => void;
  playFx: (fx: 'reveal' | 'fanfare') => void;
}

export const DuelResultView: React.FC<DuelResultViewProps> = ({
  match,
  playerA,
  playerB,
  onContinue,
  onTiebreaker,
  playFx,
}) => {
  const ptsA = match.scoreA?.totalPoints ?? 0;
  const ptsB = match.scoreB?.totalPoints ?? 0;
  const isTie = ptsA === ptsB;
  const maxPts = Math.max(1, ptsA, ptsB);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    playFx('reveal');
    const id = window.setTimeout(() => {
      setRevealed(true);
      if (!isTie) playFx('fanfare');
    }, 650);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.id, ptsA, ptsB]);

  const winner = isTie ? null : ptsA > ptsB ? playerA : playerB;
  const game = GAME_BY_ID[match.gameId];

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-8 animate-pop-in">
      <div className="text-center">
        <p className="text-sm text-[#E5B34A] font-medium">
          {match.stageLabel} · {game.title}
        </p>
        <h2 className="font-display text-4xl sm:text-5xl font-bold text-[#FBF7EE] mt-2">
          {revealed
            ? isTie
              ? '¡Empate exacto!'
              : `Gana ${winner?.name}`
            : 'Comparando puntajes…'}
        </h2>
      </div>

      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { player: playerA, pts: ptsA, won: revealed && !isTie && ptsA > ptsB, hits: match.scoreA?.hits ?? 0 },
          { player: playerB, pts: ptsB, won: revealed && !isTie && ptsB > ptsA, hits: match.scoreB?.hits ?? 0 },
        ].map(({ player, pts, won, hits }) => (
          <div
            key={player.id}
            className={`rounded-3xl p-6 border flex flex-col items-center gap-4 transition-all duration-500 ${
              won
                ? 'bg-[#184436] border-[#E5B34A] shadow-[0_0_32px_rgba(229,179,74,0.28)] scale-[1.02]'
                : 'bg-[#113328]/85 border-[#245A48]'
            }`}
          >
            <PlayerAvatar
              player={player}
              sizeClass="w-20 h-20"
              textClass="text-3xl"
              className={won ? 'ring-4 ring-[#F4CB6E]' : ''}
            />
            <h3 className="font-display text-3xl font-bold text-[#FBF7EE] text-center">
              {player.name}
            </h3>

            <div className="w-full h-4 rounded-full bg-[#071913] overflow-hidden">
              {revealed && (
                <div
                  className="h-full rounded-full animate-bar-grow"
                  style={{
                    width: `${Math.max(8, Math.round((pts / maxPts) * 100))}%`,
                    backgroundColor: won ? '#E5B34A' : '#2EB67D',
                  }}
                />
              )}
            </div>

            <div className="font-mono-nums text-4xl font-bold text-[#F4CB6E]">
              {revealed ? `${pts.toLocaleString('es-MX')} pts` : '···'}
            </div>
            <p className="text-xs text-[#C9C0AE]">{hits} aciertos</p>
            {won && (
              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2EB67D]">
                <Trophy className="w-4 h-4" />
                Avanza de ronda
              </div>
            )}
          </div>
        ))}
      </div>

      {revealed && (
        <div className="flex items-center justify-center gap-4">
          {isTie ? (
            <button
              type="button"
              onClick={onTiebreaker}
              className="py-4 px-8 rounded-2xl bg-[#C82D3B] hover:bg-[#b22431] text-[#FBF7EE] font-bold text-xl flex items-center gap-2 shadow-lg whitespace-nowrap"
            >
              <Swords className="w-5 h-5" />
              Jugar desempate súbito
            </button>
          ) : (
            <button
              type="button"
              onClick={onContinue}
              className="py-4 px-8 rounded-2xl bg-[#E5B34A] hover:bg-[#F4CB6E] text-[#0B241C] font-bold text-xl flex items-center gap-2 shadow-lg whitespace-nowrap"
            >
              Continuar en la llave
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
