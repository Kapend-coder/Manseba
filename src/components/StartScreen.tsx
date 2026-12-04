import {
  ArrowRight,
  Car,
  Check,
  CloudRain,
  Coins,
  Crown,
  HelpCircle,
  Info,
  Lock,
  MapPin,
  Moon,
  Settings,
  ShieldAlert,
  Sparkles,
  Star,
  Sun,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CHAPTERS,
  DIFFICULTIES,
  ROUTES,
  TOTAL_LEVELS,
  VEHICLES,
  VEHICLE_ORDER,
  WEATHER_META,
  getLevelConfig,
} from '../game/constants';
import { HERO_RACE_BANNER_URL } from '../game/sprites';
import {
  DifficultyId,
  LeaderboardEntry,
  RouteId,
  VehicleConfig,
  VehicleId,
  WeatherMode,
  WeatherPreference,
} from '../game/types';

export type StartScreenTab = 'niveaux' | 'villes' | 'boutique' | 'classement';

interface StartScreenProps {
  initialTab?: StartScreenTab;
  playerName: string;
  selectedRoute: RouteId;
  selectedVehicle: VehicleId;
  selectedDifficulty: DifficultyId;
  selectedLevel: number;
  highestUnlockedLevel: number;
  levelStars: Record<number, number>;
  isFreeRoam: boolean;
  weatherPreference: WeatherPreference;
  walletPoints: number;
  ownedVehicles: VehicleId[];
  highScore: number;
  leaderboard: LeaderboardEntry[];
  muted: boolean;
  onChangePlayerName: (name: string) => void;
  onSelectRoute: (id: RouteId) => void;
  onSelectVehicle: (id: VehicleId) => void;
  onBuyVehicle: (id: VehicleId) => boolean;
  onSelectDifficulty: (id: DifficultyId) => void;
  onSelectLevel: (level: number) => void;
  onToggleFreeRoam: (freeRoam: boolean) => void;
  onSelectWeather: (pref: WeatherPreference) => void;
  onToggleMute: () => void;
  onOpenSettings: (tab: 'settings' | 'about') => void;
  onOpenHowToPlay: () => void;
  onStart: () => void;
}

function StatBars({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-center justify-between gap-2 text-[11px]">
      <span className="text-slate-400">{label}</span>
      <div className="flex items-center gap-1" aria-label={`${label}: ${value} sur 5`}>
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className={`h-1.5 w-3 rounded-[1px] ${step <= value ? 'bg-[#FACC15]' : 'bg-slate-700'}`}
          />
        ))}
      </div>
    </div>
  );
}

function WeatherSmallIcon({ mode, className = 'w-3.5 h-3.5' }: { mode: WeatherMode; className?: string }) {
  if (mode === 'rain') return <CloudRain className={`${className} text-sky-300`} />;
  if (mode === 'night') return <Moon className={`${className} text-indigo-300`} />;
  return <Sun className={`${className} text-[#FACC15]`} />;
}

