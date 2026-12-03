import {
  AlertTriangle,
  Camera,
  Clock,
  Flag,
  Fuel,
  Heart,
  Navigation,
  Pause,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ROUTES } from '../game/constants';
import { CameraMode, HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onCycleCamera: () => void;
}

const CAMERA_LABEL: Record<CameraMode, string> = {
  chase: 'Poursuite',
  hood: 'Capot',
  aerial: 'Hélico',
};

export function GameHud({
  hud,
  muted,
  onPause,
  onToggleMute,
  onOpenSettings,
  onCycleCamera,
}: GameHudProps) {
  const fuelPct = Math.max(0, Math.min(100, Math.round(hud.fuel)));
  const isFuelLow = fuelPct <= 25;
  const isTimeLow = hud.timeLeftSec <= 10;
  const cityLabel = ROUTES[hud.routeId].cityLabel;

  return (
    <div className="w-full pointer-events-none select-none z-20 flex flex-col items-center">
      {/* Top HUD Bar (Solid rgba surface, zero backdrop-filter over active WebGL) */}
      <div className="w-full max-w-4xl px-2 sm:px-4 pt-2">
        <div className="pointer-events-auto ps4-panel border border-white/20 rounded-lg px-2.5 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          {/* Pilot Cartoon Avatar, Score & Record */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <img
              src="/motard-avatar.png"
              alt="Pilote Motard"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-md object-cover border border-[#FACC15]/80 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400 leading-none truncate max-w-[110px]">
                <span className="text-[#FACC15] font-semibold">
                  {hud.playerName || 'Pilote'}
                </span>{' '}
                · Score
              </div>
              <div className="gta-badge-3d font-mono-num text-sm sm:text-lg text-white leading-tight">
                {hud.score.toLocaleString('fr-FR')}
              </div>
            </div>
            <div className="hidden sm:block">
              <div className="text-[10px] text-slate-400 leading-none flex items-center gap-1">
                <Trophy className="w-3 h-3 text-[#FACC15]" /> Record
              </div>
              <div className="font-mono-num text-xs sm:text-sm font-semibold text-[#FACC15] leading-tight">
                {hud.highScore.toLocaleString('fr-FR')}
              </div>
            </div>
          </div>

          {/* Distance & Speed */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div>
              <div className="text-[10px] text-slate-400 leading-none">Distance</div>
              <div className="font-mono-num text-xs sm:text-base font-bold text-slate-100 leading-tight">
                {hud.distanceKm.toFixed(1)} km
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400 leading-none">Vitesse</div>
              <div className="font-mono-num text-xs sm:text-base font-bold text-sky-300 leading-tight">
                {hud.speedKmh} km/h
              </div>
            </div>
          </div>

          {/* Fuel, Chrono, Health */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <div className="flex flex-col min-w-[68px] sm:min-w-[90px]">
              <div className="flex items-center justify-between text-[10px] leading-none mb-1">
                <span
                  className={`flex items-center gap-1 font-medium ${
                    isFuelLow ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  <Fuel className="w-3 h-3" />
                  {isFuelLow ? 'Bas' : 'Carb.'}
                </span>
                <span className="font-mono-num text-slate-200">{fuelPct}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    isFuelLow ? 'bg-rose-500' : fuelPct < 50 ? 'bg-amber-400' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${fuelPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1">
              <Clock className={`w-3.5 h-3.5 ${isTimeLow ? 'text-rose-400' : 'text-slate-400'}`} />
              <span
                className={`font-mono-num text-xs sm:text-sm font-bold ${
                  isTimeLow ? 'text-rose-400' : 'text-slate-100'
                }`}
              >
                {Math.ceil(hud.timeLeftSec)}s
              </span>
            </div>

            <div
              className="flex items-center gap-1"
              aria-label={`Vies : ${hud.health} sur ${hud.maxHealth}`}
            >
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" />
              <span className="font-mono-num text-xs sm:text-sm font-bold text-white">
                {hud.health}/{hud.maxHealth}
              </span>
            </div>
          </div>

          {/* Actions: Camera, Sound, Settings, Pause */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onCycleCamera}
              aria-label="Changer de caméra"
              title="Changer de caméra (touche C)"
              className="h-9 sm:h-10 px-2.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 flex items-center gap-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#FACC15]" />
              <span className="hidden sm:inline">{CAMERA_LABEL[hud.cameraMode]}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Activer le son' : 'Couper le son'}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#FACC15]" />}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Réglages et À propos"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Mettre en pause"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Local GPS & Active Mission Strip */}
        <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <div className="bg-[#0b0f16]/90 border border-white/10 rounded px-3 py-1 flex items-center justify-between gap-2 text-[11px] text-slate-200">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Navigation className="w-3 h-3 text-[#FACC15] shrink-0" />
              <span className="font-semibold text-white truncate">
                {cityLabel} · {hud.currentAvenue}
              </span>
            </span>
            <span className="text-slate-400 font-mono-num shrink-0">
              {hud.nextAvenueMeters}m → <span className="text-[#FACC15]">{hud.nextAvenue}</span>
            </span>
          </div>

          <div className="bg-[#0b0f16]/90 border border-amber-500/35 rounded px-3 py-1 flex items-center justify-between gap-2 text-[11px] text-slate-200">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Flag className="w-3 h-3 text-[#FACC15] shrink-0" />
              <span className="font-semibold text-white truncate">{hud.missionTitle}</span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono-num text-amber-300">{hud.missionProgressLabel}</span>
              <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden hidden sm:block">
                <div
                  className="h-full bg-[#FACC15] transition-all duration-200"
                  style={{ width: `${hud.missionProgressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mission Accomplished Banner */}
      {hud.missionBannerText && (
        <div className="mt-1.5 px-4 py-1.5 rounded bg-emerald-950/95 border border-emerald-400 text-emerald-100 text-xs sm:text-sm gta-badge-3d shadow-lg">
          {hud.missionBannerText}
        </div>
      )}

      {/* Live Road Alert Banner */}
      {hud.activeAlert && (
        <div
          key={hud.activeAlert.id}
          className={`mt-1.5 px-3.5 py-1.5 rounded border text-xs sm:text-sm font-semibold shadow-md flex items-center gap-2 ${
            hud.activeAlert.tone === 'danger'
              ? 'bg-rose-950/95 border-rose-500 text-rose-100'
              : hud.activeAlert.tone === 'warning'
              ? 'bg-amber-950/95 border-amber-500 text-amber-100'
              : hud.activeAlert.tone === 'success'
              ? 'bg-emerald-950/95 border-emerald-500 text-emerald-100'
              : 'bg-sky-950/95 border-sky-500 text-sky-100'
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{hud.activeAlert.text}</span>
        </div>
      )}
    </div>
  );
}
