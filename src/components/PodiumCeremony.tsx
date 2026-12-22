import React, { useEffect, useState } from 'react';
import { Award, Download, RotateCcw, Trophy } from 'lucide-react';
import { BUILTIN_IMAGES } from '../data/gamesCatalog';
import { getDuelPodium, getRankedPlayers } from '../lib/storage';
import type { Player, TournamentState } from '../types/tournament';
import { ConfettiBurst } from './ConfettiBurst';
import { PlayerAvatar, SmartImage } from './SmartMedia';

interface PodiumCeremonyProps {
  state: TournamentState;
  onRestart: () => void;
  onExportJson: () => void;
  playFx: (fx: 'drum' | 'fanfare') => void;
}

interface PodiumSlot {
  place: 1 | 2 | 3;
  player: Player | null;
  score: number | null;
  prize: string;
}

export const PodiumCeremony: React.FC<PodiumCeremonyProps> = ({
  state,
  onRestart,
  onExportJson,
  playFx,
}) => {
  const [revealStep, setRevealStep] = useState(0); // 0 none, 1 third, 2 second, 3 champion!

  const slots: PodiumSlot[] = (() => {
    if (state.mode === 'duelo') {
      const { first, second, third } = getDuelPodium(state);
      return [
        { place: 1, player: first, score: null, prize: state.settings.prizes.first },
        { place: 2, player: second, score: null, prize: state.settings.prizes.second },
        { place: 3, player: third, score: null, prize: state.settings.prizes.third },
      ];
    }
    const ranked = getRankedPlayers(state);
    return [
      {
        place: 1,
        player: ranked[0]?.player ?? null,
        score: ranked[0]?.score ?? null,
        prize: state.settings.prizes.first,
      },
      {
        place: 2,
        player: ranked[1]?.player ?? null,
        score: ranked[1]?.score ?? null,
        prize: state.settings.prizes.second,
      },
      {
        place: 3,
        player: ranked[2]?.player ?? null,
        score: ranked[2]?.score ?? null,
        prize: state.settings.prizes.third,
      },
    ];
  })();

  const first = slots[0];
  const second = slots[1];
  const third = slots[2];

  useEffect(() => {
    playFx('drum');
    const t1 = window.setTimeout(() => setRevealStep(1), 650);
    const t2 = window.setTimeout(() => setRevealStep(2), 1650);
    const t3 = window.setTimeout(() => {
      setRevealStep(3);
      playFx('fanfare');
    }, 2800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const revealAllNow = () => {
    if (revealStep < 3) {
      setRevealStep(3);
      playFx('fanfare');
    }
  };

  return (
    <div
      className="relative w-full max-w-5xl mx-auto flex flex-col items-center gap-8 animate-pop-in"
      onClick={revealAllNow}
    >
      <ConfettiBurst active={revealStep >= 3} count={64} />

      <div className="text-center">
        <p className="text-sm text-[#E5B34A] font-medium">
          Ceremonia de premiación · {state.mode === 'duelo' ? 'Torneo de Duelo' : 'Torneo por Puntos'}
        </p>
        <h2 className="font-display text-4xl sm:text-6xl font-bold text-[#FBF7EE] mt-2">
          Podio de Nochebuena
        </h2>
      </div>

      {/* Podium Columns: 2nd - 1st - 3rd */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-end w-full">
        {/* 2nd Place */}
        <div
          className={`order-2 md:order-1 transition-all duration-500 ${
            revealStep >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          {second.player && (
            <div className="rounded-3xl bg-[#113328]/90 border border-[#C9C0AE]/60 p-6 flex flex-col items-center text-center gap-3">
              <Award className="w-8 h-8 text-[#D8CFC0]" />
              <span className="font-mono-nums text-sm font-bold text-[#D8CFC0]">2.° lugar</span>
              <PlayerAvatar player={second.player} sizeClass="w-20 h-20" textClass="text-3xl" />
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#FBF7EE]">
                {second.player.name}
              </h3>
              {second.score !== null && (
                <p className="font-mono-nums text-xl text-[#E5B34A]">
                  {second.score.toLocaleString('es-MX')} pts
                </p>
              )}
              <div className="w-20 h-20 rounded-2xl overflow-hidden border border-[#245A48] mt-1">
                <SmartImage
                  primarySrc="/media/06_podio/premio_2.jpg"
                  fallbackSrc={BUILTIN_IMAGES.emblemNochebuena}
                  alt="Premio segundo lugar"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-sm text-[#C9C0AE]">{second.prize}</p>
            </div>
          )}
        </div>

        {/* 1st Place Champion */}
        <div
          className={`order-1 md:order-2 transition-all duration-700 ${
            revealStep >= 3 ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-90 translate-y-10'
          }`}
        >
          {first.player && (
            <div className="rounded-3xl bg-[#184436] border-2 border-[#E5B34A] p-7 sm:p-8 flex flex-col items-center text-center gap-3.5 shadow-[0_0_48px_rgba(229,179,74,0.28)]">
              <Trophy className="w-11 h-11 text-[#F4CB6E]" />
              <span className="font-mono-nums text-sm font-bold text-[#F4CB6E]">
                1.° lugar · Campeón
              </span>
              <PlayerAvatar
                player={first.player}
                sizeClass="w-24 h-24 sm:w-28 sm:h-28"
                textClass="text-4xl"
                className="ring-4 ring-[#F4CB6E]"
              />
              <h3 className="font-display text-3xl sm:text-4xl font-bold text-[#FBF7EE]">
                {first.player.name}
              </h3>
              {first.score !== null && (
                <p className="font-mono-nums text-2xl font-bold text-[#F4CB6E]">
                  {first.score.toLocaleString('es-MX')} pts
                </p>
              )}
              <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-[#E5B34A]/70 mt-1">
                <SmartImage
                  primarySrc="/media/06_podio/premio_1.jpg"
                  fallbackSrc={BUILTIN_IMAGES.prizeCanasta}
                  alt="Premio primer lugar"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-base font-semibold text-[#FBF7EE]">{first.prize}</p>
            </div>
          )}
        </div>

        {/* 3rd Place */}
        <div
          className={`order-3 transition-all duration-500 ${
            revealStep >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          {third.player ? (
            <div className="rounded-3xl bg-[#113328]/90 border border-[#B87B3A]/70 p-6 flex flex-col items-center text-center gap-3">
              <Award className="w-7 h-7 text-[#D99B52]" />
              <span className="font-mono-nums text-sm font-bold text-[#D99B52]">3.er lugar</span>
              <PlayerAvatar player={third.player} sizeClass="w-18 h-18" textClass="text-2xl" />
              <h3 className="font-display text-2xl font-bold text-[#FBF7EE]">
                {third.player.name}
              </h3>
              {third.score !== null && (
                <p className="font-mono-nums text-lg text-[#E5B34A]">
                  {third.score.toLocaleString('es-MX')} pts
                </p>
              )}
              <div className="w-20 h-20 rounded-2xl overflow-hidden border border-[#245A48] mt-1">
                <SmartImage
                  primarySrc="/media/06_podio/premio_3.jpg"
                  fallbackSrc={BUILTIN_IMAGES.emblemNochebuena}
                  alt="Premio tercer lugar"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-sm text-[#C9C0AE]">{third.prize}</p>
            </div>
          ) : (
            <div className="rounded-3xl bg-[#113328]/40 border border-dashed border-[#245A48] p-6 text-center text-sm text-[#C9C0AE]">
              Solo 2 participantes en este duelo
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onExportJson();
          }}
          className="py-3 px-6 rounded-2xl bg-[#113328] hover:bg-[#184436] border border-[#245A48] text-[#FBF7EE] font-semibold text-base flex items-center gap-2 whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          Guardar resultados
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRestart();
          }}
          className="py-3 px-7 rounded-2xl bg-[#E5B34A] hover:bg-[#F4CB6E] text-[#0B241C] font-bold text-base flex items-center gap-2 shadow-lg whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          Nuevo torneo
        </button>
      </div>
    </div>
  );
};
