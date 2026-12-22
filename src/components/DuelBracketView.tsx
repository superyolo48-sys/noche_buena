import React from 'react';
import { ArrowRight, Trophy } from 'lucide-react';
import { GAME_BY_ID } from '../data/gamesCatalog';
import { getNextPlayableDuelMatch } from '../lib/storage';
import type { DuelMatch, Player, TournamentState } from '../types/tournament';

interface DuelBracketViewProps {
  state: TournamentState;
  onStartMatch: (matchId: string) => void;
  onOpenPodium: () => void;
}

export const DuelBracketView: React.FC<DuelBracketViewProps> = ({
  state,
  onStartMatch,
  onOpenPodium,
}) => {
  const byId = (id: string | null): Player | undefined =>
    state.players.find((p) => p.id === id);

  const nextMatch = getNextPlayableDuelMatch(state.bracketMatches);
  const finalMatch = state.bracketMatches.find(
    (m) => !m.nextMatchId && !m.isThirdPlaceMatch
  );
  const thirdMatch = state.bracketMatches.find((m) => m.isThirdPlaceMatch);
  const tournamentComplete =
    Boolean(finalMatch?.winnerId) && (!thirdMatch || Boolean(thirdMatch.winnerId));

  const stagesMap = new Map<number, DuelMatch[]>();
  state.bracketMatches
    .filter((m) => !m.isThirdPlaceMatch)
    .forEach((m) => {
      const list = stagesMap.get(m.stageIndex) ?? [];
      list.push(m);
      stagesMap.set(m.stageIndex, list);
    });
  const stageKeys = Array.from(stagesMap.keys()).sort((a, b) => a - b);

  const renderMatchCard = (match: DuelMatch) => {
    const pA = byId(match.playerAId);
    const pB = byId(match.playerBId);
    const isNext = nextMatch?.id === match.id;
    const game = GAME_BY_ID[match.gameId];

    return (
      <div
        key={match.id}
        className={`rounded-2xl p-3.5 border flex flex-col gap-2 transition-all ${
          isNext
            ? 'bg-[#184436] border-[#E5B34A] shadow-[0_0_24px_rgba(229,179,74,0.22)]'
            : 'bg-[#113328]/85 border-[#245A48]'
        }`}
      >
        <div className="flex items-center justify-between text-xs text-[#C9C0AE] gap-2">
          <span className="truncate">{game?.shortTitle ?? 'Memoria'}</span>
          {match.isBye ? (
            <span className="text-[#E5B34A] shrink-0">Pase directo</span>
          ) : isNext ? (
            <span className="text-[#F4CB6E] font-semibold shrink-0">Siguiente</span>
          ) : match.winnerId ? (
            <span className="text-[#2EB67D] shrink-0">Listo</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <div
            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-semibold ${
              match.winnerId && match.winnerId === match.playerAId
                ? 'bg-[#2EB67D]/20 text-[#FBF7EE] ring-1 ring-[#2EB67D]/60'
                : 'bg-[#071913]/60 text-[#FBF7EE]'
            }`}
          >
            <span className="truncate">{pA ? pA.name : 'Por definir'}</span>
            <span className="font-mono-nums text-[#E5B34A] shrink-0">
              {match.scoreA ? match.scoreA.totalPoints : match.isBye ? '—' : ''}
            </span>
          </div>

          <div
            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-semibold ${
              match.winnerId && match.winnerId === match.playerBId
                ? 'bg-[#2EB67D]/20 text-[#FBF7EE] ring-1 ring-[#2EB67D]/60'
                : 'bg-[#071913]/60 text-[#C9C0AE]'
            }`}
          >
            <span className="truncate">
              {match.isBye ? 'Sin rival (pasa directo)' : pB ? pB.name : 'Por definir'}
            </span>
            <span className="font-mono-nums text-[#E5B34A] shrink-0">
              {match.scoreB ? match.scoreB.totalPoints : ''}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-7 animate-pop-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#245A48] pb-5">
        <div>
          <p className="text-sm text-[#E5B34A] font-medium">
            Eliminatoria 1 contra 1 · Misma semilla para ambos
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-[#FBF7EE] mt-1">
            Llave de Duelos
          </h2>
        </div>

        {tournamentComplete ? (
          <button
            type="button"
            onClick={onOpenPodium}
            className="py-3.5 px-7 rounded-2xl bg-[#E5B34A] hover:bg-[#F4CB6E] text-[#0B241C] font-bold text-lg flex items-center justify-center gap-2 shadow-lg whitespace-nowrap shrink-0"
          >
            <Trophy className="w-5 h-5" />
            Ver podio top 3
          </button>
        ) : nextMatch ? (
          <button
            type="button"
            onClick={() => onStartMatch(nextMatch.id)}
            className="py-3.5 px-7 rounded-2xl bg-[#E5B34A] hover:bg-[#F4CB6E] text-[#0B241C] font-bold text-lg flex items-center justify-center gap-2 shadow-lg whitespace-nowrap shrink-0"
          >
            Iniciar {nextMatch.stageLabel}
            <ArrowRight className="w-5 h-5" />
          </button>
        ) : null}
      </div>

      {/* Horizontal scrollable bracket */}
      <div className="w-full overflow-x-auto pb-4">
        <div className="flex gap-6 min-w-max items-stretch">
          {stageKeys.map((sKey) => {
            const stageMatches = (stagesMap.get(sKey) ?? []).sort(
              (a, b) => a.matchIndex - b.matchIndex
            );
            const label = stageMatches[0]?.stageLabel ?? `Ronda ${sKey + 1}`;
            return (
              <div key={sKey} className="w-64 flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-[#E5B34A] text-center pb-1 border-b border-[#245A48]/70">
                  {label}
                </h3>
                <div className="flex-1 flex flex-col justify-around gap-4">
                  {stageMatches.map(renderMatchCard)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {thirdMatch && (
        <div className="max-w-xs">
          <h3 className="text-sm font-semibold text-[#E5B34A] mb-2">
            Duelo por el 3.er Lugar
          </h3>
          {renderMatchCard(thirdMatch)}
        </div>
      )}
    </div>
  );
};
