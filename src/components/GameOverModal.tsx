import { AlertOctagon, Car, Clock, Coins, Fuel, Home, RotateCcw, Trophy } from 'lucide-react';
import { DIFFICULTIES, ROUTES, VEHICLES, WEATHER_META } from '../game/constants';
import { GameOverReason, GameOverSummary, LeaderboardEntry } from '../game/types';

interface GameOverModalProps {
  summary: GameOverSummary;
  leaderboard: LeaderboardEntry[];
  onReplay: () => void;
  onOpenGarage: () => void;
  onBackToMenu: () => void;
}

const REASON_META: Record<
  GameOverReason,
  { title: string; subtitle: string; colorClass: string }
> = {
  fuel: {
    title: 'Panne sèche !',
    subtitle: 'Votre réservoir est vide. Attrapez les bidons verts en route (+1 Vie en bonus).',
    colorClass: 'text-rose-400',
  },
  collision: {
    title: 'Véhicule immobilisé !',
    subtitle: 'Utilisez les 4 voies ou glissez votre doigt pour esquiver plus facilement.',
    colorClass: 'text-amber-400',
  },
  time: {
    title: 'Fin du chrono !',
    subtitle: 'Activez le Boost pour atteindre le prochain objectif plus vite.',
    colorClass: 'text-sky-400',
  },
};

export function GameOverModal({
  summary,
  leaderboard,
  onReplay,
  onOpenGarage,
  onBackToMenu,
}: GameOverModalProps) {
  const meta = REASON_META[summary.reason];
  const route = ROUTES[summary.routeId];
  const vehicle = VEHICLES[summary.vehicleId];
  const diff = DIFFICULTIES[summary.difficultyId];

  return (
    <div
      className="fixed inset-0 z-40 bg-slate-950/90 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto console-panel border border-slate-600/80 rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
        {/* Header & Reason */}
        <div className="text-center flex flex-col items-center gap-1.5">
          <div className="relative">
            <img
              src="/motard-avatar.png"
              alt="Pilote"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-xl object-cover border-2 border-[#FACC15]/80 shadow-lg"
            />
            <div className={`absolute -bottom-1 -right-1 p-1 rounded-full bg-slate-900 border border-slate-700 ${meta.colorClass}`}>
              {summary.reason === 'fuel' ? (
                <Fuel className="w-3.5 h-3.5" />
              ) : summary.reason === 'time' ? (
                <Clock className="w-3.5 h-3.5" />
              ) : (
                <AlertOctagon className="w-3.5 h-3.5" />
              )}
            </div>
          </div>
          <div className="text-xs font-bold tracking-wide text-[#FACC15] mt-1">
            {summary.playerName || 'Pilote'} · {summary.isFreeRoam ? 'Mode Libre' : `Niveau ${summary.level}`}
          </div>
          <h2 id="gameover-title" className="console-title text-2xl sm:text-3xl text-white">
            {meta.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-snug">{meta.subtitle}</p>
        </div>

        {/* Points Earned into Shop Wallet */}
        <div className="bg-emerald-500/12 border border-emerald-400/45 rounded-xl px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm">
          <span className="text-emerald-200 font-semibold flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-[#FACC15]" />
            Points ajoutés à ta cagnotte
          </span>
          <span className="font-mono-num font-extrabold text-[#FACC15]">
            +{summary.earnedWalletPoints.toLocaleString('fr-FR')} pts
          </span>
        </div>

        {/* New Record Callout */}
        {summary.isNewRecord && (
          <div className="bg-amber-500/15 border border-amber-400/60 rounded-xl px-4 py-2 flex items-center justify-center gap-2 text-amber-300 console-badge text-sm">
            <Trophy className="w-4 h-4 shrink-0" />
            <span>Nouveau record personnel !</span>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-[#111722] border border-slate-800 rounded-xl p-3">
            <div className="text-xs text-slate-400">Score course</div>
            <div className="font-mono-num text-xl font-bold text-white mt-0.5">
              {summary.score.toLocaleString('fr-FR')}
            </div>
          </div>
          <div className="bg-[#111722] border border-slate-800 rounded-xl p-3">
            <div className="text-xs text-slate-400">Distance</div>
            <div className="font-mono-num text-xl font-bold text-sky-300 mt-0.5">
              {summary.distanceKm.toFixed(2)} km
            </div>
          </div>
          <div className="bg-[#111722] border border-slate-800 rounded-xl p-3">
            <div className="text-xs text-slate-400">Cagnotte totale</div>
            <div className="font-mono-num text-base font-bold text-[#FACC15] mt-0.5">
              {summary.newWalletBalance.toLocaleString('fr-FR')} pts
            </div>
          </div>
          <div className="bg-[#111722] border border-slate-800 rounded-xl p-3">
            <div className="text-xs text-slate-400">{route.threatName} dispersés</div>
            <div className="font-mono-num text-base font-bold text-emerald-400 mt-0.5">
              {summary.troublemakersCleared}
            </div>
          </div>
        </div>

        {/* Local Top 5 Leaderboard */}
        {leaderboard.length > 0 && (
          <div className="bg-[#111722] border border-slate-800 rounded-xl p-3 flex flex-col gap-1.5">
            <div className="text-xs font-bold text-slate-300 flex items-center justify-between pb-1 border-b border-slate-800">
              <span className="flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-[#FACC15]" />
                Classement local (Top 5)
              </span>
              <span className="text-[11px] text-slate-500">Dist. · Score</span>
            </div>
            {leaderboard.map((entry, idx) => (
              <div
                key={entry.id}
                className="flex items-center justify-between text-xs px-2 py-1 rounded text-slate-300"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`font-mono-num font-bold w-4 ${
                      idx === 0 ? 'text-[#FACC15]' : 'text-slate-500'
                    }`}
                  >
                    {idx + 1}.
                  </span>
                  <span className="truncate font-semibold">{entry.playerName}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono-num">
                  <span className="text-slate-400">{entry.distanceKm.toFixed(1)} km</span>
                  <span className="font-bold text-[#FACC15]">
                    {entry.score.toLocaleString('fr-FR')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Run Context */}
        <div className="text-[11px] text-slate-400 text-center">
          {route.cityLabel} · {WEATHER_META[summary.weather].shortLabel} · {vehicle.name} · {diff.name}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onReplay}
            className="w-full min-h-[48px] py-3 px-4 rounded-xl console-cta border-b-4 border-amber-700 text-slate-950 font-display text-base flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 stroke-[2.5]" />
            Réessayer
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenGarage}
              className="min-h-[42px] py-2.5 px-3 rounded-xl bg-sky-600/25 hover:bg-sky-600/35 border border-sky-400/50 text-sky-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Car className="w-4 h-4" />
              Boutique Auto
            </button>
            <button
              type="button"
              onClick={onBackToMenu}
              className="min-h-[42px] py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
