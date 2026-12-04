import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameOverModal } from './components/GameOverModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { LevelCompleteModal } from './components/LevelCompleteModal';
import { PauseModal } from './components/PauseModal';
import {
  PrivacyConsentModal,
  hasAcceptedPrivacyPolicy,
  savePrivacyPolicyAccepted,
} from './components/PrivacyConsentModal';
import { SettingsAboutModal } from './components/SettingsAboutModal';
import { StartScreen, StartScreenTab } from './components/StartScreen';
import { TouchControls } from './components/TouchControls';
import { soundEngine } from './game/audio';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  GYRO_STORAGE_KEY,
  MUSIC_STORAGE_KEY,
  VEHICLES,
  clearSavedHighScore,
  getHighestUnlockedLevel,
  getLevelConfig,
  getOwnedVehicles,
  getSavedHighScore,
  getSavedLeaderboard,
  getSavedLevelStars,
  getSavedPlayerName,
  getSavedWalletPoints,
  saveOwnedVehicles,
  savePlayerName,
  saveWalletPoints,
} from './game/constants';
import {
  GameSimulation,
  createSimulation,
  getHudSnapshot,
  setSimulationWeather,
  stepSimulation,
  triggerSiren,
} from './game/engine';
import { KatangaScene3D } from './game/renderer3d';
import {
  CameraMode,
  DifficultyId,
  GameOverSummary,
  GameState,
  HudSnapshot,
  InputState,
  LeaderboardEntry,
  LevelCompleteSummary,
  RouteId,
  VehicleId,
  WeatherMode,
  WeatherPreference,
} from './game/types';

const CAMERA_MODES: CameraMode[] = ['chase', 'hood', 'aerial'];
const WEATHER_MODES: WeatherMode[] = ['day', 'rain', 'night'];

function getSavedFlag(key: string, defaultValue: boolean): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return defaultValue;
    const raw = window.localStorage.getItem(key);
    if (raw === null) return defaultValue;
    return raw === '1';
  } catch {
    return defaultValue;
  }
}