/** Stylized next-gen animated-style vehicle thumbnail for luxury shop vehicles */
function VehiclePreviewThumb({ vehicle, size = 'md' }: { vehicle: VehicleConfig; size?: 'sm' | 'md' }) {
  const dim = size === 'sm' ? 'w-12 h-12' : 'w-16 h-14';
  if (vehicle.previewImage) {
    return (
      <div className={`${dim} overflow-hidden rounded-lg bg-[#182030] border border-white/15 shrink-0`}>
        <img
          src={vehicle.previewImage}
          alt={vehicle.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  // Stylized vector silhouettes for the 3 next-gen unlockable vehicles
  return (
    <div
      className={`${dim} rounded-lg border border-[#FACC15]/40 shrink-0 flex items-center justify-center relative overflow-hidden`}
      style={{
        background: `radial-gradient(circle at 30% 25%, ${vehicle.primaryColor}55, #0a0f1a 82%)`,
      }}
    >
      {vehicle.id === 'superbike' ? (
        <svg viewBox="0 0 64 40" className="w-12 h-8" aria-hidden="true">
          <circle cx="15" cy="29" r="7.5" fill="#0f172a" stroke="#facc15" strokeWidth="2.4" />
          <circle cx="49" cy="29" r="7" fill="#0f172a" stroke="#facc15" strokeWidth="2.4" />
          <path d="M16 26 L28 16 L43 13 L52 21 L44 26 Z" fill="#dc2626" stroke="#facc15" strokeWidth="1.2" />
          <path d="M40 13 L47 9 L51 15 Z" fill="#38bdf8" opacity="0.85" />
          <line x1="12" y1="22" x2="22" y2="25" stroke="#e2e8f0" strokeWidth="2.2" />
        </svg>
      ) : vehicle.id === 'convertible' ? (
        <svg viewBox="0 0 64 40" className="w-13 h-8" aria-hidden="true">
          <path d="M6 26 L10 19 L23 19 L26 14 L29 14 L26 19 L44 19 L55 21 L58 26 Z" fill="#0284c7" stroke="#fde047" strokeWidth="1.2" />
          <circle cx="34" cy="15.5" r="2.6" fill="#6b3e26" />
          <rect x="27" y="17.5" width="12" height="2.2" rx="1" fill="#fef3c7" />
          <line x1="25" y1="19" x2="29" y2="12" stroke="#bae6fd" strokeWidth="2" />
          <circle cx="17" cy="28" r="5.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2" />
          <circle cx="47" cy="28" r="5.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2" />
        </svg>
      ) : (
        <svg viewBox="0 0 64 40" className="w-13 h-8" aria-hidden="true">
          <path d="M5 26 L11 19 L21 13 L39 13 L49 18 L59 23 L58 27 Z" fill="#0f172a" stroke="#facc15" strokeWidth="1.4" />
          <path d="M22 14 L38 14 L44 19 L18 19 Z" fill="#38bdf8" opacity="0.7" />
          <path d="M7 18 L12 18 L13 14 L6 14 Z" fill="#facc15" />
          <circle cx="17" cy="28" r="5.6" fill="#090d16" stroke="#facc15" strokeWidth="2.2" />
          <circle cx="47" cy="28" r="5.6" fill="#090d16" stroke="#facc15" strokeWidth="2.2" />
        </svg>
      )}
    </div>
  );
}

export function StartScreen({
  initialTab = 'niveaux',
  playerName,
  selectedRoute,
  selectedVehicle,
  selectedDifficulty,
  selectedLevel,
  highestUnlockedLevel,
  levelStars,
  isFreeRoam,
  weatherPreference,
  walletPoints,
  ownedVehicles,
  highScore,
  leaderboard,
  muted,
  onChangePlayerName,
  onSelectRoute,
  onSelectVehicle,
  onBuyVehicle,
  onSelectDifficulty,
  onSelectLevel,
  onToggleFreeRoam,
  onSelectWeather,
  onToggleMute,
  onOpenSettings,
  onOpenHowToPlay,
  onStart,
}: StartScreenProps) {
  const [heroError, setHeroError] = useState(false);
  const [activeTab, setActiveTab] = useState<StartScreenTab>(initialTab);
  const [chapterIdx, setChapterIdx] = useState<number>(() =>
    Math.min(CHAPTERS.length - 1, Math.floor((selectedLevel - 1) / 25))
  );
  const [shopNotice, setShopNotice] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const currentLevelCfg = getLevelConfig(
    selectedLevel,
    isFreeRoam ? selectedRoute : undefined
  );
  const activeRouteId: RouteId = isFreeRoam ? selectedRoute : selectedRoute;
  const activeLevelForBriefing = getLevelConfig(selectedLevel, activeRouteId);
  const effectiveWeather: WeatherMode =
    weatherPreference === 'auto' ? activeLevelForBriefing.weather : weatherPreference;
  const currentRoute = ROUTES[activeRouteId];
  const currentVehicle = VEHICLES[selectedVehicle];
  const currentDiff = DIFFICULTIES[selectedDifficulty];
  const displayPilot = playerName.trim();
  const activeChapter = CHAPTERS[chapterIdx];

  const handlePurchaseClick = (v: VehicleConfig) => {
    if (ownedVehicles.includes(v.id)) {
      onSelectVehicle(v.id);
      return;
    }
    if (walletPoints < v.price) {
      const missing = v.price - walletPoints;
      setShopNotice(
        `Il vous manque ${missing.toLocaleString('fr-FR')} pts pour acheter ${v.name}. Terminez des niveaux !`
      );
      window.setTimeout(() => setShopNotice(null), 2800);
      return;
    }
    const ok = onBuyVehicle(v.id);
    if (ok) {
      setShopNotice(`${v.name} acheté et équipé !`);
      window.setTimeout(() => setShopNotice(null), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 relative flex flex-col overflow-x-hidden">
      {/* Full-bleed Katanga Atmospheric Backdrop */}
      <div className="fixed inset-0 pointer-events-none z-0">
        {!heroError ? (
          <img
            src={HERO_RACE_BANNER_URL}
            alt="Rues de Lubumbashi et Kolwezi"
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="w-full h-full object-cover object-center opacity-42"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-sky-950/60 via-[#070b14] to-amber-950/40" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#070b14] via-[#070b14]/84 to-[#070b14]/58" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070b14] via-transparent to-[#070b14]/88" />
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-3.5 pb-3 flex items-center justify-between gap-3 border-b border-white/10">
        <div className="flex items-center gap-2.5 shrink-0">
          <img
            src="/icon-192.png"
            alt="Icône Manseba"
            className="w-10 h-10 rounded-lg object-cover border-2 border-[#FACC15]/80 shadow-lg"
          />
          <div className="leading-none">
            <div className="console-badge text-base sm:text-lg tracking-wider text-white whitespace-nowrap">
              MANSEBA
            </div>
            <div className="text-[10px] text-[#FACC15] tracking-wider font-semibold mt-0.5 whitespace-nowrap">
              LUBUMBASHI · KOLWEZI
            </div>
          </div>
        </div>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-bold text-slate-300">
          {(
            [
              ['niveaux', '100 Niveaux'],
              ['villes', 'Villes & Météo'],
              ['boutique', 'Boutique Auto'],
              ['classement', 'Top 5'],
            ] as Array<[StartScreenTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`transition-colors whitespace-nowrap cursor-pointer pb-1 border-b-2 ${
                activeTab === id
                  ? 'text-[#FACC15] border-[#FACC15]'
                  : 'border-transparent hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="hover:text-[#FACC15] transition-colors whitespace-nowrap cursor-pointer pb-1 flex items-center gap-1"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#FACC15]" />
            Comment jouer
          </button>
          <button
            type="button"
            onClick={() => onOpenSettings('about')}
            className="hover:text-white transition-colors whitespace-nowrap cursor-pointer pb-1"
          >
            Concepteurs
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {/* Wallet Points Counter */}
          <button
            type="button"
            onClick={() => setActiveTab('boutique')}
            title="Ouvrir la boutique de voitures et motos"
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#131c2e] border border-[#FACC15]/65 hover:border-[#FACC15] text-[#FACC15] flex items-center gap-1.5 text-xs font-bold cursor-pointer shadow"
          >
            <Coins className="w-4 h-4 shrink-0" />
            <span className="font-mono-num">{walletPoints.toLocaleString('fr-FR')}</span>
            <span className="hidden sm:inline text-[10px] text-amber-200/80">pts</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Activer le son' : 'Couper le son'}
            className="min-h-[38px] w-9 rounded-lg border border-white/20 bg-[#0d1320]/90 hover:border-[#FACC15] text-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-slate-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#FACC15]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenHowToPlay}
            aria-label="Comment jouer"
            title="Comment jouer"
            className="lg:hidden min-h-[38px] w-9 rounded-lg border border-[#FACC15]/55 bg-[#0d1320]/90 hover:border-[#FACC15] text-[#FACC15] flex items-center justify-center transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenSettings('settings')}
            aria-label="Ouvrir les réglages"
            className="min-h-[38px] w-9 rounded-lg border border-white/20 bg-[#0d1320]/90 hover:border-[#FACC15] text-slate-100 flex items-center justify-center cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenSettings('about')}
            aria-label="Concepteurs Smart Solution"
            className="lg:hidden min-h-[38px] w-9 rounded-lg border border-white/20 bg-[#0d1320]/90 text-slate-100 flex items-center justify-center cursor-pointer"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Hero & Interactive Arena */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col justify-between gap-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Title + Active Tab */}
          <div className="lg:col-span-7 flex flex-col gap-3.5">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-widest text-sky-300 uppercase mb-1">
                <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />
                Édition Nouvelle Génération · {highestUnlockedLevel}/{TOTAL_LEVELS} débloqués
              </div>
              <h1 className="console-title text-4xl sm:text-5xl lg:text-6xl leading-none text-white">
                MANSEBA <span className="text-[#FACC15]">TWENDE</span>
                <span className="inline-block w-3 h-3 bg-[#EA580C] ml-2 align-baseline" />
              </h1>
              <p className="mt-2 text-xs sm:text-sm text-slate-300 max-w-xl leading-snug">
                100 niveaux progressifs entre Lubumbashi et Kolwezi, météo dynamique (jour, pluie,
                nuit) et boutique de motos sport &amp; voitures de luxe décapotables.
              </p>
            </div>

            {/* Mobile / Tablet Tab Switcher */}
            <div className="grid grid-cols-4 gap-1.5 lg:hidden">
              {(
                [
                  ['niveaux', 'Niveaux'],
                  ['villes', 'Météo'],
                  ['boutique', 'Boutique'],
                  ['classement', 'Top 5'],
                ] as Array<[StartScreenTab, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    activeTab === id
                      ? 'bg-[#FACC15] text-slate-950 border-[#FACC15]'
                      : 'bg-[#0d1320]/90 text-slate-200 border-white/15'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* TAB 1: 100 LEVELS CAMPAIGN MAP */}
            {activeTab === 'niveaux' && (
              <div className="console-panel border border-white/15 rounded-xl p-3.5 sm:p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <div>
                    <div className="font-display text-sm sm:text-base text-white">
                      Campagne · {activeChapter.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Terminez chaque niveau pour débloquer le suivant (1 à 100).
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleFreeRoam(!isFreeRoam)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      isFreeRoam
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                        : 'bg-[#121a2b] text-slate-200 border-white/20 hover:border-[#FACC15]'
                    }`}
                  >
                    {isFreeRoam ? 'Mode Libre : ACTIF' : 'Passer en Mode Libre'}
                  </button>
                </div>

                {/* 4 Chapter Selectors (1-25, 26-50, 51-75, 76-100) */}
                <div className="grid grid-cols-4 gap-1.5">
                  {CHAPTERS.map((ch) => {
                    const chUnlocked = highestUnlockedLevel >= ch.start;
                    const active = chapterIdx === ch.index;
                    return (
                      <button
                        key={ch.index}
                        type="button"
                        onClick={() => setChapterIdx(ch.index)}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                          active
                            ? 'bg-[#1d4ed8] text-white border-sky-400'
                            : chUnlocked
                            ? 'bg-[#121a2b] text-slate-300 border-white/15 hover:border-white/35'
                            : 'bg-[#0b101b] text-slate-500 border-white/10'
                        }`}
                      >
                        {!chUnlocked && <Lock className="w-3 h-3" />}
                        <span>
                          {ch.start}–{ch.end}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* 25-Level Grid for Selected Chapter */}
                <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                  {Array.from({ length: 25 }, (_, i) => activeChapter.start + i).map((lvl) => {
                    const unlocked = lvl <= highestUnlockedLevel;
                    const isSelected = !isFreeRoam && selectedLevel === lvl;
                    const stars = levelStars[lvl] ?? 0;
                    const cfg = getLevelConfig(lvl);
                    return (
                      <button
                        key={lvl}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          onToggleFreeRoam(false);
                          onSelectLevel(lvl);
                          onSelectRoute(cfg.routeId);
                        }}
                        title={
                          unlocked
                            ? `Niveau ${lvl} · ${cfg.title} (${ROUTES[cfg.routeId].cityLabel} · ${WEATHER_META[cfg.weather].shortLabel})`
                            : `Verrouillé — terminez d'abord le niveau ${lvl - 1}`
                        }
                        className={`relative rounded-lg py-2 px-1 border text-center transition-all flex flex-col items-center justify-center gap-0.5 min-h-[54px] ${
                          isSelected
                            ? 'bg-[#FACC15] text-slate-950 border-white shadow-lg cursor-pointer scale-[1.03]'
                            : unlocked
                            ? 'bg-[#121b2d] hover:bg-[#1a2740] text-white border-white/20 hover:border-[#FACC15]/70 cursor-pointer'
                            : 'bg-[#090d16] text-slate-600 border-white/5 cursor-not-allowed'
                        }`}
                      >
                        {cfg.isBossLevel && (
                          <Crown
                            className={`w-3 h-3 absolute top-1 right-1 ${
                              isSelected
                                ? 'text-slate-950'
                                : unlocked
                                ? 'text-[#FACC15]'
                                : 'text-slate-700'
                            }`}
                          />
                        )}
                        <div className="font-display text-sm leading-none flex items-center gap-1">
                          {unlocked ? lvl : <Lock className="w-3.5 h-3.5" />}
                        </div>
                        {unlocked ? (
                          <div className="flex items-center gap-0.5 mt-0.5">
                            {stars > 0 ? (
                              [1, 2, 3].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-2.5 h-2.5 ${
                                    s <= stars
                                      ? isSelected
                                        ? 'text-slate-950 fill-slate-950'
                                        : 'text-[#FACC15] fill-[#FACC15]'
                                      : 'text-slate-600'
                                  }`}
                                />
                              ))
                            ) : (
                              <WeatherSmallIcon
                                mode={cfg.weather}
                                className={`w-3 h-3 ${isSelected ? '!text-slate-900' : ''}`}
                              />
                            )}
                          </div>
                        ) : (
                          <span className="text-[9px] font-mono-num text-slate-600">{lvl}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: CITIES & WEATHER */}
            {activeTab === 'villes' && (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {Object.values(ROUTES).map((route) => {
                    const active = selectedRoute === route.id;
                    return (
                      <button
                        key={route.id}
                        type="button"
                        onClick={() => onSelectRoute(route.id)}
                        className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                          active
                            ? 'border-[#FACC15] bg-[#121c2f]'
                            : 'border-white/15 bg-[#0c1220]/90 hover:border-white/35'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-base text-white">{route.name}</span>
                          <span
                            className={`text-[11px] font-bold ${
                              active ? 'text-[#FACC15]' : 'text-slate-400'
                            }`}
                          >
                            {active ? 'Choisie' : 'Choisir'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 leading-snug">{route.description}</p>
                        <div className="text-[11px] text-rose-400 font-semibold flex items-center gap-1 pt-0.5">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Menace : {route.threatName}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Weather Selector */}
                <div className="console-panel border border-white/15 rounded-xl p-4 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display text-sm text-white">Atmosphère &amp; Météo</div>
                    <span className="text-[11px] text-slate-400">
                      Modifiable aussi en pleine course
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'auto', label: 'Auto', sub: 'Selon niveau' },
                        { id: 'day', label: 'Jour', sub: 'Soleil doré' },
                        { id: 'rain', label: 'Pluie', sub: 'Route mouillée' },
                        { id: 'night', label: 'Nuit', sub: 'Phares ON' },
                      ] as Array<{ id: WeatherPreference; label: string; sub: string }>
                    ).map((opt) => {
                      const active = weatherPreference === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSelectWeather(opt.id)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                            active
                              ? 'bg-[#FACC15] text-slate-950 border-white font-bold'
                              : 'bg-[#121a2b] text-slate-200 border-white/15 hover:border-[#FACC15]/60'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-display text-xs">
                            {opt.id === 'auto' ? (
                              <Sparkles className="w-3.5 h-3.5" />
                            ) : (
                              <WeatherSmallIcon
                                mode={opt.id}
                                className={`w-3.5 h-3.5 ${active ? '!text-slate-950' : ''}`}
                              />
                            )}
                            {opt.label}
                          </div>
                          <div
                            className={`text-[10px] ${
                              active ? 'text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            {opt.sub}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-amber-200/85 bg-amber-500/10 border border-amber-400/25 rounded-lg px-3 py-1.5">
                    Réalisme local : la nuit, les phares et lampadaires s’allument et les vendeuses
                    de légumes ne vendent pas.
                  </p>
                </div>
              </div>
            )}

            {/* TAB 3: LUXURY GARAGE & POINTS SHOP */}
            {activeTab === 'boutique' && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between bg-[#0e1627] border border-[#FACC15]/40 rounded-xl px-3.5 py-2 text-xs">
                  <span className="text-slate-200 font-semibold flex items-center gap-1.5">
                    <Car className="w-4 h-4 text-[#FACC15]" />
                    Échangez vos points contre des véhicules de luxe
                  </span>
                  <span className="font-mono-num font-extrabold text-[#FACC15]">
                    {walletPoints.toLocaleString('fr-FR')} pts
                  </span>
                </div>

                {shopNotice && (
                  <div className="px-3.5 py-2 rounded-lg bg-sky-950/95 border border-sky-400/70 text-sky-100 text-xs font-semibold">
                    {shopNotice}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {VEHICLE_ORDER.map((vid) => {
                    const v = VEHICLES[vid];
                    const owned = ownedVehicles.includes(v.id);
                    const active = selectedVehicle === v.id;
                    const canAfford = walletPoints >= v.price;

                    return (
                      <div
                        key={v.id}
                        className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                          active
                            ? 'bg-[#131e33] border-[#FACC15] shadow-lg'
                            : owned
                            ? 'bg-[#0c1322]/95 border-white/15 hover:border-white/35'
                            : 'bg-[#090e1a]/95 border-slate-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-display text-sm text-white truncate flex items-center gap-1">
                              {v.category === 'luxe' && (
                                <Crown className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                              )}
                              {v.name}
                            </div>
                            <div className="text-[10px] text-[#FACC15] font-semibold">
                              {v.tagline}
                            </div>
                          </div>
                          <VehiclePreviewThumb vehicle={v} />
                        </div>

                        <p className="text-[11px] text-slate-300 leading-snug">{v.description}</p>

                        <div className="flex flex-col gap-1 pt-1 border-t border-white/10">
                          <StatBars label="Vitesse" value={v.ratingSpeed} />
                          <StatBars label="Maniabilité" value={v.ratingHandling} />
                          <StatBars label="Résistance" value={v.ratingArmor} />
                        </div>

                        <button
                          type="button"
                          onClick={() => handlePurchaseClick(v)}
                          className={`mt-1 w-full min-h-[34px] py-1.5 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-500 text-slate-950'
                              : owned
                              ? 'bg-slate-700 hover:bg-slate-600 text-white'
                              : canAfford
                              ? 'bg-[#FACC15] hover:bg-[#fde047] text-slate-950'
                              : 'bg-slate-800/80 text-slate-400 border border-slate-700'
                          }`}
                        >
                          {active ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              Équipé
                            </>
                          ) : owned ? (
                            'Choisir'
                          ) : (
                            <>
                              <Coins className="w-3.5 h-3.5" />
                              {v.price.toLocaleString('fr-FR')} pts
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 4: TOP 5 LEADERBOARD */}
            {activeTab === 'classement' && (
              <div className="console-panel border border-white/15 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div className="font-display text-base text-white flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-[#FACC15]" />
                    Classement local · Top 5
                  </div>
                  <span className="text-xs text-slate-400">Sauvegardé hors-ligne</span>
                </div>
                {leaderboard.length === 0 ? (
                  <p className="text-sm text-slate-400 py-5 text-center">
                    Aucune course enregistrée. Lance le Niveau 1 pour inscrire{' '}
                    <span className="text-[#FACC15] font-semibold">
                      {displayPilot || 'ton pseudo'}
                    </span>{' '}
                    !
                  </p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {leaderboard.map((entry, idx) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#121a2b] border border-white/10 text-xs sm:text-sm"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`font-mono-num font-bold w-5 ${
                              idx === 0 ? 'text-[#FACC15]' : 'text-slate-400'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <span className="font-bold text-white truncate">{entry.playerName}</span>
                          <span className="text-[11px] text-slate-400 hidden sm:inline truncate">
                            · {ROUTES[entry.routeId]?.cityLabel ?? 'Katanga'}
                            {entry.levelReached ? ` · Niv.${entry.levelReached}` : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 shrink-0 font-mono-num">
                          <span className="text-sky-300">{entry.distanceKm.toFixed(1)} km</span>
                          <span className="font-bold text-[#FACC15]">
                            {entry.score.toLocaleString('fr-FR')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Live Next-Gen Mission Briefing Card */}
          <div className="lg:col-span-5 flex flex-col gap-3 lg:mt-2">
            <div className="console-panel border border-white/20 rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <div className="text-[11px] font-bold tracking-wider text-[#FACC15] flex items-center gap-1.5">
                    {isFreeRoam ? (
                      'MODE LIBRE · SANS FIN'
                    ) : (
                      <>
                        NIVEAU {selectedLevel}/{TOTAL_LEVELS} ·{' '}
                        {currentLevelCfg.chapterName.toUpperCase()}
                      </>
                    )}
                  </div>
                  <div className="console-title text-2xl text-white mt-0.5">
                    {currentRoute.shortTitle}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="px-2.5 py-1 rounded-lg bg-[#121b2e] border border-white/15 flex items-center gap-1.5 text-[11px] font-bold text-slate-100">
                    <WeatherSmallIcon mode={effectiveWeather} />
                    {WEATHER_META[effectiveWeather].shortLabel}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('villes')}
                    className="text-[10px] text-sky-300 hover:text-[#FACC15] underline cursor-pointer"
                  >
                    Changer ville / météo
                  </button>
                </div>
              </div>

              {/* Mission Objective Box */}
              <div className="bg-[#11192a] border border-[#FACC15]/35 rounded-xl p-3 flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#FACC15] font-bold flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {isFreeRoam ? 'Objectif libre' : activeLevelForBriefing.title}
                  </span>
                  {!isFreeRoam && (
                    <span className="font-mono-num font-bold text-emerald-400">
                      +{activeLevelForBriefing.rewardPoints} pts
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-200 leading-snug">
                  {isFreeRoam
                    ? `Explorez ${currentRoute.cityLabel}, cumulez des points pour la boutique et battez votre record.`
                    : effectiveWeather === 'night' &&
                      activeLevelForBriefing.missionType === 'protect_vendors'
                    ? `Disperser ${Math.max(2, Math.round(activeLevelForBriefing.targetPrimary))} ${currentRoute.threatName} avec la Sirène (marché fermé la nuit).`
                    : activeLevelForBriefing.objectiveText}
                </div>
              </div>

              {/* Active Vehicle Row */}
              <div className="flex items-center justify-between gap-3 bg-[#11192a] border border-white/10 rounded-xl p-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <VehiclePreviewThumb vehicle={currentVehicle} size="sm" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400">Véhicule prêt</div>
                    <div className="font-display text-sm text-white truncate">
                      {currentVehicle.name}
                    </div>
                    <div className="text-[10px] text-[#FACC15]">{currentVehicle.maxHealth} vies</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab(activeTab === 'boutique' ? 'niveaux' : 'boutique')}
                  className="px-3 py-1.5 rounded-lg border border-white/20 hover:border-[#FACC15] text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  {activeTab === 'boutique' ? 'Niveaux' : 'Boutique'}
                </button>
              </div>

              {/* Difficulty Quick Selector */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Difficulté</span>
                  <span className="text-slate-200 font-medium">{currentDiff.description}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {Object.values(DIFFICULTIES).map((d) => {
                    const active = selectedDifficulty === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onSelectDifficulty(d.id)}
                        className={`min-h-[36px] py-1.5 px-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-white text-slate-950 border-white'
                            : 'bg-[#11192a] text-slate-300 border-white/15 hover:border-white/40'
                        }`}
                      >
                        {d.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Launch Dock */}
        <div className="flex flex-col gap-2 pt-1 pb-2">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Pilot Name with Cartoon Motard Avatar (No default name!) */}
              <label className="console-panel rounded-xl p-2.5 border border-white/20 focus-within:border-[#FACC15] transition-colors flex items-center gap-2.5 cursor-text sm:col-span-2">
                <img
                  src="/motard-avatar.png"
                  alt="Motard Wewa"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-lg object-cover border border-[#FACC15]/75 shrink-0"
                />
                <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <User className="w-3 h-3 text-[#FACC15]" />
                    Nom du joueur (écrit sur le gilet moto)
                  </span>
                  <input
                    type="text"
                    value={playerName}
                    maxLength={18}
                    onChange={(e) => onChangePlayerName(e.target.value)}
                    placeholder="Ex. Mwant"
                    aria-label="Nom du joueur"
                    className="w-full bg-transparent font-display text-base text-white placeholder:text-slate-500 focus:outline-none border-b border-white/15 focus:border-[#FACC15] pb-0.5"
                  />
                </div>
              </label>

              <button
                type="button"
                onClick={() => setActiveTab('classement')}
                className="text-left p-3 console-panel rounded-xl border border-emerald-500/45 hover:border-emerald-400 flex flex-col justify-center cursor-pointer transition-colors"
              >
                <div className="console-badge text-sm text-white flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-[#FACC15]" />
                  <span className="font-mono-num">{highScore.toLocaleString('fr-FR')}</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Meilleur score</div>
              </button>
            </div>

            <button
              type="button"
              onClick={onStart}
              className="lg:col-span-5 min-h-[64px] px-6 py-3.5 rounded-xl console-cta border-b-4 border-amber-700 active:scale-[0.99] text-slate-950 flex items-center justify-between gap-4 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <ArrowRight className="w-6 h-6 stroke-[2.75]" />
                <div className="text-left leading-none">
                  <div className="font-display text-2xl sm:text-3xl tracking-wide">
                    TWENDE !
                  </div>
                  <div className="text-[11px] font-extrabold tracking-wider mt-1">
                    {isFreeRoam ? 'LANCER MODE LIBRE' : `JOUER NIVEAU ${selectedLevel}`}
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-950 text-[#FACC15] max-w-[115px] truncate">
                {displayPilot || currentRoute.cityLabel}
              </span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <span>
              ◆ Progression :{' '}
              <strong className="text-slate-200">
                Niveau {highestUnlockedLevel} / {TOTAL_LEVELS}
              </strong>{' '}
              · 100 % hors-ligne
            </span>
            <button
              type="button"
              onClick={() => onOpenSettings('about')}
              className="text-slate-300 hover:text-[#FACC15] underline underline-offset-2 transition-colors cursor-pointer"
            >
              Conçu par Smart Solution · Arsène KAPEND &amp; MUJING IRUNG Reagan (Kolwezi)
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
