import React, { useState } from 'react';
import { Minus, Plus, RotateCcw, SkipForward, X } from 'lucide-react';
import { getPlayerScoreTotal } from '../lib/storage';
import type { TournamentState } from '../types/tournament';

interface McDrawerProps {
  open: boolean;
  state: TournamentState;
  onClose: () => void;
  onAdjustScore: (playerId: string, delta: number) => void;
  onSkipToScoreboard: () => void;
  onOpenPodium: () => void;
  onRestartTournament: () => void;
}

export const McDrawer: React.FC<McDrawerProps> = ({
  open,
  state,
  onClose,
  onAdjustScore,
  onSkipToScoreboard,
  onOpenPodium,
  onRestartTournament,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05100C]/75 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-[#0E2B22] border-l border-[#245A48] p-6 overflow-y-auto flex flex-col gap-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#245A48] pb-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#FBF7EE]">
              Panel del Maestro
            </h2>
            <p className="text-xs text-[#C9C0AE]">Atajos y ajustes rápidos en vivo</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="p-2 rounded-xl text-[#C9C0AE] hover:text-[#FBF7EE] hover:bg-[#184436]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Keyboard shortcuts */}
        <section className="flex flex-col gap-2.5">
          <h3 className="text-sm font-semibold text-[#E5B34A]">Atajos de teclado</h3>
          <div className="grid grid-cols-1 gap-1.5 text-sm">
            {[
              ['Espacio / Enter', 'Iniciar turno o avanzar'],
              ['P', 'Pausar / reanudar reloj'],
              ['R', 'Repetir turno actual'],
              ['M', 'Silenciar / activar audio'],
              ['F', 'Pantalla completa (proyector)'],
              ['Shift + H', 'Abrir / cerrar este panel'],
            ].map(([key, desc]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-3 py-1.5 border-b border-[#245A48]/40"
              >
                <kbd className="font-mono text-xs px-2 py-0.5 rounded bg-[#071913] text-[#F4CB6E] border border-[#245A48] whitespace-nowrap">
                  {key}
                </kbd>
                <span className="text-[#C9C0AE] text-right">{desc}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Quick MC Actions */}
        {state.phase !== 'HOME' && state.phase !== 'SETUP' && (
          <section className="flex flex-col gap-2.5">
            <h3 className="text-sm font-semibold text-[#E5B34A]">Control de flujo</h3>
            <div className="flex flex-wrap gap-2">
              {state.mode === 'puntos' && (
                <button
                  type="button"
                  onClick={() => {
                    onSkipToScoreboard();
                    onClose();
                  }}
                  className="py-2 px-3.5 rounded-xl bg-[#184436] hover:bg-[#245A48] text-xs font-semibold text-[#FBF7EE] flex items-center gap-1.5"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Ir al marcador
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onOpenPodium();
                  onClose();
                }}
                className="py-2 px-3.5 rounded-xl bg-[#184436] hover:bg-[#245A48] text-xs font-semibold text-[#FBF7EE]"
              >
                Ir al podio
              </button>
            </div>
          </section>
        )}

        {/* Live score adjustment */}
        {state.mode === 'puntos' && state.phase !== 'HOME' && state.phase !== 'SETUP' && (
          <section className="flex flex-col gap-2.5">
            <h3 className="text-sm font-semibold text-[#E5B34A]">
              Ajuste manual (±50 pts)
            </h3>
            <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
              {state.players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#071913]/60 border border-[#245A48]/60"
                >
                  <span className="text-sm font-semibold text-[#FBF7EE] truncate">
                    {p.name}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onAdjustScore(p.id, -50)}
                      aria-label={`Restar 50 puntos a ${p.name}`}
                      className="p-1 rounded-lg bg-[#C82D3B]/30 hover:bg-[#C82D3B]/60 text-[#FBF7EE]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono-nums text-xs text-[#E5B34A] w-14 text-center">
                      {getPlayerScoreTotal(state, p.id)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAdjustScore(p.id, 50)}
                      aria-label={`Sumar 50 puntos a ${p.name}`}
                      className="p-1 rounded-lg bg-[#2EB67D]/30 hover:bg-[#2EB67D]/60 text-[#FBF7EE]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Media folder reminder */}
        <section className="flex flex-col gap-2 text-xs text-[#C9C0AE] border-t border-[#245A48] pt-4">
          <h3 className="text-sm font-semibold text-[#E5B34A]">Carpeta media opcional</h3>
          <p>
            Si agregas MP3 o fotos en <code className="font-mono text-[#FBF7EE]">public/media/</code> (antes de compilar) o en <code className="font-mono text-[#FBF7EE]">media/</code> (en la versión estática), se cargan automáticamente. Si faltan, la app usa audio y arte integrados.
          </p>
        </section>

        {/* Safe Reset */}
        <div className="mt-auto pt-4 border-t border-[#245A48]">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-3 px-4 rounded-2xl bg-[#C82D3B]/20 hover:bg-[#C82D3B]/35 border border-[#C82D3B]/60 text-[#F9D8DC] font-semibold text-sm flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reiniciar todo el torneo
            </button>
          ) : (
            <div className="flex flex-col gap-2.5 p-3 rounded-2xl bg-[#C82D3B]/20 border border-[#C82D3B]">
              <p className="text-xs text-[#FBF7EE] text-center font-semibold">
                ¿Seguro? Se borrarán los puntos guardados.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 py-2 rounded-xl bg-[#113328] text-xs font-semibold text-[#FBF7EE]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onRestartTournament();
                    onClose();
                  }}
                  className="flex-1 py-2 rounded-xl bg-[#C82D3B] text-xs font-bold text-[#FBF7EE]"
                >
                  Sí, reiniciar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
