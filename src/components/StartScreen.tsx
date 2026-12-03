import {
  ArrowRight,
  Flag,
  Info,
  MapPin,
  Settings,
  ShieldAlert,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { DIFFICULTIES, MISSIONS, ROUTES, VEHICLES } from '../game/constants';
import { HERO_RACE_BANNER_URL } from '../game/sprites';
import { DifficultyId, LeaderboardEntry, MissionId, RouteId, VehicleId } from '../game/types';

interface StartScreenProps {
  playerName: string;
  selectedRoute: RouteId;
  selectedVehicle: VehicleId;
  selectedDifficulty: DifficultyId;
  selectedMission: MissionId;
  highScore: number;
  leaderboard: LeaderboardEntry[];
  muted: boolean;
  onChangePlayerName: (name: string) => void;
  onSelectRoute: (id: RouteId) => void;
  onSelectVehicle: (id: VehicleId) => void;
  onSelectDifficulty: (id: DifficultyId) => void;
  onSelectMission: (id: MissionId) => void;
  onToggleMute: () => void;
  onOpenSettings: (tab: 'settings' | 'about') => void;
  onStart: () => void;
}

function StatBars({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-slate-400">{label}</span>
      <div className="flex items-center gap-1" aria-label={`${label}: ${value} sur 5`}>
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className={`h-1.5 w-3.5 ${step <= value ? 'bg-[#FACC15]' : 'bg-slate-700'}`}
          />
        ))}
      </div>
    </div>
  );
}

