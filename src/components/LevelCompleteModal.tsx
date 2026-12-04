import { ArrowRight, Car, Coins, Home, Star, Trophy } from 'lucide-react';
import { ROUTES, TOTAL_LEVELS, WEATHER_META } from '../game/constants';
import { LevelCompleteSummary } from '../game/types';

interface LevelCompleteModalProps {
  summary: LevelCompleteSummary;
  onNextLevel: () => void;
  onOpenGarage: () => void;
  onBackToMenu: () => void;
}

export function LevelCompleteModal({
  summary,
  onNextLevel,
  onOpenGarage,
  onBackToMenu,
}: LevelCompleteModalProps) {
  const route = ROUTES[summary.routeId];
  const isFinalLegend = summary.level >= TOTAL_LEVELS;

  return (
    <div
      className="fixed inset-0 z-40 bg-slate-950/90 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-complete-title"
    >
      <div className="w-full max-w-md console-panel border-2 border-[#FACC15]/80 rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
        {/* Header & Stars */}
        <div className="text-center flex flex-col items-center gap-2">
          <div className="px-3 py-1 rounded-md bg-[#FACC15]/15 border border-[#FACC15]/50 text-[#FACC15] text-[11px] font-bold tracking-wider uppercase">
            {summary.chapterName} · Niveau {summary.level}/{TOTAL_LEVELS}
          </div>

          <h2
            id="level-complete-title"
            className="console-title text-2xl sm:text-3xl text-white leading-tight"
          >
            {isFinalLegend ? 'LÉGENDE DU KATANGA !' : 'NIVEAU RÉUSSI !'}
          </h2>

          {/* 3-Star Rating */}
          <div className="flex items-center justify-center gap-2 py-1">
            {[1, 2, 3].map((idx) => (
              <Star
                key={idx}
                className={`w-8 h-8 ${
                  idx <= summary.stars
                    ? 'text-[#FACC15] fill-[#FACC15] drop-shadow-[0_2px_10px_rgba(250,204,21,0.55)]'
                    : 'text-slate-700'
                }`}
              />
            ))}
          </div>

          <p className="text-xs sm:text-sm text-slate-300">
            {summary.levelTitle} · {route.cityLabel} ({WEATHER_META[summary.weather].shortLabel})
          </p>

          {summary.unlockedNewLevel && summary.nextLevel && (
            <div className="px-3.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-xs font-bold flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-emerald-300" />
              Niveau {summary.nextLevel} débloqué !
            </div>
          )}
        </div>

        {/* Points & Wallet Breakdown */}
        <div className="bg-[#0b111d] border border-slate-700/80 rounded-xl p-3.5 flex flex-col gap-2 text-xs sm:text-sm">
          <div className="flex items-center justify-between text-slate-300">
            <span>Points de course</span>
            <span className="font-mono-num font-semibold text-white">
              +{summary.runScore.toLocaleString('fr-FR')}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span>Prime Niveau {summary.level}</span>
            <span className="font-mono-num font-bold text-emerald-400">
              +{summary.levelRewardPoints.toLocaleString('fr-FR')}
            </span>
          </div>
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
            <span className="font-bold text-[#FACC15] flex items-center gap-1.5">
              <Coins className="w-4 h-4" />
              Total gagné
            </span>
            <span className="font-mono-num text-base font-extrabold text-[#FACC15]">
              +{summary.totalEarnedPoints.toLocaleString('fr-FR')} pts
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Cagnotte disponible (Boutique)</span>
            <span className="font-mono-num font-bold text-sky-300">
              {summary.newWalletBalance.toLocaleString('fr-FR')} pts
            </span>
          </div>
        </div>

        {/* Quick Run Stats */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="bg-[#111827] border border-slate-800 rounded-lg p-2">
            <div className="text-slate-400 text-[10px]">Distance</div>
            <div className="font-mono-num font-bold text-white">{summary.distanceKm.toFixed(1)} km</div>
          </div>
          <div className="bg-[#111827] border border-slate-800 rounded-lg p-2">
            <div className="text-slate-400 text-[10px]">Pièces</div>
            <div className="font-mono-num font-bold text-[#FACC15]">{summary.coinsCollected}</div>
          </div>
          <div className="bg-[#111827] border border-slate-800 rounded-lg p-2">
            <div className="text-slate-400 text-[10px]">Vies</div>
            <div className="font-mono-num font-bold text-rose-400">
              {summary.healthRemaining}/{summary.maxHealth}
            </div>
          </div>
        </div>

        {/* Primary & Secondary Actions */}
        <div className="flex flex-col gap-2">
          {summary.nextLevel ? (
            <button
              type="button"
              onClick={onNextLevel}
              className="w-full min-h-[52px] py-3 px-5 rounded-xl console-cta border-b-4 border-amber-700 text-slate-950 font-display text-lg flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer"
            >
              <span>NIVEAU {summary.nextLevel} · TWENDE !</span>
              <ArrowRight className="w-5 h-5 stroke-[2.75]" />
            </button>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenGarage}
              className="min-h-[44px] py-2.5 px-3 rounded-xl bg-sky-600/25 hover:bg-sky-600/35 border border-sky-400/50 text-sky-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Car className="w-4 h-4" />
              Boutique Auto
            </button>
            <button
              type="button"
              onClick={onBackToMenu}
              className="min-h-[44px] py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Menu Niveaux
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
