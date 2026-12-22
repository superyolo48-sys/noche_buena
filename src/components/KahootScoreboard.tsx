import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Crown, Minus } from 'lucide-react';
import { getRankedPlayers } from '../lib/storage';
import type { TournamentState } from '../types/tournament';
import { PlayerAvatar } from './SmartMedia';

interface KahootScoreboardProps {
  state: TournamentState;
  isFinalRound: boolean;
  onNext: () => void;
  playReveal: () => void;
}

export const KahootScoreboard: React.FC<KahootScoreboardProps> = ({
  state,
  isFinalRound,
  onNext,
  playReveal,
}) => {
  const ranked = getRankedPlayers(state);
  const topScore = Math.max(1, ranked[0]?.score ?? 1);
  const [revealedCount, setRevealedCount] = useState(0);

  // Staggered Kahoot-style reveal (fast enough for up to 40 players!)
  useEffect(() => {
    playReveal();
    const total = ranked.length;
    const stepMs = total > 14 ? 75 : 150;
    let current = 0;
    const id = window.setInterval(() => {
      current += 1;
      setRevealedCount(current);
      if (current >= total) {
        window.clearInterval(id);
      }
    }, stepMs);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentRoundIndex, ranked.length]);

  const roundCompleted = state.currentRoundIndex + 1;
  const totalRounds = state.rounds.length;
  // Reveal from bottom up for suspense on top 3!
  const visibleLimit = Math.min(12, ranked.length);
  const visibleRows = ranked.slice(0, visibleLimit);
  const extraRows = ranked.slice(visibleLimit);

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-7 animate-pop-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#245A48] pb-5">
        <div>
          <p className="text-sm text-[#E5B34A] font-medium">
            {isFinalRound
              ? 'Tabla final antes del podio'
              : `Marcador tras la ronda ${roundCompleted} de ${totalRounds}`}
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-[#FBF7EE] mt-1">
            Así va la tabla
          </h2>
        </div>

        <button
          type="button"
          onClick={onNext}
          className="py-3.5 px-7 rounded-2xl bg-[#E5B34A] hover:bg-[#F4CB6E] text-[#0B241C] font-bold text-lg flex items-center justify-center gap-2 transition-transform active:scale-95 whitespace-nowrap shrink-0 shadow-lg"
        >
          {isFinalRound ? 'Pasar al podio' : 'Siguiente ronda'}
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {visibleRows.map((entry, idx) => {
          const fromBottomIdx = visibleRows.length - 1 - idx;
          const isVisible = revealedCount > fromBottomIdx || revealedCount >= ranked.length;
          const ratio = Math.max(0.06, entry.score / topScore);
          const roundGain = Math.max(0, entry.score - entry.prevScore);
          const isLeader = entry.rank === 1 && entry.score > 0;

          return (
            <div
              key={entry.player.id}
              className={`relative rounded-2xl bg-[#113328]/90 border px-4 sm:px-5 py-3 flex items-center gap-4 transition-all duration-300 ${
                isLeader ? 'border-[#E5B34A] shadow-[0_0_24px_rgba(229,179,74,0.22)]' : 'border-[#245A48]'
              } ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`}
            >
              {/* Rank number */}
              <div className="w-10 text-center font-mono-nums font-bold text-2xl text-[#E5B34A] shrink-0">
                {entry.rank}
              </div>

              <PlayerAvatar
                player={entry.player}
                sizeClass="w-11 h-11 sm:w-12 sm:h-12"
                textClass="text-lg"
              />

              {/* Name + animated score bar */}
              <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-bold text-lg sm:text-xl text-[#FBF7EE] truncate">
                    {entry.player.name}
                  </span>
                  {isLeader && <Crown className="w-5 h-5 text-[#F4CB6E] shrink-0" />}
                  {roundCompleted > 1 && (
                    <span
                      className={`inline-flex items-center gap-0.5 text-xs font-mono-nums font-semibold shrink-0 ${
                        entry.delta > 0
                          ? 'text-[#2EB67D]'
                          : entry.delta < 0
                            ? 'text-[#F0959E]'
                            : 'text-[#C9C0AE]'
                      }`}
                    >
                      {entry.delta > 0 ? (
                        <>
                          <ArrowUp className="w-3.5 h-3.5" />+{entry.delta}
                        </>
                      ) : entry.delta < 0 ? (
                        <>
                          <ArrowDown className="w-3.5 h-3.5" />
                          {entry.delta}
                        </>
                      ) : (
                        <Minus className="w-3.5 h-3.5" />
                      )}
                    </span>
                  )}
                </div>
                <div className="w-full h-3 rounded-full bg-[#071913] overflow-hidden">
                  {isVisible && (
                    <div
                      className="h-full rounded-full animate-bar-grow"
                      style={{
                        width: `${Math.round(ratio * 100)}%`,
                        backgroundColor: isLeader
                          ? '#E5B34A'
                          : entry.rank === 2
                            ? '#D4C8B2'
                            : entry.rank === 3
                              ? '#C87846'
                              : '#2EB67D',
                      }}
                    />
                  )}
                </div>
              </div>

              {/* Points + delta */}
              <div className="text-right shrink-0 pl-2">
                <div className="font-mono-nums font-bold text-2xl sm:text-3xl text-[#FBF7EE]">
                  {entry.score.toLocaleString('es-MX')}
                </div>
                {roundGain > 0 && (
                  <div className="font-mono-nums text-xs text-[#2EB67D] font-semibold">
                    +{roundGain.toLocaleString('es-MX')} pts
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {extraRows.length > 0 && (
        <div className="pt-2 border-t border-[#245A48]/70">
          <p className="text-xs text-[#C9C0AE] mb-3">Resto del grupo</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-sm">
            {extraRows.map((e) => (
              <div
                key={e.player.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#113328]/70 border border-[#245A48]/60"
              >
                <span className="truncate text-[#FBF7EE]">
                  <span className="font-mono-nums text-[#E5B34A] mr-1.5">{e.rank}.</span>
                  {e.player.name}
                </span>
                <span className="font-mono-nums text-[#C9C0AE] shrink-0">
                  {e.score.toLocaleString('es-MX')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
