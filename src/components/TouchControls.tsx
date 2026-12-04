import { ChevronLeft, ChevronRight, Siren, Zap } from 'lucide-react';

interface TouchControlsProps {
  sirenActiveSec: number;
  sirenCooldownSec: number;
  onSteerLeft: (pressed: boolean) => void;
  onSteerRight: (pressed: boolean) => void;
  onAccelerate: (pressed: boolean) => void;
  onTriggerSiren: () => void;
}

export function TouchControls({
  sirenActiveSec,
  sirenCooldownSec,
  onSteerLeft,
  onSteerRight,
  onAccelerate,
  onTriggerSiren,
}: TouchControlsProps) {
  const sirenReady = sirenCooldownSec <= 0 && sirenActiveSec <= 0;
  const sirenActive = sirenActiveSec > 0;

  return (
    <div className="w-full max-w-2xl mx-auto px-3 pb-3 pt-1 z-20 select-none">
      {/* Ultra-clean 1-row console arcade dock: Left | Siren + Boost | Right */}
      <div className="grid grid-cols-12 gap-2.5 items-stretch">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onSteerLeft(true);
          }}
          onPointerUp={() => onSteerLeft(false)}
          onPointerLeave={() => onSteerLeft(false)}
          onPointerCancel={() => onSteerLeft(false)}
          aria-label="Tourner à gauche"
          className="col-span-4 touch-none select-none h-15 sm:h-16 rounded-2xl bg-[#0f172a]/92 hover:bg-[#1e293b] active:bg-[#FACC15] active:text-slate-950 border-2 border-white/20 active:border-[#FACC15] text-white font-display text-sm sm:text-base flex items-center justify-center gap-1.5 shadow-xl transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-7 h-7 stroke-[2.75]" />
          <span className="hidden xs:inline sm:inline">GAUCHE</span>
        </button>

        <div className="col-span-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onTriggerSiren}
            disabled={!sirenReady && !sirenActive}
            aria-label="Activer la sirène pour disperser les gangs"
            className={`touch-none select-none h-15 sm:h-16 rounded-2xl font-display text-[11px] sm:text-xs flex flex-col items-center justify-center gap-0.5 shadow-xl transition-colors border-2 cursor-pointer ${
              sirenActive
                ? 'bg-sky-400 text-slate-950 border-sky-200'
                : sirenReady
                ? 'bg-[#FACC15] hover:bg-[#fde047] text-slate-950 border-amber-200'
                : 'bg-[#0f172a]/85 text-slate-400 border-slate-700 cursor-not-allowed'
            }`}
          >
            <Siren className="w-5 h-5" />
            <span className="font-mono-num leading-none">
              {sirenActive ? 'ON' : sirenReady ? 'SIRÈNE' : `${Math.ceil(sirenCooldownSec)}s`}
            </span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onAccelerate(true);
            }}
            onPointerUp={() => onAccelerate(false)}
            onPointerLeave={() => onAccelerate(false)}
            onPointerCancel={() => onAccelerate(false)}
            aria-label="Boost de vitesse"
            className="touch-none select-none h-15 sm:h-16 rounded-2xl bg-[#10253a]/92 hover:bg-[#163654] active:bg-emerald-400 active:text-slate-950 border-2 border-sky-400/50 text-sky-200 font-display text-[11px] sm:text-xs flex flex-col items-center justify-center gap-0.5 shadow-xl transition-colors cursor-pointer"
          >
            <Zap className="w-5 h-5" />
            <span className="leading-none">BOOST</span>
          </button>
        </div>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onSteerRight(true);
          }}
          onPointerUp={() => onSteerRight(false)}
          onPointerLeave={() => onSteerRight(false)}
          onPointerCancel={() => onSteerRight(false)}
          aria-label="Tourner à droite"
          className="col-span-4 touch-none select-none h-15 sm:h-16 rounded-2xl bg-[#0f172a]/92 hover:bg-[#1e293b] active:bg-[#FACC15] active:text-slate-950 border-2 border-white/20 active:border-[#FACC15] text-white font-display text-sm sm:text-base flex items-center justify-center gap-1.5 shadow-xl transition-colors cursor-pointer"
        >
          <span className="hidden xs:inline sm:inline">DROITE</span>
          <ChevronRight className="w-7 h-7 stroke-[2.75]" />
        </button>
      </div>

      <p className="hidden md:block text-center text-[11px] text-slate-300/80 mt-1">
        Flèches / Q-D : diriger · Haut / Z : boost · E : sirène · M : météo · C : caméra · Ou glissez sur la route
      </p>
    </div>
  );
}
