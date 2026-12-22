import React, { useState } from 'react';
import {
  Check,
  Plus,
  Shuffle,
  Swords,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import {
  CATEGORY_LABEL,
  DEFAULT_MIXED_GAMES,
  GAME_CATEGORIES,
  GAMES_CATALOG,
} from '../data/gamesCatalog';
import { makePlayer } from '../lib/storage';
import type {
  GameCategory,
  GameId,
  Player,
  PrizeConfig,
  TournamentMode,
  TournamentSettings,
} from '../types/tournament';

interface SetupScreenProps {
  mode: TournamentMode;
  players: Player[];
  settings: TournamentSettings;
  onChangeMode: (mode: TournamentMode) => void;
  onChangePlayers: (players: Player[]) => void;
  onChangeSettings: (settings: TournamentSettings) => void;
  onStartTournament: () => void;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({
  mode,
  players,
  settings,
  onChangeMode,
  onChangePlayers,
  onChangeSettings,
  onStartTournament,
}) => {
  const [newName, setNewName] = useState('');
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'non_memory' | GameCategory>('all');

  const addPlayer = () => {
    const trimmed = newName.trim();
    if (!trimmed || players.length >= 40) return;
    onChangePlayers([...players, makePlayer(trimmed, players.length)]);
    setNewName('');
  };

  const removePlayer = (id: string) => {
    if (players.length <= 2) return;
    onChangePlayers(players.filter((p) => p.id !== id));
  };

  const renamePlayer = (id: string, name: string) => {
    onChangePlayers(
      players.map((p, idx) =>
        p.id === id
          ? {
              ...makePlayer(name || `Jugador ${idx + 1}`, idx),
              id: p.id,
              accentHex: p.accentHex,
            }
          : p
      )
    );
  };

  const shufflePlayers = () => {
    const copy = [...players];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    onChangePlayers(copy);
  };

  const applyBulk = () => {
    const names = bulkText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 40);
    if (names.length >= 2) {
      onChangePlayers(names.map((n, i) => makePlayer(n, i)));
    }
    setBulkOpen(false);
    setBulkText('');
  };

  const toggleGame = (gameId: GameId) => {
    const exists = settings.selectedGames.includes(gameId);
    if (exists && settings.selectedGames.length <= 1) return;
    const next = exists
      ? settings.selectedGames.filter((g) => g !== gameId)
      : [...settings.selectedGames, gameId];
    onChangeSettings({ ...settings, selectedGames: next });
  };

  const updatePrize = (key: keyof PrizeConfig, value: string) => {
    onChangeSettings({
      ...settings,
      prizes: { ...settings.prizes, [key]: value },
    });
  };

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-8 animate-pop-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#245A48] pb-5">
        <div>
          <p className="text-sm text-[#E5B34A] font-medium">
            Configuración rápida · De 2 a 40 jugadores
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-[#FBF7EE] mt-1">
            Prepara la noche
          </h2>
        </div>

        <button
          type="button"
          onClick={onStartTournament}
          className="py-4 px-8 rounded-2xl bg-[#E5B34A] hover:bg-[#F4CB6E] text-[#0B241C] font-bold text-xl transition-transform active:scale-95 shadow-lg whitespace-nowrap shrink-0"
        >
          Empezar torneo
        </button>
      </div>

      {/* Mode Switch */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onChangeMode('puntos')}
          className={`p-5 rounded-3xl border text-left transition-all flex items-start gap-4 ${
            mode === 'puntos'
              ? 'bg-[#184436] border-[#E5B34A] shadow-[0_0_24px_rgba(229,179,74,0.16)]'
              : 'bg-[#113328]/70 border-[#245A48] hover:border-[#367861]'
          }`}
        >
          <div className="p-3 rounded-2xl bg-[#E5B34A]/20 text-[#F4CB6E] shrink-0">
            <Trophy className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-display text-2xl font-bold text-[#FBF7EE]">
              Modo Puntos
            </h3>
            <p className="text-sm text-[#C9C0AE] mt-1">
              Todos juegan todas las rondas. Marcador acumulado animado al final de cada juego.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChangeMode('duelo')}
          className={`p-5 rounded-3xl border text-left transition-all flex items-start gap-4 ${
            mode === 'duelo'
              ? 'bg-[#184436] border-[#E5B34A] shadow-[0_0_24px_rgba(229,179,74,0.16)]'
              : 'bg-[#113328]/70 border-[#245A48] hover:border-[#367861]'
          }`}
        >
          <div className="p-3 rounded-2xl bg-[#C82D3B]/25 text-[#F9D8DC] shrink-0">
            <Swords className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-display text-2xl font-bold text-[#FBF7EE]">
              Modo Duelo 1 vs 1
            </h3>
            <p className="text-sm text-[#C9C0AE] mt-1">
              Eliminación directa con pases automáticos, misma semilla para ambos y duelo por el 3.er lugar.
            </p>
          </div>
        </button>
      </div>

      {/* Main 2-column setup */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Players Column */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#E5B34A]" />
              <h3 className="text-xl font-bold text-[#FBF7EE]">
                Jugadores ({players.length}/40)
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={shufflePlayers}
                className="py-2 px-3.5 rounded-xl bg-[#113328] hover:bg-[#184436] border border-[#245A48] text-xs font-semibold text-[#FBF7EE] flex items-center gap-1.5 whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Mezclar orden
              </button>
              <button
                type="button"
                onClick={() => setBulkOpen((v) => !v)}
                className="py-2 px-3.5 rounded-xl bg-[#113328] hover:bg-[#184436] border border-[#245A48] text-xs font-semibold text-[#FBF7EE] whitespace-nowrap"
              >
                Pegar lista
              </button>
            </div>
          </div>

          {bulkOpen && (
            <div className="p-4 rounded-2xl bg-[#071913]/80 border border-[#E5B34A]/50 flex flex-col gap-3">
              <textarea
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                rows={4}
                placeholder="Escribe o pega nombres separados por comas o renglones…"
                className="w-full rounded-xl bg-[#113328] border border-[#245A48] px-3 py-2 text-sm text-[#FBF7EE] placeholder:text-[#C9C0AE]/60"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBulkOpen(false)}
                  className="py-2 px-4 rounded-xl text-xs font-semibold text-[#C9C0AE]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={applyBulk}
                  className="py-2 px-4 rounded-xl bg-[#E5B34A] text-[#0B241C] text-xs font-bold"
                >
                  Aplicar lista
                </button>
              </div>
            </div>
          )}

          {/* Add new player input */}
          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addPlayer();
              }}
              maxLength={28}
              placeholder="Agregar nombre (ej. Prima Fer)…"
              className="flex-1 rounded-2xl bg-[#071913]/80 border border-[#245A48] px-4 py-3 text-base text-[#FBF7EE] placeholder:text-[#C9C0AE]/60"
            />
            <button
              type="button"
              onClick={addPlayer}
              disabled={!newName.trim() || players.length >= 40}
              className="px-5 py-3 rounded-2xl bg-[#2EB67D] hover:bg-[#259b69] disabled:opacity-40 text-[#0B241C] font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-5 h-5" />
              Agregar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[370px] overflow-y-auto pr-1">
            {players.map((player, idx) => (
              <div
                key={player.id}
                className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-[#113328]/85 border border-[#245A48]"
              >
                <span className="font-mono-nums text-xs text-[#E5B34A] w-5 shrink-0">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  value={player.name}
                  onChange={(e) => renamePlayer(player.id, e.target.value)}
                  aria-label={`Nombre jugador ${idx + 1}`}
                  className="flex-1 min-w-0 bg-transparent text-[#FBF7EE] font-semibold text-base focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => removePlayer(player.id)}
                  disabled={players.length <= 2}
                  aria-label={`Quitar ${player.name}`}
                  className="p-1.5 rounded-lg text-[#C9C0AE] hover:text-[#F9D8DC] hover:bg-[#C82D3B]/30 disabled:opacity-25 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          <p className="text-xs text-[#C9C0AE]">
            Fotos opcionales en <code className="font-mono text-[#E5B34A]">media/03_jugadores/</code> con minúsculas y sin acentos (ej. <code className="font-mono">tia_lupita.jpg</code>).
          </p>
        </div>

        {/* Games & Options Column */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Games selector with category filter */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-xl font-bold text-[#FBF7EE]">
                Juegos ({settings.selectedGames.length}/{GAMES_CATALOG.length})
              </h3>
              <span className="text-xs text-[#C9C0AE]">
                {settings.selectedGames.length} {settings.selectedGames.length === 1 ? 'ronda elegida' : 'rondas elegidas'}
              </span>
            </div>

            {/* Category filter tabs */}
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar juegos por tipo">
              {[
                { id: 'all' as const, label: 'Todos', count: GAMES_CATALOG.length },
                {
                  id: 'non_memory' as const,
                  label: 'Sin memoria',
                  count: GAMES_CATALOG.filter((g) => g.category !== 'memoria').length,
                },
                ...GAME_CATEGORIES.map((c) => ({
                  id: c.id,
                  label: c.label,
                  count: GAMES_CATALOG.filter((g) => g.category === c.id).length,
                })),
              ].map((tab) => {
                const active = categoryFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#E5B34A] text-[#0B241C]'
                        : 'bg-[#113328] text-[#C9C0AE] hover:text-[#FBF7EE] hover:bg-[#184436]'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>

            {/* Quick selection presets */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#E5B34A]">
              <button
                type="button"
                onClick={() =>
                  onChangeSettings({ ...settings, selectedGames: [...DEFAULT_MIXED_GAMES] })
                }
                className="hover:underline whitespace-nowrap"
              >
                Mix variado (6)
              </button>
              <span className="text-[#245A48]" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() =>
                  onChangeSettings({
                    ...settings,
                    selectedGames: GAMES_CATALOG.filter((g) => g.category !== 'memoria').map(
                      (g) => g.id
                    ),
                  })
                }
                className="hover:underline whitespace-nowrap"
              >
                Sin memoria (5)
              </button>
              <span className="text-[#245A48]" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() =>
                  onChangeSettings({
                    ...settings,
                    selectedGames: GAMES_CATALOG.filter((g) => g.category === 'memoria').map(
                      (g) => g.id
                    ),
                  })
                }
                className="hover:underline whitespace-nowrap"
              >
                Solo memoria (4)
              </button>
              <span className="text-[#245A48]" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() =>
                  onChangeSettings({
                    ...settings,
                    selectedGames: GAMES_CATALOG.map((g) => g.id),
                  })
                }
                className="hover:underline whitespace-nowrap"
              >
                Los 9
              </button>
              {categoryFilter !== 'all' && categoryFilter !== 'non_memory' && (
                <>
                  <span className="text-[#245A48]" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSettings({
                        ...settings,
                        selectedGames: GAMES_CATALOG.filter(
                          (g) => g.category === categoryFilter
                        ).map((g) => g.id),
                      })
                    }
                    className="hover:underline whitespace-nowrap font-semibold"
                  >
                    Solo {CATEGORY_LABEL[categoryFilter]}
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pr-1">
              {GAMES_CATALOG.filter((g) => {
                if (categoryFilter === 'all') return true;
                if (categoryFilter === 'non_memory') return g.category !== 'memoria';
                return g.category === categoryFilter;
              }).map((g) => {
                const active = settings.selectedGames.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => toggleGame(g.id)}
                    className={`px-4 py-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all ${
                      active
                        ? 'bg-[#184436] border-[#E5B34A]/80 text-[#FBF7EE]'
                        : 'bg-[#071913]/55 border-[#245A48]/70 text-[#C9C0AE] hover:border-[#367861]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-base truncate">{g.title}</div>
                      <div className="text-xs text-[#C9C0AE] truncate">
                        {CATEGORY_LABEL[g.category]} · {g.originalRef}
                      </div>
                    </div>
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                        active ? 'bg-[#E5B34A] text-[#0B241C]' : 'border border-[#245A48]'
                      }`}
                    >
                      {active && <Check className="w-4 h-4" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Duration & Multiplier */}
          <div className="p-4 rounded-2xl bg-[#113328]/70 border border-[#245A48] flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="duration-range" className="text-sm font-semibold text-[#FBF7EE]">
                Duración por turno
              </label>
              <span className="font-mono-nums font-bold text-lg text-[#E5B34A]">
                {settings.durationSec} s
              </span>
            </div>
            <input
              id="duration-range"
              type="range"
              min={30}
              max={45}
              step={1}
              value={settings.durationSec}
              onChange={(e) =>
                onChangeSettings({ ...settings, durationSec: Number(e.target.value) })
              }
              className="w-full accent-[#E5B34A]"
            />

            {mode === 'puntos' && (
              <label className="flex items-center justify-between gap-3 pt-2 border-t border-[#245A48]/70 cursor-pointer">
                <span className="text-sm text-[#FBF7EE]">
                  Última ronda con bono ×1.25
                </span>
                <input
                  type="checkbox"
                  checked={settings.finalMultiplier}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, finalMultiplier: e.target.checked })
                  }
                  className="w-5 h-5 accent-[#E5B34A]"
                />
              </label>
            )}
          </div>

          {/* Prizes */}
          <div className="flex flex-col gap-2.5">
            <h3 className="text-sm font-semibold text-[#E5B34A]">Premios del podio</h3>
            <input
              type="text"
              value={settings.prizes.first}
              onChange={(e) => updatePrize('first', e.target.value)}
              placeholder="1.° lugar"
              className="rounded-xl bg-[#071913]/80 border border-[#245A48] px-3.5 py-2.5 text-sm text-[#FBF7EE]"
            />
            <input
              type="text"
              value={settings.prizes.second}
              onChange={(e) => updatePrize('second', e.target.value)}
              placeholder="2.° lugar"
              className="rounded-xl bg-[#071913]/80 border border-[#245A48] px-3.5 py-2.5 text-sm text-[#FBF7EE]"
            />
            <input
              type="text"
              value={settings.prizes.third}
              onChange={(e) => updatePrize('third', e.target.value)}
              placeholder="3.er lugar"
              className="rounded-xl bg-[#071913]/80 border border-[#245A48] px-3.5 py-2.5 text-sm text-[#FBF7EE]"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