export function StartScreen({
  playerName,
  selectedRoute,
  selectedVehicle,
  selectedDifficulty,
  selectedMission,
  highScore,
  leaderboard,
  muted,
  onChangePlayerName,
  onSelectRoute,
  onSelectVehicle,
  onSelectDifficulty,
  onSelectMission,
  onToggleMute,
  onOpenSettings,
  onStart,
}: StartScreenProps) {
  const [heroError, setHeroError] = useState(false);
  const [activeTab, setActiveTab] = useState<'parcours' | 'missions' | 'garage' | 'classement'>(
    'parcours'
  );

  const routes = Object.values(ROUTES);
  const missions = Object.values(MISSIONS);
  const vehicles = Object.values(VEHICLES);
  const difficulties = Object.values(DIFFICULTIES);
  const currentRoute = ROUTES[selectedRoute];
  const currentMission = MISSIONS[selectedMission];
  const currentVehicle = VEHICLES[selectedVehicle];
  const currentDiff = DIFFICULTIES[selectedDifficulty];
  const displayPilot = playerName.trim();

  return (
    <div className="min-h-screen bg-[#080b10] text-slate-100 relative flex flex-col overflow-x-hidden">
      {/* Full-bleed Katanga Atmospheric Backdrop */}
      <div className="fixed inset-0 pointer-events-none z-0">
        {!heroError ? (
          <img
            src={HERO_RACE_BANNER_URL}
            alt="Rues de Lubumbashi et Kolwezi"
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="w-full h-full object-cover object-center opacity-50"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-amber-950/60 via-[#080b10] to-[#080b10]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#080b10] via-[#080b10]/82 to-[#080b10]/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080b10] via-transparent to-[#080b10]/85" />
      </div>

      {/* Top Navigation Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-3 flex items-center justify-between gap-4 border-b border-white/10">
        <div className="flex items-center gap-3 shrink-0">
          <img
            src="/icon-192.png"
            alt="Icône Manseba"
            className="w-10 h-10 rounded-md object-cover border border-[#FACC15]/75 shadow"
          />
          <div className="leading-none">
            <div className="gta-badge-3d text-base sm:text-lg tracking-wider text-white whitespace-nowrap">
              MANSEBA
            </div>
            <div className="text-[10px] text-slate-400 tracking-wide mt-0.5 whitespace-nowrap">
              Lubumbashi · Kolwezi
            </div>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('parcours')}
            className={`transition-colors whitespace-nowrap cursor-pointer pb-0.5 border-b-2 ${
              activeTab === 'parcours'
                ? 'text-[#FACC15] border-[#FACC15]'
                : 'border-transparent hover:text-white'
            }`}
          >
            Villes
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('missions')}
            className={`transition-colors whitespace-nowrap cursor-pointer pb-0.5 border-b-2 ${
              activeTab === 'missions'
                ? 'text-[#FACC15] border-[#FACC15]'
                : 'border-transparent hover:text-white'
            }`}
          >
            Missions
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('garage')}
            className={`transition-colors whitespace-nowrap cursor-pointer pb-0.5 border-b-2 ${
              activeTab === 'garage'
                ? 'text-[#FACC15] border-[#FACC15]'
                : 'border-transparent hover:text-white'
            }`}
          >
            Garage
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('classement')}
            className={`transition-colors whitespace-nowrap cursor-pointer pb-0.5 border-b-2 ${
              activeTab === 'classement'
                ? 'text-[#FACC15] border-[#FACC15]'
                : 'border-transparent hover:text-white'
            }`}
          >
            Classement
          </button>
          <button
            type="button"
            onClick={() => onOpenSettings('about')}
            className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            À propos
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Activer le son' : 'Couper le son'}
            className="min-h-[40px] px-3 py-2 border border-white/20 bg-[#0d1118]/85 hover:border-[#FACC15] text-slate-100 flex items-center gap-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-slate-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#FACC15]" />
            )}
            <span className="hidden sm:inline">{muted ? 'Son coupé' : 'Son activé'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSettings('settings')}
            aria-label="Ouvrir les réglages"
            className="min-h-[40px] w-10 border border-white/20 bg-[#0d1118]/85 hover:border-[#FACC15] text-slate-100 flex items-center justify-center cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenSettings('about')}
            aria-label="À propos du développeur"
            className="md:hidden min-h-[40px] w-10 border border-white/20 bg-[#0d1118]/85 text-slate-100 flex items-center justify-center cursor-pointer"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Hero & Selection Arena */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col justify-between gap-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Hero Title + City / Missions / Garage / Leaderboard */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div>
              <h1 className="gta-title-3d text-4xl sm:text-6xl leading-none text-white">
                MANSEBA <span className="text-[#FACC15]">TWENDE</span>
                <span className="inline-block w-3 h-3 bg-[#EA580C] ml-2 align-baseline" />
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-slate-200 max-w-xl leading-snug">
                Course réaliste façon console : choisissez les rues de Lubumbashi
                (Kuluna) ou de Kolwezi (Biongozis) et enchaînez les missions.
              </p>
            </div>

            {/* Mobile Tab Switcher */}
            <div className="grid grid-cols-4 gap-1.5 md:hidden">
              <button
                type="button"
                onClick={() => setActiveTab('parcours')}
                className={`min-h-[40px] px-2 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                  activeTab === 'parcours'
                    ? 'bg-[#FACC15] text-slate-950 border-[#FACC15]'
                    : 'bg-[#0d1118]/85 text-slate-200 border-white/15'
                }`}
              >
                Villes
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('missions')}
                className={`min-h-[40px] px-2 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                  activeTab === 'missions'
                    ? 'bg-[#FACC15] text-slate-950 border-[#FACC15]'
                    : 'bg-[#0d1118]/85 text-slate-200 border-white/15'
                }`}
              >
                Missions
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('garage')}
                className={`min-h-[40px] px-2 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                  activeTab === 'garage'
                    ? 'bg-[#FACC15] text-slate-950 border-[#FACC15]'
                    : 'bg-[#0d1118]/85 text-slate-200 border-white/15'
                }`}
              >
                Garage
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('classement')}
                className={`min-h-[40px] px-2 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                  activeTab === 'classement'
                    ? 'bg-[#FACC15] text-slate-950 border-[#FACC15]'
                    : 'bg-[#0d1118]/85 text-slate-200 border-white/15'
                }`}
              >
                Top 5
              </button>
            </div>

            {activeTab === 'parcours' ? (
              <div className="flex flex-col gap-3">
                {routes.map((route, idx) => {
                  const active = selectedRoute === route.id;
                  const borderAccent =
                    idx === 0
                      ? active
                        ? 'border-[#FACC15] bg-[#0f141e]/95'
                        : 'border-white/20 bg-[#0d1118]/85 hover:border-[#FACC15]/70'
                      : active
                      ? 'border-[#EA580C] bg-[#0f141e]/95'
                      : 'border-white/20 bg-[#0d1118]/85 hover:border-[#EA580C]/70';

                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => onSelectRoute(route.id)}
                      className={`text-left p-4 border transition-all cursor-pointer flex flex-col gap-1.5 ${borderAccent}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-base sm:text-lg text-white">
                          {route.name}
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            active ? 'text-[#FACC15]' : 'text-slate-400'
                          }`}
                        >
                          {active ? 'Ville choisie' : 'Choisir'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-300">{route.description}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                        <span className="text-slate-400">
                          Avenues : {route.landmarks.slice(0, 3).join(' · ')}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-rose-400">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Menace : {route.threatName}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : activeTab === 'missions' ? (
              <div className="flex flex-col gap-2">
                {missions.map((m) => {
                  const active = selectedMission === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMission(m.id)}
                      className={`text-left p-3.5 border transition-all cursor-pointer flex flex-col gap-1 ${
                        active
                          ? 'bg-[#121926]/95 border-[#FACC15]'
                          : 'bg-[#0d1118]/85 border-white/15 hover:border-white/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-sm sm:text-base text-white flex items-center gap-2">
                          <Flag
                            className={`w-4 h-4 ${active ? 'text-[#FACC15]' : 'text-slate-400'}`}
                          />
                          {m.title}
                        </span>
                        <span className="font-mono-num text-xs font-bold text-emerald-400">
                          {m.rewardScore > 0 ? `+${m.rewardScore} pts` : 'Libre'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">{m.descriptionByCity[selectedRoute]}</p>
                    </button>
                  );
                })}
              </div>
            ) : activeTab === 'garage' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {vehicles.map((v) => {
                  const active = selectedVehicle === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onSelectVehicle(v.id)}
                      className={`text-left p-3.5 border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                        active
                          ? 'bg-[#121926]/95 border-[#FACC15]'
                          : 'bg-[#0d1118]/85 border-white/15 hover:border-white/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="font-display font-bold text-sm text-white">{v.name}</div>
                          <div className="text-[11px] text-[#FACC15]">{v.tagline}</div>
                        </div>
                        <div className="w-14 h-14 overflow-hidden bg-[#1e2430] border border-white/15 shrink-0">
                          <img
                            src={v.previewImage}
                            alt={v.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug">{v.description}</p>
                      <div className="flex flex-col gap-1 pt-1.5 border-t border-white/10">
                        <StatBars label="Vitesse" value={v.ratingSpeed} />
                        <StatBars label="Maniabilité" value={v.ratingHandling} />
                        <StatBars label="Résistance" value={v.ratingArmor} />
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="bg-[#0d1118]/90 border border-white/15 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div className="font-display font-bold text-base text-white flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-[#FACC15]" />
                    Classement local · Top 5
                  </div>
                  <span className="text-xs text-slate-400">Sauvegardé hors-ligne</span>
                </div>
                {leaderboard.length === 0 ? (
                  <p className="text-sm text-slate-400 py-4 text-center">
                    Aucune course enregistrée pour le moment. Lance une partie pour inscrire{' '}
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
                        className="flex items-center justify-between gap-3 px-3 py-2 bg-[#121823] border border-white/10 text-xs sm:text-sm"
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
                            · {ROUTES[entry.routeId]?.cityLabel ?? 'Katanga'} ·{' '}
                            {VEHICLES[entry.vehicleId]?.name ?? entry.vehicleId}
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

          {/* Right Floating "BRIEFING" Card */}
          <div className="lg:col-span-5 flex flex-col gap-3 lg:mt-4">
            <div className="ps4-panel border border-white/20 p-5 flex flex-col gap-3.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <div className="text-[11px] font-bold tracking-wider text-[#FACC15]">
                    COURSE · {currentRoute.cityLabel.toUpperCase()}
                  </div>
                  <div className="gta-title-3d text-2xl sm:text-3xl text-white mt-0.5">
                    {currentRoute.shortTitle}
                  </div>
                </div>
                <MapPin className="w-5 h-5 text-[#FACC15] shrink-0" />
              </div>

              <div className="text-xs sm:text-sm text-slate-300">{currentRoute.routeSummary}</div>

              {/* Active Mission Summary Box */}
              <div className="bg-[#121823] border border-white/10 p-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] text-[#FACC15] font-semibold">Mission de départ</div>
                  <div className="font-display font-bold text-sm text-white truncate">
                    {currentMission.title}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    {currentMission.descriptionByCity[selectedRoute]}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('missions')}
                  className="px-2.5 py-1.5 border border-white/20 hover:border-[#FACC15] text-xs font-semibold text-white transition-colors cursor-pointer shrink-0"
                >
                  Choisir
                </button>
              </div>

              {/* Selected Vehicle Mini Row */}
              <div className="flex items-center justify-between gap-3 bg-[#121823] border border-white/10 p-3">
                <div className="flex items-center gap-3">
                  <img
                    src={currentVehicle.previewImage}
                    alt={currentVehicle.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 object-cover border border-white/15 bg-[#1e2430]"
                  />
                  <div>
                    <div className="text-xs text-slate-400">Véhicule prêt</div>
                    <div className="font-display font-bold text-sm text-white">
                      {currentVehicle.name}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab(activeTab === 'garage' ? 'parcours' : 'garage')}
                  className="px-3 py-1.5 border border-white/20 hover:border-[#FACC15] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  {activeTab === 'garage' ? 'Voir villes' : 'Changer'}
                </button>
              </div>

              {/* Difficulty Selector */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Difficulté</span>
                  <span className="text-slate-200 font-medium">{currentDiff.description}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {difficulties.map((d) => {
                    const active = selectedDifficulty === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onSelectDifficulty(d.id)}
                        className={`min-h-[38px] py-1.5 px-2 text-xs font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-white text-slate-950 border-white'
                            : 'bg-[#121823] text-slate-300 border-white/15 hover:border-white/40'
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

        {/* Bottom Manseba Twende Action Bar */}
        <div className="flex flex-col gap-2 pt-1 pb-2">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Editable Pilot Name with Cartoon Motard Avatar & NO Default Name */}
              <label className="ps4-panel p-3 border border-white/20 focus-within:border-[#FACC15] transition-colors flex items-center gap-3 cursor-text">
                <img
                  src="/motard-avatar.png"
                  alt="Motard Wewa"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-md object-cover border border-[#FACC15]/70 shrink-0"
                />
                <div className="min-w-0 flex-1 flex flex-col gap-1">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <User className="w-3 h-3 text-[#FACC15]" />
                    Nom du joueur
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
                onClick={() => setActiveTab('missions')}
                className="text-left p-3.5 ps4-panel border border-amber-500/45 hover:border-amber-400 transition-colors cursor-pointer"
              >
                <div className="gta-badge-3d text-sm text-white">Missions</div>
                <div className="text-xs text-slate-400 mt-0.5 truncate">
                  {currentMission.shortTitle}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('classement')}
                className="text-left p-3.5 ps4-panel border border-emerald-500/45 hover:border-emerald-400 flex flex-col justify-center cursor-pointer transition-colors"
              >
                <div className="gta-badge-3d text-sm text-white flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-[#FACC15]" />
                  <span className="font-mono-num">{highScore.toLocaleString('fr-FR')}</span>
                </div>
                <div className="text-xs text-slate-400 mt-0.5">Meilleur score · Top 5</div>
              </button>
            </div>

            <button
              type="button"
              onClick={onStart}
              className="lg:col-span-5 min-h-[68px] px-6 py-4 bg-[#FACC15] hover:bg-[#fde047] active:scale-[0.99] text-slate-950 flex items-center justify-between gap-4 shadow-xl shadow-yellow-500/20 border-b-4 border-amber-600 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <ArrowRight className="w-6 h-6 stroke-[2.75]" />
                <div className="text-left leading-none">
                  <div className="font-display text-2xl sm:text-3xl tracking-wide drop-shadow-sm">
                    TWENDE !
                  </div>
                  <div className="text-[11px] font-bold tracking-wider mt-1">
                    LANCER LA COURSE
                  </div>
                </div>
              </div>
              {displayPilot ? (
                <span className="text-xs font-bold px-2.5 py-1 bg-slate-950 text-[#FACC15] max-w-[115px] truncate">
                  {displayPilot}
                </span>
              ) : (
                <span className="text-xs font-bold px-2.5 py-1 bg-slate-950/15 text-slate-950">
                  JOUER
                </span>
              )}
            </button>
          </div>

          <div className="text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2">
              <span className="text-[#FACC15]">◆</span>
              <span>
                {displayPilot ? (
                  <>
                    <strong className="text-slate-200">{displayPilot}</strong> ·{' '}
                  </>
                ) : null}
                {currentRoute.cityLabel} ·{' '}
                {highScore > 0
                  ? `record local à battre : ${highScore.toLocaleString('fr-FR')} pts.`
                  : 'ton premier record local t’attend.'}
              </span>
            </div>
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