function saveFlag(key: string, value: boolean): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value ? '1' : '0');
    }
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [menuTab, setMenuTab] = useState<StartScreenTab>('niveaux');
  const [playerName, setPlayerName] = useState<string>(() => getSavedPlayerName());
  const [highestUnlockedLevel, setHighestUnlockedLevel] = useState<number>(() =>
    getHighestUnlockedLevel()
  );
  const [selectedLevel, setSelectedLevel] = useState<number>(() => getHighestUnlockedLevel());
  const [levelStars, setLevelStars] = useState<Record<number, number>>(() => getSavedLevelStars());
  const [isFreeRoam, setIsFreeRoam] = useState<boolean>(false);
  const [routeId, setRouteId] = useState<RouteId>(
    () => getLevelConfig(getHighestUnlockedLevel()).routeId
  );
  const [weatherPreference, setWeatherPreference] = useState<WeatherPreference>('auto');
  const [walletPoints, setWalletPoints] = useState<number>(() => getSavedWalletPoints());
  const [ownedVehicles, setOwnedVehicles] = useState<VehicleId[]>(() => getOwnedVehicles());
  const [vehicleId, setVehicleId] = useState<VehicleId>('moto');
  const [difficultyId, setDifficultyId] = useState<DifficultyId>('facile');
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [highScore, setHighScore] = useState<number>(() => getSavedHighScore());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => getSavedLeaderboard());
  const [muted, setMuted] = useState<boolean>(false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() =>
    getSavedFlag(MUSIC_STORAGE_KEY, true)
  );
  const [gyroEnabled, setGyroEnabled] = useState<boolean>(() =>
    getSavedFlag(GYRO_STORAGE_KEY, true)
  );
  const [gameOverSummary, setGameOverSummary] = useState<GameOverSummary | null>(null);
  const [levelCompleteSummary, setLevelCompleteSummary] = useState<LevelCompleteSummary | null>(
    null
  );
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [settingsModalTab, setSettingsModalTab] = useState<'settings' | 'about' | null>(null);
  const [showHowToPlay, setShowHowToPlay] = useState<boolean>(false);
  const [privacyAccepted, setPrivacyAccepted] = useState<boolean>(() => hasAcceptedPrivacyPolicy());
  const [showPrivacyViewer, setShowPrivacyViewer] = useState<boolean>(false);
  const [runSeed, setRunSeed] = useState<number>(0);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const scene3dRef = useRef<KatangaScene3D | null>(null);
  const simRef = useRef<GameSimulation | null>(null);
  const gameStateRef = useRef<GameState>(gameState);
  const activePointerIdRef = useRef<number | null>(null);
  const gyroRawAngleRef = useRef<number>(0);
  const gyroZeroOffsetRef = useRef<number>(0);
  const gyroNeedsAutoZeroRef = useRef<boolean>(false);
  const smoothedTiltRef = useRef<number>(0);

  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    accelerate: false,
    brake: false,
    pointerSteerX: null,
    tiltSteer: null,
  });

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    soundEngine.setMusicEnabled(musicEnabled);
  }, [musicEnabled]);

  const requestGyroPermissionIfNeeded = useCallback(async () => {
    try {
      const DeviceOrient = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (DeviceOrient && typeof DeviceOrient.requestPermission === 'function') {
        const res = await DeviceOrient.requestPermission();
        if (res !== 'granted') {
          setGyroEnabled(false);
          saveFlag(GYRO_STORAGE_KEY, false);
        }
      }
    } catch {
      // Ignore on browsers/WebViews where DeviceOrientation needs no permission prompt
    }
  }, []);

  const resetInputs = useCallback(() => {
    inputRef.current = {
      left: false,
      right: false,
      accelerate: false,
      brake: false,
      pointerSteerX: null,
      tiltSteer: null,
    };
    activePointerIdRef.current = null;
  }, []);

  const handleChangePlayerName = useCallback((nextName: string) => {
    const cleaned = nextName.slice(0, 18);
    setPlayerName(cleaned);
    savePlayerName(cleaned);
  }, []);

  const handleSelectLevel = useCallback(
    (level: number) => {
      // Enforce sequential 1 -> 100 unlock rule
      if (level < 1 || level > highestUnlockedLevel) return;
      setSelectedLevel(level);
    },
    [highestUnlockedLevel]
  );

  const handleBuyVehicle = useCallback(
    (id: VehicleId): boolean => {
      const cfg = VEHICLES[id];
      if (!cfg) return false;
      if (ownedVehicles.includes(id)) {
        setVehicleId(id);
        return true;
      }
      if (walletPoints < cfg.price) return false;
      const nextWallet = saveWalletPoints(walletPoints - cfg.price);
      const nextOwned = saveOwnedVehicles([...ownedVehicles, id]);
      setWalletPoints(nextWallet);
      setOwnedVehicles(nextOwned);
      setVehicleId(id);
      soundEngine.unlock();
      soundEngine.playMissionComplete();
      return true;
    },
    [ownedVehicles, walletPoints]
  );

  const handleCycleCamera = useCallback(() => {
    setCameraMode((prev) => {
      const idx = CAMERA_MODES.indexOf(prev);
      const next = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length];
      if (simRef.current) {
        simRef.current.cameraMode = next;
        setHud(getHudSnapshot(simRef.current));
      }
      return next;
    });
  }, []);

  const handleCycleWeather = useCallback(() => {
    if (!simRef.current) return;
    const idx = WEATHER_MODES.indexOf(simRef.current.weather);
    const next = WEATHER_MODES[(idx + 1) % WEATHER_MODES.length];
    setSimulationWeather(simRef.current, next);
    setHud(getHudSnapshot(simRef.current));
  }, []);

  const handleTriggerSiren = useCallback(() => {
    if (simRef.current && gameStateRef.current === 'PLAYING') {
      soundEngine.unlock();
      triggerSiren(simRef.current);
      setHud(getHudSnapshot(simRef.current));
    }
  }, []);

  const launchRace = useCallback(
    (opts?: { level?: number; route?: RouteId; freeRoam?: boolean }) => {
      // Request iOS/mobile tilt permission synchronously inside the user gesture
      if (gyroEnabled) {
        void requestGyroPermissionIfNeeded();
      }
      const targetFreeRoam = opts?.freeRoam ?? isFreeRoam;
      const targetLevel = Math.min(getHighestUnlockedLevel(), opts?.level ?? selectedLevel);
      const targetRoute = opts?.route ?? routeId;

      soundEngine.unlock();
      soundEngine.setMuted(muted);
      soundEngine.setMusicEnabled(musicEnabled);
      soundEngine.setLevel(targetLevel);
      soundEngine.startMusic(targetLevel);
      gyroZeroOffsetRef.current = 0;
      gyroNeedsAutoZeroRef.current = true;
      smoothedTiltRef.current = 0;
      resetInputs();
      setGameOverSummary(null);
      setLevelCompleteSummary(null);
      setSettingsModalTab(null);
      setShowHowToPlay(false);

      const activePilot = playerName.trim();
      if (activePilot !== playerName) {
        setPlayerName(activePilot);
      }
      savePlayerName(activePilot);

      const safeVehicle = ownedVehicles.includes(vehicleId) ? vehicleId : 'moto';
      const weatherOverride = weatherPreference === 'auto' ? undefined : weatherPreference;

      const sim = createSimulation(
        activePilot,
        targetRoute,
        safeVehicle,
        difficultyId,
        targetLevel,
        targetFreeRoam,
        weatherOverride,
        cameraMode,
        ARENA_HEIGHT
      );
      simRef.current = sim;
      setHud(getHudSnapshot(sim));
      setRunSeed((n) => n + 1);
      setGameState('PLAYING');
    },
    [
      cameraMode,
      difficultyId,
      gyroEnabled,
      isFreeRoam,
      musicEnabled,
      muted,
      ownedVehicles,
      playerName,
      requestGyroPermissionIfNeeded,
      resetInputs,
      routeId,
      selectedLevel,
      vehicleId,
      weatherPreference,
    ]
  );

  const handleNextLevel = useCallback(() => {
    if (!levelCompleteSummary?.nextLevel) return;
    const nextLvl = levelCompleteSummary.nextLevel;
    const nextCfg = getLevelConfig(nextLvl);
    setSelectedLevel(nextLvl);
    setRouteId(nextCfg.routeId);
    setIsFreeRoam(false);
    launchRace({ level: nextLvl, route: nextCfg.routeId, freeRoam: false });
  }, [launchRace, levelCompleteSummary]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleMusic = useCallback(() => {
    setMusicEnabled((prev) => {
      const next = !prev;
      saveFlag(MUSIC_STORAGE_KEY, next);
      soundEngine.unlock();
      soundEngine.setMusicEnabled(next);
      return next;
    });
  }, []);

  const handleToggleGyro = useCallback(() => {
    setGyroEnabled((prev) => {
      const next = !prev;
      saveFlag(GYRO_STORAGE_KEY, next);
      if (next) {
        gyroNeedsAutoZeroRef.current = true;
        smoothedTiltRef.current = 0;
        void requestGyroPermissionIfNeeded();
      } else {
        smoothedTiltRef.current = 0;
        inputRef.current.tiltSteer = null;
      }
      return next;
    });
  }, [requestGyroPermissionIfNeeded]);

  const handleResetHighScore = useCallback(() => {
    clearSavedHighScore();
    setHighScore(0);
    setLeaderboard([]);
    if (simRef.current) {
      simRef.current.highScore = 0;
      simRef.current.previousHighScore = 0;
    }
  }, []);

  const handlePause = useCallback(() => {
    if (gameState === 'PLAYING') {
      soundEngine.stopEngine();
      soundEngine.stopMusic();
      resetInputs();
      setGameState('PAUSED');
    } else if (gameState === 'PAUSED' && !settingsModalTab) {
      soundEngine.unlock();
      soundEngine.startMusic();
      setGameState('PLAYING');
    }
  }, [gameState, resetInputs, settingsModalTab]);

  const handleOpenSettingsInGame = useCallback(() => {
    if (gameState === 'PLAYING') {
      soundEngine.stopEngine();
      soundEngine.stopMusic();
      resetInputs();
      setGameState('PAUSED');
    }
    setSettingsModalTab('settings');
  }, [gameState, resetInputs]);

  const handleBackToMenu = useCallback(
    (tab: StartScreenTab = 'niveaux') => {
      soundEngine.stopEngine();
      soundEngine.stopMusic();
      resetInputs();
      simRef.current = null;
      setGameOverSummary(null);
      setLevelCompleteSummary(null);
      setSettingsModalTab(null);
      setHighScore(getSavedHighScore());
      setLeaderboard(getSavedLeaderboard());
      setWalletPoints(getSavedWalletPoints());
      setHighestUnlockedLevel(getHighestUnlockedLevel());
      setLevelStars(getSavedLevelStars());
      setOwnedVehicles(getOwnedVehicles());
      setMenuTab(tab);
      setGameState('TITLE_MENU');
    },
    [resetInputs]
  );

  // Keyboard controls (steering, boost/brake, siren E, weather M, camera C, pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsModalTab) {
        if (e.key === 'Escape') setSettingsModalTab(null);
        return;
      }
      if (gameState !== 'PLAYING' && gameState !== 'PAUSED') return;

      const key = e.key.toLowerCase();
      if (key === ' ' || key === 'p' || key === 'escape') {
        e.preventDefault();
        handlePause();
        return;
      }

      if (gameState !== 'PLAYING') return;

      if (key === 'c') {
        e.preventDefault();
        handleCycleCamera();
      } else if (key === 'm') {
        e.preventDefault();
        handleCycleWeather();
      } else if (key === 'e' || e.key === 'Shift') {
        e.preventDefault();
        handleTriggerSiren();
      } else if (e.key === 'ArrowLeft' || key === 'a' || key === 'q') {
        e.preventDefault();
        inputRef.current.left = true;
        inputRef.current.pointerSteerX = null;
      } else if (e.key === 'ArrowRight' || key === 'd') {
        e.preventDefault();
        inputRef.current.right = true;
        inputRef.current.pointerSteerX = null;
      } else if (e.key === 'ArrowUp' || key === 'w' || key === 'z') {
        e.preventDefault();
        inputRef.current.accelerate = true;
      } else if (e.key === 'ArrowDown' || key === 's') {
        e.preventDefault();
        inputRef.current.brake = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (e.key === 'ArrowLeft' || key === 'a' || key === 'q') {
        inputRef.current.left = false;
      } else if (e.key === 'ArrowRight' || key === 'd') {
        inputRef.current.right = false;
      } else if (e.key === 'ArrowUp' || key === 'w' || key === 'z') {
        inputRef.current.accelerate = false;
      } else if (e.key === 'ArrowDown' || key === 's') {
        inputRef.current.brake = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    gameState,
    handleCycleCamera,
    handleCycleWeather,
    handlePause,
    handleTriggerSiren,
    settingsModalTab,
  ]);

  // Mount & drive Three.js WebGL world when race starts
  useEffect(() => {
    if (gameState === 'TITLE_MENU' || runSeed === 0) {
      soundEngine.stopEngine();
      return;
    }

    const mount = canvasMountRef.current;
    const initialSim = simRef.current;
    if (!mount || !initialSim) return;

    const scene3d = new KatangaScene3D(
      mount,
      initialSim.routeId,
      initialSim.vehicleId,
      initialSim.playerName,
      initialSim.weather
    );
    scene3dRef.current = scene3d;

    const handleResize = () => {
      scene3d.resize();
    };
    const observer = new ResizeObserver(handleResize);
    observer.observe(mount);
    window.addEventListener('resize', handleResize);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    function afterDraw(cb: () => void) {
      const gl = scene3d.renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const sim = simRef.current;
      if (sim) {
        if (gameStateRef.current === 'PLAYING') {
          const outcome = stepSimulation(sim, dt, inputRef.current);
          if (outcome?.kind === 'level_complete') {
            soundEngine.stopEngine();
            setHud(getHudSnapshot(sim));
            setWalletPoints(outcome.summary.newWalletBalance);
            setHighestUnlockedLevel(getHighestUnlockedLevel());
            setLevelStars(getSavedLevelStars());
            setHighScore(getSavedHighScore());
            setLeaderboard(getSavedLeaderboard());
            setLevelCompleteSummary(outcome.summary);
            setGameState('LEVEL_COMPLETE');
          } else if (outcome?.kind === 'game_over') {
            soundEngine.stopEngine();
            setHud(getHudSnapshot(sim));
            setWalletPoints(outcome.summary.newWalletBalance);
            setHighScore(Math.max(getSavedHighScore(), outcome.summary.score));
            setLeaderboard(getSavedLeaderboard());
            setGameOverSummary(outcome.summary);
            setGameState('GAME_OVER');
          } else {
            hudSyncAccum += dt;
            if (hudSyncAccum >= 0.075) {
              hudSyncAccum = 0;
              setHud(getHudSnapshot(sim));
            }
          }
        }

        scene3d.syncAndRender(sim, gameStateRef.current === 'PLAYING' ? dt : 0);
      }

      if (scene3d.isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (scene3d.isSoftwareGl) {
      tick();
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      scene3d.dispose();
      scene3dRef.current = null;
    };
  }, [runSeed, gameState === 'TITLE_MENU']);

  useEffect(() => {
    if (gameState === 'PLAYING') {
      soundEngine.startMusic(simRef.current?.level);
    } else {
      soundEngine.stopMusic();
    }
  }, [gameState]);

  // Smooth, gentle phone tilt steering (DeviceOrientationEvent)
  useEffect(() => {
    if (gameState !== 'PLAYING' || !gyroEnabled || typeof window === 'undefined') {
      inputRef.current.tiltSteer = null;
      return;
    }

    const handleDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null && e.beta === null) return;
      const screenAngle =
        window.screen?.orientation?.angle ??
        (typeof window.orientation === 'number' ? window.orientation : 0);

      let rawTilt = 0;
      if (screenAngle === 90) {
        rawTilt = e.beta ?? 0;
      } else if (screenAngle === -90 || screenAngle === 270) {
        rawTilt = -(e.beta ?? 0);
      } else if (screenAngle === 180) {
        rawTilt = -(e.gamma ?? 0);
      } else {
        rawTilt = e.gamma ?? 0;
      }

      gyroRawAngleRef.current = rawTilt;
      if (gyroNeedsAutoZeroRef.current) {
        // Clamp auto-zero offset to realistic holding tilt so an extreme initial angle never locks steering
        gyroZeroOffsetRef.current = Math.max(-18, Math.min(18, rawTilt));
        gyroNeedsAutoZeroRef.current = false;
      }
      const delta = rawTilt - gyroZeroOffsetRef.current;
      const deadzone = 6.0;
      let targetSteer = 0;
      if (Math.abs(delta) > deadzone) {
        const effective = Math.sign(delta) * (Math.abs(delta) - deadzone);
        const norm = Math.max(-1, Math.min(1, effective / 28));
        targetSteer = Math.sign(norm) * Math.pow(Math.abs(norm), 1.35);
      }
      smoothedTiltRef.current += (targetSteer - smoothedTiltRef.current) * 0.16;
      if (Math.abs(smoothedTiltRef.current) < 0.015 && targetSteer === 0) {
        smoothedTiltRef.current = 0;
      }
      inputRef.current.tiltSteer = smoothedTiltRef.current;
    };

    window.addEventListener('deviceorientation', handleDeviceOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
      smoothedTiltRef.current = 0;
      inputRef.current.tiltSteer = null;
    };
  }, [gameState, gyroEnabled]);

  useEffect(() => {
    return () => {
      soundEngine.stopEngine();
      soundEngine.stopMusic();
    };
  }, []);

  const updatePointerSteer = (clientX: number) => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const rect = mount.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = ((clientX - rect.left) / rect.width) * ARENA_WIDTH;
    inputRef.current.pointerSteerX = Math.max(0, Math.min(ARENA_WIDTH, relX));
  };

  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gameState !== 'PLAYING') return;
    activePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updatePointerSteer(e.clientX);
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gameState !== 'PLAYING') return;
    if (activePointerIdRef.current !== e.pointerId) return;
    updatePointerSteer(e.clientX);
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current === e.pointerId) {
      activePointerIdRef.current = null;
      inputRef.current.pointerSteerX = null;
    }
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="w-full min-h-[100dvh] overflow-x-hidden">
        <StartScreen
          initialTab={menuTab}
          playerName={playerName}
          selectedRoute={routeId}
          selectedVehicle={vehicleId}
          selectedDifficulty={difficultyId}
          selectedLevel={selectedLevel}
          highestUnlockedLevel={highestUnlockedLevel}
          levelStars={levelStars}
          isFreeRoam={isFreeRoam}
          weatherPreference={weatherPreference}
          walletPoints={walletPoints}
          ownedVehicles={ownedVehicles}
          highScore={highScore}
          leaderboard={leaderboard}
          muted={muted}
          onChangePlayerName={handleChangePlayerName}
          onSelectRoute={setRouteId}
          onSelectVehicle={setVehicleId}
          onBuyVehicle={handleBuyVehicle}
          onSelectDifficulty={setDifficultyId}
          onSelectLevel={handleSelectLevel}
          onToggleFreeRoam={setIsFreeRoam}
          onSelectWeather={setWeatherPreference}
          onToggleMute={handleToggleMute}
          onOpenSettings={(tab) => setSettingsModalTab(tab)}
          onOpenHowToPlay={() => setShowHowToPlay(true)}
          onStart={() => launchRace()}
        />
        {settingsModalTab && (
          <SettingsAboutModal
            initialTab={settingsModalTab}
            muted={muted}
            musicEnabled={musicEnabled}
            gyroEnabled={gyroEnabled}
            highScore={highScore}
            onToggleMute={handleToggleMute}
            onToggleMusic={handleToggleMusic}
            onToggleGyro={handleToggleGyro}
            onResetHighScore={handleResetHighScore}
            onOpenHowToPlay={() => {
              setSettingsModalTab(null);
              setShowHowToPlay(true);
            }}
            onOpenPrivacyPolicy={() => setShowPrivacyViewer(true)}
            onClose={() => setSettingsModalTab(null)}
          />
        )}
        {showHowToPlay && (
          <HowToPlayModal
            onClose={() => setShowHowToPlay(false)}
            onStartNow={() => {
              setShowHowToPlay(false);
              launchRace();
            }}
          />
        )}
        {(!privacyAccepted || showPrivacyViewer) && (
          <PrivacyConsentModal
            readOnly={privacyAccepted && showPrivacyViewer}
            onAccept={() => {
              savePrivacyPolicyAccepted();
              setPrivacyAccepted(true);
              setShowPrivacyViewer(false);
            }}
            onClose={() => setShowPrivacyViewer(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="h-[100dvh] w-full bg-[#070b14] text-slate-100 relative overflow-hidden select-none">
      {/* Full-Viewport WebGL Scene Container (Isolated from React HUD children) */}
      <div
        ref={canvasMountRef}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerUp}
        onPointerCancel={handleViewportPointerUp}
        className="absolute inset-0 w-full h-full touch-none"
      />

      {/* Semantic Floating DOM HUD & Simplified Bottom Dock */}
      <div className="relative z-10 h-full w-full pointer-events-none flex flex-col justify-between">
        {hud ? (
          <GameHud
            hud={hud}
            muted={muted}
            gyroEnabled={gyroEnabled}
            onPause={handlePause}
            onToggleMute={handleToggleMute}
            onToggleGyro={handleToggleGyro}
            onOpenSettings={handleOpenSettingsInGame}
            onCycleCamera={handleCycleCamera}
            onCycleWeather={handleCycleWeather}
          />
        ) : (
          <div />
        )}

        <div className="pointer-events-auto">
          <TouchControls
            sirenActiveSec={hud?.sirenActiveSec ?? 0}
            sirenCooldownSec={hud?.sirenCooldownSec ?? 0}
            onSteerLeft={(pressed) => {
              inputRef.current.left = pressed;
              if (pressed) inputRef.current.pointerSteerX = null;
            }}
            onSteerRight={(pressed) => {
              inputRef.current.right = pressed;
              if (pressed) inputRef.current.pointerSteerX = null;
            }}
            onAccelerate={(pressed) => {
              inputRef.current.accelerate = pressed;
            }}
            onTriggerSiren={handleTriggerSiren}
          />
        </div>
      </div>

      {gameState === 'PAUSED' && !settingsModalTab && !showHowToPlay && (
        <PauseModal
          onResume={() => {
            soundEngine.unlock();
            soundEngine.startMusic(simRef.current?.level);
            setGameState('PLAYING');
          }}
          onOpenHowToPlay={() => setShowHowToPlay(true)}
          onOpenSettings={() => setSettingsModalTab('settings')}
          onRestart={() => launchRace()}
          onBackToMenu={() => handleBackToMenu('niveaux')}
        />
      )}

      {showHowToPlay && <HowToPlayModal onClose={() => setShowHowToPlay(false)} />}

      {settingsModalTab && (
        <SettingsAboutModal
          initialTab={settingsModalTab}
          muted={muted}
          musicEnabled={musicEnabled}
          gyroEnabled={gyroEnabled}
          highScore={highScore}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onToggleGyro={handleToggleGyro}
          onResetHighScore={handleResetHighScore}
          onOpenHowToPlay={() => {
            setSettingsModalTab(null);
            setShowHowToPlay(true);
          }}
          onOpenPrivacyPolicy={() => setShowPrivacyViewer(true)}
          onClose={() => setSettingsModalTab(null)}
        />
      )}

      {showPrivacyViewer && (
        <PrivacyConsentModal
          readOnly
          onAccept={() => setShowPrivacyViewer(false)}
          onClose={() => setShowPrivacyViewer(false)}
        />
      )}

      {levelCompleteSummary && gameState === 'LEVEL_COMPLETE' && (
        <LevelCompleteModal
          summary={levelCompleteSummary}
          onNextLevel={handleNextLevel}
          onOpenGarage={() => handleBackToMenu('boutique')}
          onBackToMenu={() => handleBackToMenu('niveaux')}
        />
      )}

      {gameOverSummary && gameState === 'GAME_OVER' && (
        <GameOverModal
          summary={gameOverSummary}
          leaderboard={leaderboard}
          onReplay={() => launchRace()}
          onOpenGarage={() => handleBackToMenu('boutique')}
          onBackToMenu={() => handleBackToMenu('niveaux')}
        />
      )}
    </div>
  );
}
