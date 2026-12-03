import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameOverModal } from './components/GameOverModal';
import { PauseModal } from './components/PauseModal';
import { SettingsAboutModal } from './components/SettingsAboutModal';
import { StartScreen } from './components/StartScreen';
import { TouchControls } from './components/TouchControls';
import { soundEngine } from './game/audio';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  clearSavedHighScore,
  getSavedHighScore,
  getSavedLeaderboard,
  getSavedPlayerName,
  savePlayerName,
} from './game/constants';
import {
  GameSimulation,
  adjustSimulationThrottle,
  createSimulation,
  getHudSnapshot,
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
  MissionId,
  RouteId,
  VehicleId,
} from './game/types';

const CAMERA_MODES: CameraMode[] = ['chase', 'hood', 'aerial'];

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [playerName, setPlayerName] = useState<string>(() => getSavedPlayerName());
  const [routeId, setRouteId] = useState<RouteId>('lubumbashi');
  const [vehicleId, setVehicleId] = useState<VehicleId>('moto');
  const [difficultyId, setDifficultyId] = useState<DifficultyId>('normal');
  const [missionId, setMissionId] = useState<MissionId>('express_delivery');
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [highScore, setHighScore] = useState<number>(() => getSavedHighScore());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => getSavedLeaderboard());
  const [muted, setMuted] = useState<boolean>(false);
  const [gameOverSummary, setGameOverSummary] = useState<GameOverSummary | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [settingsModalTab, setSettingsModalTab] = useState<'settings' | 'about' | null>(null);
  const [runSeed, setRunSeed] = useState<number>(0);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const scene3dRef = useRef<KatangaScene3D | null>(null);
  const simRef = useRef<GameSimulation | null>(null);
  const gameStateRef = useRef<GameState>(gameState);
  const activePointerIdRef = useRef<number | null>(null);

  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    accelerate: false,
    brake: false,
    pointerSteerX: null,
  });

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  const resetInputs = useCallback(() => {
    inputRef.current = {
      left: false,
      right: false,
      accelerate: false,
      brake: false,
      pointerSteerX: null,
    };
    activePointerIdRef.current = null;
  }, []);

  const handleChangePlayerName = useCallback((nextName: string) => {
    const cleaned = nextName.slice(0, 18);
    setPlayerName(cleaned);
    savePlayerName(cleaned);
  }, []);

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

  const handleTriggerSiren = useCallback(() => {
    if (simRef.current && gameStateRef.current === 'PLAYING') {
      soundEngine.unlock();
      triggerSiren(simRef.current);
      setHud(getHudSnapshot(simRef.current));
    }
  }, []);

  const startRace = useCallback(() => {
    soundEngine.unlock();
    soundEngine.setMuted(muted);
    resetInputs();
    setGameOverSummary(null);
    setSettingsModalTab(null);

    const activePilot = playerName.trim() || 'Mutombo';
    if (activePilot !== playerName) {
      setPlayerName(activePilot);
      savePlayerName(activePilot);
    }

    const sim = createSimulation(
      activePilot,
      routeId,
      vehicleId,
      difficultyId,
      missionId,
      cameraMode,
      ARENA_HEIGHT
    );
    simRef.current = sim;
    setHud(getHudSnapshot(sim));
    setRunSeed((n) => n + 1);
    setGameState('PLAYING');
  }, [
    cameraMode,
    difficultyId,
    missionId,
    muted,
    playerName,
    resetInputs,
    routeId,
    vehicleId,
  ]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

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
      resetInputs();
      setGameState('PAUSED');
    } else if (gameState === 'PAUSED' && !settingsModalTab) {
      soundEngine.unlock();
      setGameState('PLAYING');
    }
  }, [gameState, resetInputs, settingsModalTab]);

  const handleOpenSettingsInGame = useCallback(() => {
    if (gameState === 'PLAYING') {
      soundEngine.stopEngine();
      resetInputs();
      setGameState('PAUSED');
    }
    setSettingsModalTab('settings');
  }, [gameState, resetInputs]);

  const handleBackToMenu = useCallback(() => {
    soundEngine.stopEngine();
    resetInputs();
    simRef.current = null;
    setGameOverSummary(null);
    setSettingsModalTab(null);
    setHighScore(getSavedHighScore());
    setLeaderboard(getSavedLeaderboard());
    setGameState('TITLE_MENU');
  }, [resetInputs]);

  // Keyboard controls (steering, throttle, siren E, 3D camera C, pause)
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
      } else if (
        e.key === 'ArrowUp' ||
        key === 'w' ||
        key === 'z' ||
        e.key === '+' ||
        e.key === '='
      ) {
        e.preventDefault();
        inputRef.current.accelerate = true;
      } else if (e.key === 'ArrowDown' || key === 's' || e.key === '-') {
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
      } else if (
        e.key === 'ArrowUp' ||
        key === 'w' ||
        key === 'z' ||
        e.key === '+' ||
        e.key === '='
      ) {
        inputRef.current.accelerate = false;
      } else if (e.key === 'ArrowDown' || key === 's' || e.key === '-') {
        inputRef.current.brake = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gameState, handleCycleCamera, handlePause, handleTriggerSiren, settingsModalTab]);

  // Mount & drive Three.js WebGL 3D world when race starts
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
      initialSim.playerName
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
          const endSummary = stepSimulation(sim, dt, inputRef.current);
          if (endSummary) {
            setHud(getHudSnapshot(sim));
            setHighScore(Math.max(getSavedHighScore(), endSummary.score));
            setLeaderboard(getSavedLeaderboard());
            setGameOverSummary(endSummary);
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
    return () => {
      soundEngine.stopEngine();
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
      <>
        <StartScreen
          playerName={playerName}
          selectedRoute={routeId}
          selectedVehicle={vehicleId}
          selectedDifficulty={difficultyId}
          selectedMission={missionId}
          highScore={highScore}
          leaderboard={leaderboard}
          muted={muted}
          onChangePlayerName={handleChangePlayerName}
          onSelectRoute={setRouteId}
          onSelectVehicle={setVehicleId}
          onSelectDifficulty={setDifficultyId}
          onSelectMission={setMissionId}
          onToggleMute={handleToggleMute}
          onOpenSettings={(tab) => setSettingsModalTab(tab)}
          onStart={startRace}
        />
        {settingsModalTab && (
          <SettingsAboutModal
            initialTab={settingsModalTab}
            muted={muted}
            highScore={highScore}
            onToggleMute={handleToggleMute}
            onResetHighScore={handleResetHighScore}
            onClose={() => setSettingsModalTab(null)}
          />
        )}
      </>
    );
  }

  return (
    <div className="h-[100dvh] w-full bg-[#080b10] text-slate-100 relative overflow-hidden select-none">
      {/* Full-Viewport 3D WebGL Scene Container (Isolated from React HUD children) */}
      <div
        ref={canvasMountRef}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerUp}
        onPointerCancel={handleViewportPointerUp}
        className="absolute inset-0 w-full h-full touch-none"
      />

      {/* Semantic Floating DOM HUD & Bottom Touch Dock */}
      <div className="relative z-10 h-full w-full pointer-events-none flex flex-col justify-between">
        {hud ? (
          <GameHud
            hud={hud}
            muted={muted}
            onPause={handlePause}
            onToggleMute={handleToggleMute}
            onOpenSettings={handleOpenSettingsInGame}
            onCycleCamera={handleCycleCamera}
          />
        ) : (
          <div />
        )}

        <div className="pointer-events-auto">
          <TouchControls
            speedKmh={hud?.speedKmh ?? 80}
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
            onBrake={(pressed) => {
              inputRef.current.brake = pressed;
            }}
            onStepSpeed={(delta) => {
              if (simRef.current && gameState === 'PLAYING') {
                adjustSimulationThrottle(simRef.current, delta);
              }
            }}
            onTriggerSiren={handleTriggerSiren}
          />
        </div>
      </div>

      {gameState === 'PAUSED' && !settingsModalTab && (
        <PauseModal
          onResume={() => {
            soundEngine.unlock();
            setGameState('PLAYING');
          }}
          onOpenSettings={() => setSettingsModalTab('settings')}
          onRestart={startRace}
          onBackToMenu={handleBackToMenu}
        />
      )}

      {settingsModalTab && (
        <SettingsAboutModal
          initialTab={settingsModalTab}
          muted={muted}
          highScore={highScore}
          onToggleMute={handleToggleMute}
          onResetHighScore={handleResetHighScore}
          onClose={() => setSettingsModalTab(null)}
        />
      )}

      {gameOverSummary && gameState === 'GAME_OVER' && (
        <GameOverModal
          summary={gameOverSummary}
          leaderboard={leaderboard}
          onReplay={startRace}
          onBackToMenu={handleBackToMenu}
        />
      )}
    </div>
  );
}
