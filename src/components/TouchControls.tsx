import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Gauge,
  Minus,
  Plus,
  Siren,
  Smartphone,
} from 'lucide-react';

interface TouchControlsProps {
  speedKmh: number;
  sirenActiveSec: number;
  sirenCooldownSec: number;
  gyroEnabled: boolean;
  onToggleGyro: () => void;
  onCalibrateGyro: () => void;
  onSteerLeft: (pressed: boolean) => void;
  onSteerRight: (pressed: boolean) => void;
  onAccelerate: (pressed: boolean) => void;
  onBrake: (pressed: boolean) => void;
  onStepSpeed: (delta: number) => void;
  onTriggerSiren: () => void;
}

export function TouchControls({
  speedKmh,
  sirenActiveSec,
  sirenCooldownSec,
  gyroEnabled,
  onToggleGyro,
  onCalibrateGyro,
  onSteerLeft,
  onSteerRight,
  onAccelerate,
  onBrake,
  onStepSpeed,
  onTriggerSiren,
}: TouchControlsProps) {
  const sirenReady = sirenCooldownSec <= 0 && sirenActiveSec <= 0;
  const sirenActive = sirenActiveSec > 0;

  return (
    <div className="w-full max-w-3xl mx-auto px-3 pb-2.5 pt-1.5 z-20 select-none">
      {/* Speed, Siren & Phone Tilt Strip */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5 mb-2">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onStepSpeed(-0.1);
            onBrake(true);
          }}
          onPointerUp={() => onBrake(false)}
          onPointerLeave={() => onBrake(false)}
          onPointerCancel={() => onBrake(false)}
          aria-label="Diminuer la vitesse"
          className="touch-none select-none min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl bg-[#182131] hover:bg-[#233047] active:bg-rose-500 active:text-white border border-slate-700 text-rose-300 font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow transition-colors cursor-pointer"
        >
          <Minus className="w-4 h-4" />
          <span>Ralentir</span>
        </button>

        <div className="px-3 py-1.5 rounded-lg bg-[#121824] border border-slate-800 flex items-center gap-1.5 text-xs font-mono-num text-slate-200">
          <Gauge className="w-3.5 h-3.5 text-amber-400" />
          <span>{speedKmh} km/h</span>
        </div>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onStepSpeed(0.1);
            onAccelerate(true);
          }}
          onPointerUp={() => onAccelerate(false)}
          onPointerLeave={() => onAccelerate(false)}
          onPointerCancel={() => onAccelerate(false)}
          aria-label="Augmenter la vitesse"
          className="touch-none select-none min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl bg-[#182131] hover:bg-[#233047] active:bg-emerald-500 active:text-slate-950 border border-slate-700 text-emerald-300 font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Accélérer</span>
        </button>

        <button
          type="button"
          onClick={onTriggerSiren}
          disabled={!sirenReady && !sirenActive}
          aria-label="Activer la sirène pour disperser les Kuluna ou Biongozis"
          className={`touch-none select-none min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow transition-colors whitespace-nowrap cursor-pointer ${
            sirenActive
              ? 'bg-sky-500 text-slate-950 border border-sky-300'
              : sirenReady
              ? 'bg-[#FACC15] hover:bg-[#fde047] text-slate-950 border border-amber-300'
              : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
          }`}
        >
          <Siren className="w-4 h-4" />
          <span className="font-mono-num">
            {sirenActive
              ? 'Sirène !'
              : sirenReady
              ? 'Sirène (E)'
              : `${Math.ceil(sirenCooldownSec)}s`}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleGyro}
          aria-label={gyroEnabled ? 'Désactiver conduite par inclinaison' : 'Activer conduite par inclinaison'}
          className={`touch-none select-none min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl font-display font-bold text-xs flex items-center gap-1.5 shadow transition-colors whitespace-nowrap cursor-pointer border ${
            gyroEnabled
              ? 'bg-sky-500/20 text-sky-200 border-sky-400/70'
              : 'bg-[#182131] text-slate-300 border-slate-700'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>{gyroEnabled ? 'Inclinaison ON' : 'Inclinaison OFF'}</span>
        </button>

        {gyroEnabled && (
          <button
            type="button"
            onClick={onCalibrateGyro}
            aria-label="Recentrer l'inclinaison du téléphone"
            title="Recentrer la position neutre du téléphone"
            className="touch-none select-none min-h-[40px] px-2.5 py-1.5 rounded-xl bg-[#182131] hover:bg-[#233047] border border-slate-700 text-amber-300 font-display font-bold text-xs flex items-center gap-1 shadow transition-colors whitespace-nowrap cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Centrer</span>
          </button>
        )}
      </div>

      {/* Left / Right Steering Pads */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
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
          className="touch-none select-none h-13 sm:h-14 rounded-xl bg-[#182131] hover:bg-[#212d42] active:bg-amber-500 active:text-slate-950 border border-slate-700 text-white font-display font-bold text-base sm:text-lg flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
          <span>Gauche</span>
        </button>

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
          className="touch-none select-none h-13 sm:h-14 rounded-xl bg-[#182131] hover:bg-[#212d42] active:bg-amber-500 active:text-slate-950 border border-slate-700 text-white font-display font-bold text-base sm:text-lg flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
        >
          <span>Droite</span>
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      <p className="hidden md:block text-center text-[11px] text-slate-400 mt-1.5">
        Clavier : Flèches ou Q/D diriger · Haut/W/Z accélérer · Bas/S ralentir · E sirène · C caméra · Sur mobile : inclinez le téléphone à gauche/droite
      </p>
    </div>
  );
}
