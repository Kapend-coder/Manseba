import { HelpCircle, Home, Play, RotateCcw, Settings } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onBackToMenu: () => void;
}

export function PauseModal({
  onResume,
  onRestart,
  onOpenHowToPlay,
  onOpenSettings,
  onBackToMenu,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 bg-slate-950/85 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-sm console-panel border border-slate-600/80 rounded-2xl p-6 flex flex-col gap-5">
        <div className="text-center">
          <h2 id="pause-title" className="console-title text-2xl sm:text-3xl text-white">
            PAUSE
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            Reprenez la route quand vous êtes prêt.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Reprendre
          </button>

          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-[#FACC15] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            Comment jouer
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            Réglages &amp; À propos
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Recommencer
          </button>

          <button
            type="button"
            onClick={onBackToMenu}
            className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-transparent hover:bg-slate-800/70 border border-slate-700 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Menu principal
          </button>
        </div>
      </div>
    </div>
  );
}
