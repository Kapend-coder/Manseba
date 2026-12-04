import {
  AlertTriangle,
  Camera,
  Clock,
  CloudRain,
  Coins,
  Flag,
  Fuel,
  Heart,
  Moon,
  Navigation,
  Pause,
  Settings,
  Smartphone,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ROUTES, WEATHER_META } from '../game/constants';
import { CameraMode, HudSnapshot, WeatherMode } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  gyroEnabled: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onToggleGyro: () => void;
  onOpenSettings: () => void;
  onCycleCamera: () => void;
  onCycleWeather: () => void;
}

const CAMERA_LABEL: Record<CameraMode, string> = {
  chase: 'Poursuite',
  hood: 'Capot',
  aerial: 'Hélico',
};

function WeatherIcon({ mode }: { mode: WeatherMode }) {
  if (mode === 'rain') return <CloudRain className="w-3.5 h-3.5 text-sky-300" />;
  if (mode === 'night') return <Moon className="w-3.5 h-3.5 text-indigo-300" />;
  return <Sun className="w-3.5 h-3.5 text-[#FACC15]" />;
}

export function GameHud({
  hud,
  muted,
  gyroEnabled,
  onPause,
  onToggleMute,
  onToggleGyro,
  onOpenSettings,
  onCycleCamera,
  onCycleWeather,
}: GameHudProps) {
  const fuelPct = Math.max(0, Math.min(100, Math.round(hud.fuel)));
  const isFuelLow = fuelPct <= 25;
  const isTimeLow = hud.timeLeftSec <= 12;
  const cityLabel = ROUTES[hud.routeId].cityLabel;

  return (
    <div className="w-full max-w-full overflow-hidden pointer-events-none select-none z-20 flex flex-col items-center">
      {/* Top HUD Bar (Solid rgba surface, zero backdrop-filter over active WebGL) */}
      <div className="w-full max-w-4xl px-2 sm:px-4 pt-2">
        <div className="pointer-events-auto console-panel border border-white/20 rounded-xl px-2 sm:px-4 py-1.5 sm:py-2 flex flex-wrap items-center justify-between gap-1.5 sm:gap-3">
          {/* Pilot Cartoon Avatar, Score & Level */}
          <div className="flex items-center gap-2.5">
            <img
              src="/motard-avatar.png"
              alt="Pilote"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-[#FACC15]/80 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400 leading-none truncate max-w-[120px] flex items-center gap-1">
                <span className="text-[#FACC15] font-bold">
                  {hud.playerName || 'Pilote'}
                </span>
                <span>·</span>
                <span className="text-sky-300 font-semibold">
                  {hud.isFreeRoam ? 'Libre' : `Niv.${hud.level}`}
                </span>
              </div>
              <div className="console-badge font-mono-num text-sm sm:text-lg text-white leading-tight flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                {hud.score.toLocaleString('fr-FR')}
              </div>
            </div>
          </div>

          {/* Speed & Fuel / Chrono / Lives */}
          <div className="flex items-center gap-2.5 sm:gap-4">
            <div className="hidden sm:block">
              <div className="text-[10px] text-slate-400 leading-none">Vitesse</div>
              <div className="font-mono-num text-sm font-bold text-sky-300 leading-tight">
                {hud.speedKmh} km/h
              </div>
            </div>

            <div className="flex flex-col min-w-[64px] sm:min-w-[84px]">
              <div className="flex items-center justify-between text-[10px] leading-none mb-1">
                <span
                  className={`flex items-center gap-0.5 font-semibold ${
                    isFuelLow ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  <Fuel className="w-3 h-3" />
                  {fuelPct}%
                </span>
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

          {/* Compact Action Buttons: Tilt, Weather, Camera, Sound, Settings, Pause */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleGyro}
              aria-label={gyroEnabled ? "Désactiver l'inclinaison" : "Activer l'inclinaison"}
              aria-pressed={gyroEnabled}
              title={gyroEnabled ? 'Inclinaison : Activée' : 'Inclinaison : Désactivée'}
              className={`h-8 sm:h-9 px-2 rounded-lg flex items-center gap-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer border ${
                gyroEnabled
                  ? 'bg-sky-500/25 border-sky-400/80 text-sky-200 hover:bg-sky-500/35'
                  : 'bg-slate-800/95 border-white/10 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">{gyroEnabled ? 'Inclinaison' : 'Tactile'}</span>
            </button>
            <button
              type="button"
              onClick={onCycleWeather}
              aria-label="Changer la météo"
              title={`Météo : ${WEATHER_META[hud.weather].label} (touche M)`}
              className="h-8 sm:h-9 px-2 rounded-lg bg-slate-800/95 hover:bg-slate-700 text-slate-100 flex items-center gap-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <WeatherIcon mode={hud.weather} />
              <span className="hidden md:inline">{WEATHER_META[hud.weather].shortLabel}</span>
            </button>
            <button
              type="button"
              onClick={onCycleCamera}
              aria-label="Changer de caméra"
              title="Changer de caméra (touche C)"
              className="h-8 sm:h-9 px-2 rounded-lg bg-slate-800/95 hover:bg-slate-700 text-slate-100 flex items-center gap-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#FACC15]" />
              <span className="hidden md:inline">{CAMERA_LABEL[hud.cameraMode]}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Activer le son' : 'Couper le son'}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-800/95 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#FACC15]" />}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Réglages"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-800/95 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Mettre en pause"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-slate-800/95 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Local GPS & Level Objective Bar */}
        <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <div className="bg-[#0b0f18]/90 border border-white/10 rounded-lg px-3 py-1 flex items-center justify-between gap-2 text-[11px] text-slate-200">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Navigation className="w-3 h-3 text-[#FACC15] shrink-0" />
              <span className="font-semibold text-white truncate">
                {cityLabel} · {hud.currentAvenue}
              </span>
            </span>
            <span className="text-slate-400 font-mono-num shrink-0">
              {hud.weather === 'night' ? 'Nuit · Marché fermé' : `${hud.nextAvenueMeters}m`}
            </span>
          </div>

          <div className="bg-[#0b0f18]/90 border border-[#FACC15]/40 rounded-lg px-3 py-1 flex items-center justify-between gap-2 text-[11px] text-slate-200">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Flag className="w-3 h-3 text-[#FACC15] shrink-0" />
              <span className="font-semibold text-white truncate">{hud.missionTitle}</span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono-num text-[#FACC15] font-semibold">
                {hud.missionProgressLabel}
              </span>
              {!hud.isFreeRoam && (
                <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#FACC15] transition-all duration-200"
                    style={{ width: `${hud.missionProgressPct}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mission / Level Start Banner */}
      {hud.missionBannerText && (
        <div className="mt-2 px-4 py-1.5 rounded-lg bg-[#0c1a2e]/95 border border-[#FACC15] text-[#FACC15] text-xs sm:text-sm console-badge shadow-xl">
          {hud.missionBannerText}
        </div>
      )}

      {/* Live Road Alert Banner */}
      {hud.activeAlert && (
        <div
          key={hud.activeAlert.id}
          className={`mt-1.5 px-3.5 py-1.5 rounded-lg border text-xs sm:text-sm font-semibold shadow-md flex items-center gap-2 ${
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
