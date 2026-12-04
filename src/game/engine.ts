import { soundEngine } from './audio';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  DIFFICULTIES,
  LANE_COUNT,
  LANE_WIDTH,
  MISSIONS,
  MISSION_ORDER,
  ROAD_LEFT,
  ROAD_RIGHT,
  ROUTES,
  TOTAL_LEVELS,
  VEHICLES,
  addWalletPoints,
  getHighestUnlockedLevel,
  getLaneCenter,
  getLevelConfig,
  getSavedHighScore,
  getSavedWalletPoints,
  recordLeaderboardRun,
  saveHighScore,
  saveLevelStar,
  unlockUpToLevel,
} from './constants';
import {
  CameraMode,
  DifficultyId,
  EntityKind,
  FloatingText,
  GameOverReason,
  GameOverSummary,
  HudSnapshot,
  InputState,
  LevelCompleteSummary,
  LevelConfig,
  MissionId,
  Particle,
  RoadAlert,
  RoadEntity,
  RouteId,
  SceneryProp,
  VehicleId,
  WeatherMode,
} from './types';

const AVENUE_SEGMENT_KM = 0.45;
const SPAWN_TOP_Y = -720;

export type StepOutcome =
  | { kind: 'level_complete'; summary: LevelCompleteSummary }
  | { kind: 'game_over'; summary: GameOverSummary }
  | null;

export interface GameSimulation {
  playerName: string;
  routeId: RouteId;
  vehicleId: VehicleId;
  difficultyId: DifficultyId;
  cameraMode: CameraMode;
  weather: WeatherMode;
  level: number;
  levelConfig: LevelConfig;
  isFreeRoam: boolean;
  missionId: MissionId;
  targetPrimary: number;
  targetSecondary: number;
  missionsCompleted: number;
  missionStartKm: number;
  missionCoins: number;
  missionFuelPicked: number;
  missionVendorsSafe: number;
  missionTroublemakersCleared: number;
  missionBannerTimer: number;
  missionBannerText: string | null;
  arenaHeight: number;
  playerX: number;
  playerY: number;
  playerTilt: number;
  speedKmh: number;
  speedThrottle: number;
  isAccelerating: boolean;
  isBraking: boolean;
  roadOffset: number;
  distanceKm: number;
  score: number;
  highScore: number;
  previousHighScore: number;
  walletBasePoints: number;
  fuel: number;
  health: number;
  maxHealth: number;
  timeLeftSec: number;
  coinsCollected: number;
  troublemakersCleared: number;
  checkpointsPassed: number;
  nextCheckpointKm: number;
  invulnTimer: number;
  slowTimer: number;
  shakeTimer: number;
  shakeIntensity: number;
  sirenActiveSec: number;
  sirenCooldownSec: number;
  checkpointBannerTimer: number;
  checkpointBannerLabel: string;
  currentAvenue: string;
  nextAvenue: string;
  lastAvenueKm: number;
  avenueIndex: number;
  entities: RoadEntity[];
  scenery: SceneryProp[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  activeAlert: RoadAlert | null;
  nextEntityId: number;
  trafficSpawnTimer: number;
  obstacleSpawnTimer: number;
  vendorSpawnTimer: number;
  troublemakerSpawnTimer: number;
  fuelSpawnTimer: number;
  coinSpawnTimer: number;
  scenerySpawnTimer: number;
  medianProgressPx: number;
  medianBlockStep: number;
  roundaboutCooldownKm: number;
  elapsedSec: number;
  finished: boolean;
  gameOverReason: GameOverReason | null;
}

export function createSimulation(
  playerName: string,
  routeId: RouteId,
  vehicleId: VehicleId,
  difficultyId: DifficultyId,
  level: number = 1,
  isFreeRoam: boolean = false,
  weatherOverride?: WeatherMode,
  cameraMode: CameraMode = 'chase',
  arenaHeight: number = ARENA_HEIGHT
): GameSimulation {
  const safeLevel = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(level)));
  const levelConfig = getLevelConfig(safeLevel, routeId);
  const effectiveWeather: WeatherMode = weatherOverride ?? levelConfig.weather;

  // Never keep a vendor mission at night — vendors don't sell at night!
  let activeMissionId: MissionId = isFreeRoam ? 'free_roam' : levelConfig.missionType;
  let targetPrimary = levelConfig.targetPrimary;
  let targetSecondary = levelConfig.targetSecondary;
  if (effectiveWeather === 'night' && activeMissionId === 'protect_vendors') {
    activeMissionId = 'street_patrol';
    targetPrimary = Math.max(2, Math.min(8, Math.round(levelConfig.targetPrimary)));
    targetSecondary = 0;
  }

  const route = ROUTES[routeId];
  const vehicle = VEHICLES[vehicleId];
  const diff = DIFFICULTIES[difficultyId];
  const highScore = getSavedHighScore();
  const walletBasePoints = getSavedWalletPoints();
  const initialAvenue = route.landmarks[0];
  const secondAvenue = route.landmarks[1 % route.landmarks.length];

  const baseTime = isFreeRoam ? route.initialTimeSec : levelConfig.timeLimitSec;
  const startSpeed =
    route.baseSpeedKmh * vehicle.speedBonus * (isFreeRoam ? 1 : levelConfig.speedScale);

  const weatherHint =
    effectiveWeather === 'night'
      ? ' · Nuit'
      : effectiveWeather === 'rain'
      ? ' · Pluie'
      : ' · Jour';

  const sim: GameSimulation = {
    playerName: playerName.trim(),
    routeId,
    vehicleId,
    difficultyId,
    cameraMode,
    weather: effectiveWeather,
    level: safeLevel,
    levelConfig,
    isFreeRoam,
    missionId: activeMissionId,
    targetPrimary,
    targetSecondary,
    missionsCompleted: 0,
    missionStartKm: 0,
    missionCoins: 0,
    missionFuelPicked: 0,
    missionVendorsSafe: 0,
    missionTroublemakersCleared: 0,
    missionBannerTimer: 3.0,
    missionBannerText: isFreeRoam
      ? `Mode Libre · ${route.cityLabel}${weatherHint}`
      : `Niveau ${safeLevel}/100 · ${levelConfig.title}${weatherHint}`,
    arenaHeight,
    playerX: getLaneCenter(2),
    playerY: arenaHeight - 125,
    playerTilt: 0,
    speedKmh: Math.max(36, Math.min(72, startSpeed)),
    speedThrottle: 0,
    isAccelerating: false,
    isBraking: false,
    roadOffset: 0,
    distanceKm: 0,
    score: 0,
    highScore,
    previousHighScore: highScore,
    walletBasePoints,
    fuel: 100,
    health: vehicle.maxHealth,
    maxHealth: vehicle.maxHealth,
    timeLeftSec: Math.round(baseTime * diff.timeMultiplier),
    coinsCollected: 0,
    troublemakersCleared: 0,
    checkpointsPassed: 0,
    nextCheckpointKm: route.checkpointIntervalKm,
    invulnTimer: 1.5, // Brief safe start grace period
    slowTimer: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    sirenActiveSec: 0,
    sirenCooldownSec: 0,
    checkpointBannerTimer: 2.3,
    checkpointBannerLabel: `${route.cityLabel} · ${initialAvenue}`,
    currentAvenue: initialAvenue,
    nextAvenue: secondAvenue,
    lastAvenueKm: 0,
    avenueIndex: 0,
    entities: [],
    scenery: [],
    particles: [],
    floatingTexts: [],
    activeAlert: null,
    nextEntityId: 1,
    trafficSpawnTimer: 1.4,
    obstacleSpawnTimer: 3.2,
    vendorSpawnTimer: effectiveWeather === 'night' ? 999 : 4.0,
    troublemakerSpawnTimer: activeMissionId === 'street_patrol' ? 2.4 : 5.2,
    fuelSpawnTimer: activeMissionId === 'mining_convoy' ? 4.2 : 6.2,
    coinSpawnTimer: 1.3,
    scenerySpawnTimer: 0.1,
    medianProgressPx: 0,
    medianBlockStep: 0,
    roundaboutCooldownKm: 1.5,
    elapsedSec: 0,
    finished: false,
    gameOverReason: null,
  };

  for (let y = SPAWN_TOP_Y; y < arenaHeight + 140; y += 92) {
    spawnSceneryRow(sim, y);
  }

  // Wider openings in concrete median blocks so the player can always switch sides smoothly
  for (let y = SPAWN_TOP_Y; y < arenaHeight - 40; y += 30) {
    if (sim.medianBlockStep % 12 < 4) {
      sim.entities.push({
        id: sim.nextEntityId++,
        kind: 'median_block',
        x: ARENA_WIDTH * 0.5,
        y,
        width: 12,
        height: 24,
        speedKmh: 0,
        lane: 1,
      });
    }
    sim.medianBlockStep++;
  }

  return sim;
}

export function setSimulationWeather(sim: GameSimulation, weather: WeatherMode): void {
  if (sim.weather === weather) return;
  sim.weather = weather;

  if (weather === 'night') {
    // Realistic rule: vegetable vendors do not sell at night!
    sim.entities = sim.entities.filter((e) => e.kind !== 'vendor');
    sim.scenery = sim.scenery.filter((s) => s.kind !== 'vendor_stall');
    if (sim.missionId === 'protect_vendors') {
      sim.missionId = 'street_patrol';
      sim.targetPrimary = Math.max(2, sim.targetPrimary);
      sim.targetSecondary = 0;
      sim.missionTroublemakersCleared = 0;
    }
    pushAlert(sim, 'Nuit : phares allumés · marché fermé', 'info', 2.2);
  } else if (weather === 'rain') {
    sim.vendorSpawnTimer = Math.min(sim.vendorSpawnTimer, 7.5);
    pushAlert(sim, 'Pluie : chaussée mouillée, soyez prudent !', 'info', 2.2);
  } else {
    sim.vendorSpawnTimer = Math.min(sim.vendorSpawnTimer, 4.5);
    pushAlert(sim, 'Temps clair : soleil sur le Katanga !', 'info', 2.0);
  }
}

export function adjustSimulationThrottle(sim: GameSimulation, delta: number): void {
  sim.speedThrottle = Math.max(-0.38, Math.min(0.45, sim.speedThrottle + delta));
}

export function triggerSiren(sim: GameSimulation): boolean {
  if (sim.finished || sim.sirenCooldownSec > 0) return false;
  sim.sirenActiveSec = 2.8;
  sim.sirenCooldownSec = 4.6;
  soundEngine.playSiren();
  const threat = ROUTES[sim.routeId].threatName;
  pushAlert(sim, `Sirène ! Les ${threat} prennent la fuite !`, 'info', 1.8);
  disperseNearbyTroublemakers(sim);
  return true;
}

function disperseNearbyTroublemakers(sim: GameSimulation): void {
  const threat = ROUTES[sim.routeId].threatName;
  const diff = DIFFICULTIES[sim.difficultyId];

  for (const e of sim.entities) {
    if (e.kind !== 'troublemaker' || e.scattered || e.hit) continue;
    const dy = sim.playerY - e.y;
    const dx = Math.abs(e.x - sim.playerX);
    // Generous siren radius so dispersing Kuluna/Biongozis feels punchy & rewarding
    if (dy > -120 && dy < 420 && dx < 310) {
      e.scattered = true;
      e.vx = e.x < ARENA_WIDTH * 0.5 ? -185 : 185;
      sim.troublemakersCleared += 1;
      sim.missionTroublemakersCleared += 1;
      const pts = Math.round(250 * diff.scoreMultiplier);
      sim.score += pts;
      addFloatingText(sim, e.x, e.y - 20, `+${pts} ${threat} dispersé !`, '#38BDF8');
      spawnParticles(sim, e.x, e.y, '#38BDF8', 12);
    }
  }
}

function pushAlert(
  sim: GameSimulation,
  text: string,
  tone: RoadAlert['tone'],
  duration = 2.0
): void {
  if (sim.activeAlert && sim.activeAlert.text === text && sim.activeAlert.remainingSec > 0.6) {
    return;
  }
  sim.activeAlert = {
    id: sim.nextEntityId++,
    text,
    tone,
    remainingSec: duration,
  };
}

function addFloatingText(
  sim: GameSimulation,
  x: number,
  y: number,
  text: string,
  color: string
): void {
  sim.floatingTexts.push({
    id: sim.nextEntityId++,
    x,
    y,
    text,
    color,
    life: 1.0,
    maxLife: 1.0,
  });
}

function spawnParticles(
  sim: GameSimulation,
  x: number,
  y: number,
  color: string,
  count: number,
  spread = 130
): void {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * spread;
    sim.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2.5 + Math.random() * 4,
      color,
      life: 0.45 + Math.random() * 0.25,
      maxLife: 0.7,
    });
  }
}

let customLandmarkRowCounter = 0;

function spawnSceneryRow(sim: GameSimulation, yPos = SPAWN_TOP_Y - 60): void {
  const isUrban = sim.routeId === 'lubumbashi';
  const isKolwezi = sim.routeId === 'kolwezi';
  const isNight = sim.weather === 'night';
  const avenues = ROUTES[sim.routeId].landmarks;
  const sides: Array<'left' | 'right'> = ['left', 'right'];

  customLandmarkRowCounter += 1;
  // Every 4th scenery row, place one of the personalized Katanga landmarks clearly on one side
  let forcedLandmarkSide: 'left' | 'right' | null = null;
  let forcedLandmarkKind:
    | 'residence_kalend'
    | 'pharmacy_joel'
    | 'boutique_fabrice'
    | 'atelier_mujing'
    | null = null;

  if (customLandmarkRowCounter % 4 === 2) {
    const slot = Math.floor(customLandmarkRowCounter / 4);
    forcedLandmarkSide = slot % 2 === 0 ? 'right' : 'left';
    const kolweziPool: Array<
      'residence_kalend' | 'pharmacy_joel' | 'boutique_fabrice' | 'atelier_mujing'
    > = [
      'residence_kalend',
      'pharmacy_joel',
      'boutique_fabrice',
      'atelier_mujing',
      'residence_kalend',
    ];
    const lubumbashiPool: Array<'pharmacy_joel' | 'boutique_fabrice' | 'atelier_mujing'> = [
      'pharmacy_joel',
      'boutique_fabrice',
      'atelier_mujing',
    ];
    forcedLandmarkKind = isKolwezi
      ? kolweziPool[slot % kolweziPool.length]
      : lubumbashiPool[slot % lubumbashiPool.length];
  }

  for (const side of sides) {
    if (forcedLandmarkSide === side && forcedLandmarkKind) {
      sim.scenery.push({
        id: sim.nextEntityId++,
        side,
        kind: forcedLandmarkKind,
        x: side === 'left' ? 32 : ARENA_WIDTH - 32,
        y: yPos,
        color: '#FACC15',
        scale: 1,
        variant: 0,
      });
      continue;
    }

    const baseX = side === 'left' ? 42 : ARENA_WIDTH - 42;
    const jitter = (Math.random() - 0.5) * 16;
    const roll = Math.random();
    const variant = Math.floor(Math.random() * 6);
    const umbrellaColors = ['#DC2626', '#16A34A', '#EA580C', '#2563EB', '#EAB308', '#0891B2'];
    const shopColors = ['#D97706', '#2563EB', '#DC2626', '#059669', '#EAB308', '#475569'];

    // Extra streetlights at night so avenues glow warmly
    if (isNight && Math.random() < 0.24) {
      sim.scenery.push({
        id: sim.nextEntityId++,
        side,
        kind: 'lamp',
        x: side === 'left' ? ROAD_LEFT - 10 : ROAD_RIGHT + 10,
        y: yPos,
        color: '#FBBF24',
        scale: 1,
        variant,
      });
      continue;
    }

    if (isUrban) {
      if (roll < 0.24) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'building',
          x: side === 'left' ? 34 : ARENA_WIDTH - 34,
          y: yPos,
          color: '#475569',
          scale: 0.92 + Math.random() * 0.28,
          variant,
        });
      } else if (roll < 0.42) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'house',
          x: side === 'left' ? 32 : ARENA_WIDTH - 32,
          y: yPos,
          color: '#D4A373',
          scale: 0.92 + Math.random() * 0.18,
          variant,
        });
      } else if (roll < 0.56 && !isNight) {
        // Vegetable stalls are ONLY open during daytime / rain, never at night
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'vendor_stall',
          x: side === 'left' ? ROAD_LEFT - 26 : ROAD_RIGHT + 26,
          y: yPos,
          color: umbrellaColors[variant % umbrellaColors.length],
          scale: 1,
          variant,
        });
      } else if (roll < 0.7) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'shop',
          x: side === 'left' ? 36 : ARENA_WIDTH - 36,
          y: yPos,
          color: shopColors[variant % shopColors.length],
          scale: 0.95 + Math.random() * 0.15,
          variant,
        });
      } else if (roll < 0.78) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'kiosk',
          x: side === 'left' ? ROAD_LEFT - 24 : ROAD_RIGHT + 24,
          y: yPos,
          color: '#FACC15',
          scale: 1,
          variant,
        });
      } else if (roll < 0.85) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'billboard',
          x: side === 'left' ? ROAD_LEFT - 42 : ROAD_RIGHT + 42,
          y: yPos,
          color: '#1D4ED8',
          scale: 1,
          variant,
        });
      } else if (roll < 0.91) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'palm',
          x: baseX + jitter * 0.4,
          y: yPos,
          color: '#16A34A',
          scale: 0.9 + Math.random() * 0.28,
          variant,
        });
      } else if (roll < 0.96) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'lamp',
          x: side === 'left' ? ROAD_LEFT - 10 : ROAD_RIGHT + 10,
          y: yPos,
          color: '#FBBF24',
          scale: 1,
          variant,
        });
      } else {
        const avName = sim.currentAvenue || avenues[0];
        const shortSign = avName.split('·')[0].trim();
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'sign',
          x: side === 'left' ? ROAD_LEFT - 28 : ROAD_RIGHT + 28,
          y: yPos,
          color: '#065F46',
          text: shortSign,
          scale: 1,
          variant,
        });
      }
    } else {
      if (roll < 0.16) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'building',
          x: side === 'left' ? 34 : ARENA_WIDTH - 34,
          y: yPos,
          color: '#7C2D12',
          scale: 0.85 + Math.random() * 0.22,
          variant,
        });
      } else if (roll < 0.36) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'house',
          x: side === 'left' ? 32 : ARENA_WIDTH - 32,
          y: yPos,
          color: '#D4A373',
          scale: 0.9 + Math.random() * 0.18,
          variant,
        });
      } else if (roll < 0.51 && !isNight) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'vendor_stall',
          x: side === 'left' ? ROAD_LEFT - 26 : ROAD_RIGHT + 26,
          y: yPos,
          color: umbrellaColors[variant % umbrellaColors.length],
          scale: 1,
          variant,
        });
      } else if (roll < 0.62) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'shop',
          x: side === 'left' ? 36 : ARENA_WIDTH - 36,
          y: yPos,
          color: shopColors[variant % shopColors.length],
          scale: 0.95 + Math.random() * 0.15,
          variant,
        });
      } else if (roll < 0.7) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'kiosk',
          x: side === 'left' ? ROAD_LEFT - 24 : ROAD_RIGHT + 24,
          y: yPos,
          color: '#FACC15',
          scale: 1,
          variant,
        });
      } else if (roll < 0.78) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'billboard',
          x: side === 'left' ? ROAD_LEFT - 42 : ROAD_RIGHT + 42,
          y: yPos,
          color: '#1D4ED8',
          scale: 1,
          variant,
        });
      } else if (roll < 0.87) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'mine_hill',
          x: side === 'left' ? 28 : ARENA_WIDTH - 28,
          y: yPos,
          color: '#9A3412',
          scale: 0.95 + Math.random() * 0.35,
          variant,
        });
      } else if (roll < 0.93) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'tree',
          x: baseX + jitter,
          y: yPos,
          color: variant % 2 === 0 ? '#15803D' : '#65A30D',
          scale: 0.9 + Math.random() * 0.35,
          variant,
        });
      } else if (roll < 0.97) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'lamp',
          x: side === 'left' ? ROAD_LEFT - 10 : ROAD_RIGHT + 10,
          y: yPos,
          color: '#FBBF24',
          scale: 1,
          variant,
        });
      } else {
        const avName = sim.currentAvenue || avenues[0];
        const shortSign = avName.split('·')[0].trim();
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'sign',
          x: side === 'left' ? ROAD_LEFT - 28 : ROAD_RIGHT + 28,
          y: yPos,
          color: '#047857',
          text: shortSign,
          scale: 1,
          variant,
        });
      }
    }
  }
}

function isHazardEntity(e: RoadEntity): boolean {
  return (
    e.kind.startsWith('traffic_') ||
    e.kind === 'roadwork' ||
    e.kind === 'roundabout' ||
    e.kind === 'troublemaker' ||
    e.kind === 'vendor'
  );
}

function isLaneClearAtTop(sim: GameSimulation, lane: number, minY = SPAWN_TOP_Y + 390): boolean {
  const cx = getLaneCenter(lane);
  for (const e of sim.entities) {
    if (e.kind === 'median_block' || e.kind === 'coin' || e.kind === 'fuel') continue;
    if (e.y < minY && Math.abs(e.x - cx) < LANE_WIDTH * 0.9) {
      return false;
    }
  }
  return true;
}

function countBlockedLanesNearTop(sim: GameSimulation, maxY = SPAWN_TOP_Y + 410): number {
  let blocked = 0;
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    if (!isLaneClearAtTop(sim, lane, maxY)) blocked++;
  }
  return blocked;
}

/** Ensures at least one lane stays open on BOTH the left half (0,1) and right half (2,3) when median blocks are present! */
function isSideSafeForSpawn(sim: GameSimulation, lane: number, maxY = SPAWN_TOP_Y + 400): boolean {
  const siblingLane = lane === 0 ? 1 : lane === 1 ? 0 : lane === 2 ? 3 : 2;
  const siblingClear = isLaneClearAtTop(sim, siblingLane, maxY);
  if (siblingClear) return true;
  // Never block both lanes of the same side of the concrete divider simultaneously!
  return false;
}

function maxAllowedBlockedLanes(sim: GameSimulation): number {
  if (sim.difficultyId === 'facile') return 1; // Always 3 clear lanes in Easy mode!
  if (sim.difficultyId === 'normal' || sim.level < 35) return 2; // Always at least 2 clear lanes!
  return 2; // Even in Hard mode, never build an impassable 3-4 lane wall
}

function spawnTraffic(sim: GameSimulation): void {
  if (countBlockedLanesNearTop(sim, SPAWN_TOP_Y + 420) >= maxAllowedBlockedLanes(sim)) return;

  const availableLanes: number[] = [];
  for (let i = 0; i < LANE_COUNT; i++) {
    if (isLaneClearAtTop(sim, i, SPAWN_TOP_Y + 410) && isSideSafeForSpawn(sim, i)) {
      availableLanes.push(i);
    }
  }
  if (availableLanes.length === 0) return;

  const lane = availableLanes[Math.floor(Math.random() * availableLanes.length)];
  const x = getLaneCenter(lane);
  const roll = Math.random();

  let kind: EntityKind = 'traffic_sedan';
  let width = 38;
  let height = 74;
  let speedKmh = 25 + Math.random() * 10;
  let color = '#F8FAFC';

  if (sim.routeId === 'kolwezi' && roll < 0.28) {
    kind = 'traffic_truck';
    width = 48;
    height = 114;
    speedKmh = 18 + Math.random() * 7;
    color = '#C2410C';
    pushAlert(sim, 'Camion minier devant !', 'info', 1.5);
  } else if (roll < 0.52) {
    kind = 'traffic_hiace';
    width = 42;
    height = 82;
    speedKmh = 24 + Math.random() * 9;
    color = '#FACC15';
  } else if (roll < 0.75) {
    kind = 'traffic_moto';
    width = 26;
    height = 56;
    speedKmh = 29 + Math.random() * 10;
    color = '#2563EB';
  } else {
    const realColors = ['#FACC15', '#1D4ED8', '#FACC15', '#1E3A8A', '#F8FAFC', '#CBD5E1'];
    color = realColors[Math.floor(Math.random() * realColors.length)];
  }

  sim.entities.push({
    id: sim.nextEntityId++,
    kind,
    x,
    y: SPAWN_TOP_Y - height,
    width,
    height,
    speedKmh,
    lane,
    color,
    variant: Math.floor(Math.random() * 4),
  });
}

function spawnCrossingVendor(sim: GameSimulation): void {
  // Vendors NEVER sell or cross at night!
  if (sim.weather === 'night') return;
  if (countBlockedLanesNearTop(sim, SPAWN_TOP_Y + 380) >= 2) return;

  const fromLeft = Math.random() > 0.5;
  const startX = fromLeft ? ROAD_LEFT + 18 : ROAD_RIGHT - 18;
  // Gentle crossing speed so the player can clearly read & steer around her
  const vx = fromLeft ? 28 : -28;

  sim.entities.push({
    id: sim.nextEntityId++,
    kind: 'vendor',
    x: startX,
    y: SPAWN_TOP_Y - 40,
    vx,
    width: 28,
    height: 32,
    speedKmh: 0,
    lane: fromLeft ? 0 : 3,
    variant: Math.floor(Math.random() * 3),
  });

  pushAlert(sim, 'Vendeuse de légumes qui traverse !', 'warning', 1.8);
}

function spawnTroublemaker(sim: GameSimulation): void {
  if (countBlockedLanesNearTop(sim, SPAWN_TOP_Y + 380) >= maxAllowedBlockedLanes(sim)) return;

  const availableLanes: number[] = [];
  for (let i = 0; i < LANE_COUNT; i++) {
    if (isLaneClearAtTop(sim, i, SPAWN_TOP_Y + 370) && isSideSafeForSpawn(sim, i)) {
      availableLanes.push(i);
    }
  }
  if (availableLanes.length === 0) return;

  const lane = availableLanes[Math.floor(Math.random() * availableLanes.length)];
  const x = getLaneCenter(lane);
  const isKolwezi = sim.routeId === 'kolwezi';
  const threatLabel = isKolwezi ? 'BIONGOZIS' : 'KULUNA';
  const vx = (Math.random() > 0.5 ? 1 : -1) * (16 + Math.random() * 14);

  sim.entities.push({
    id: sim.nextEntityId++,
    kind: 'troublemaker',
    x,
    y: SPAWN_TOP_Y - 45,
    vx,
    width: 34,
    height: 34,
    speedKmh: 0,
    lane,
    label: threatLabel,
    color: isKolwezi ? '#EA580C' : '#DC2626',
    variant: isKolwezi ? 1 : 0,
  });

  pushAlert(
    sim,
    isKolwezi
      ? 'Biongozis devant ! Activez la Sirène'
      : 'Kuluna devant ! Activez la Sirène',
    'danger',
    2.1
  );
}

function spawnObstacle(sim: GameSimulation): void {
  const route = ROUTES[sim.routeId];

  // Roundabouts only spawn when the road ahead is wide open
  if (
    route.hasRoundabouts &&
    sim.distanceKm >= sim.roundaboutCooldownKm &&
    countBlockedLanesNearTop(sim, SPAWN_TOP_Y + 480) === 0
  ) {
    sim.roundaboutCooldownKm = sim.distanceKm + 1.8 + Math.random() * 0.6;
    sim.entities.push({
      id: sim.nextEntityId++,
      kind: 'roundabout',
      x: ROAD_LEFT + LANE_WIDTH * 2,
      y: SPAWN_TOP_Y - 120,
      width: 58,
      height: 148,
      speedKmh: 0,
      lane: 1,
      label: 'ROND-POINT',
    });
    pushAlert(sim, 'Rond-point devant ! Restez à gauche ou à droite', 'warning', 2.2);
    return;
  }

  if (countBlockedLanesNearTop(sim, SPAWN_TOP_Y + 400) >= Math.max(1, maxAllowedBlockedLanes(sim))) {
    return;
  }

  const availableLanes: number[] = [];
  for (let i = 0; i < LANE_COUNT; i++) {
    if (isLaneClearAtTop(sim, i, SPAWN_TOP_Y + 380) && isSideSafeForSpawn(sim, i)) {
      availableLanes.push(i);
    }
  }
  if (availableLanes.length === 0) return;

  const lane = availableLanes[Math.floor(Math.random() * availableLanes.length)];
  const x = getLaneCenter(lane);
  const isRoadwork = Math.random() < 0.32;

  if (isRoadwork) {
    sim.entities.push({
      id: sim.nextEntityId++,
      kind: 'roadwork',
      x,
      y: SPAWN_TOP_Y - 45,
      width: 48,
      height: 28,
      speedKmh: 0,
      lane,
    });
    pushAlert(sim, 'Zone de chantier !', 'warning', 1.5);
  } else {
    sim.entities.push({
      id: sim.nextEntityId++,
      kind: 'pothole',
      x,
      y: SPAWN_TOP_Y - 36,
      width: 40,
      height: 26,
      speedKmh: 0,
      lane,
    });
  }
}

function spawnFuel(sim: GameSimulation): void {
  const lanes = [0, 1, 2, 3].filter((l) => isLaneClearAtTop(sim, l, SPAWN_TOP_Y + 210));
  if (lanes.length === 0) return;
  const lane = lanes[Math.floor(Math.random() * lanes.length)];
  sim.entities.push({
    id: sim.nextEntityId++,
    kind: 'fuel',
    x: getLaneCenter(lane),
    y: SPAWN_TOP_Y - 30,
    width: 34,
    height: 36,
    speedKmh: 0,
    lane,
  });
}

function spawnCoins(sim: GameSimulation): void {
  const lanes = [0, 1, 2, 3].filter((l) => isLaneClearAtTop(sim, l, SPAWN_TOP_Y + 210));
  if (lanes.length === 0) return;
  const lane = lanes[Math.floor(Math.random() * lanes.length)];
  const count = Math.random() > 0.35 ? 3 : 2;
  const x = getLaneCenter(lane);

  for (let i = 0; i < count; i++) {
    sim.entities.push({
      id: sim.nextEntityId++,
      kind: 'coin',
      x,
      y: SPAWN_TOP_Y - 30 - i * 48,
      width: 28,
      height: 28,
      speedKmh: 0,
      lane,
    });
  }
}

function checkMissionComplete(sim: GameSimulation): boolean {
  if (sim.isFreeRoam || sim.missionId === 'free_roam') return false;
  const distInMission = sim.distanceKm - sim.missionStartKm;

  if (sim.missionId === 'express_delivery') {
    return distInMission >= sim.targetPrimary && sim.missionCoins >= sim.targetSecondary;
  }
  if (sim.missionId === 'street_patrol') {
    return sim.missionTroublemakersCleared >= sim.targetPrimary;
  }
  if (sim.missionId === 'protect_vendors') {
    return (
      sim.missionVendorsSafe >= sim.targetPrimary &&
      sim.missionTroublemakersCleared >= sim.targetSecondary
    );
  }
  // mining_convoy
  return distInMission >= sim.targetPrimary && sim.missionFuelPicked >= sim.targetSecondary;
}

function getMissionHudInfo(sim: GameSimulation): {
  missionTitle: string;
  missionProgressLabel: string;
  missionProgressPct: number;
} {
  if (sim.isFreeRoam || sim.missionId === 'free_roam') {
    return {
      missionTitle: 'Mode Libre',
      missionProgressLabel: `${sim.distanceKm.toFixed(1)} km · +${Math.floor(sim.score)} pts`,
      missionProgressPct: 100,
    };
  }

  const prefix = `Niv. ${sim.level} · `;
  if (sim.missionId === 'express_delivery') {
    const dist = Math.min(sim.targetPrimary, sim.distanceKm - sim.missionStartKm);
    const coins = Math.min(sim.targetSecondary, sim.missionCoins);
    const pct =
      ((dist / Math.max(0.1, sim.targetPrimary)) * 0.5 +
        (coins / Math.max(1, sim.targetSecondary)) * 0.5) *
      100;
    return {
      missionTitle: `${prefix}${sim.levelConfig.title}`,
      missionProgressLabel: `${dist.toFixed(1)}/${sim.targetPrimary.toFixed(1)} km · ${coins}/${sim.targetSecondary} pièces`,
      missionProgressPct: Math.min(100, Math.round(pct)),
    };
  }

  if (sim.missionId === 'street_patrol') {
    const threat = ROUTES[sim.routeId].threatName;
    const count = Math.min(sim.targetPrimary, sim.missionTroublemakersCleared);
    return {
      missionTitle: `${prefix}Stop ${threat}`,
      missionProgressLabel: `${count}/${sim.targetPrimary} ${threat} dispersés`,
      missionProgressPct: Math.min(100, Math.round((count / Math.max(1, sim.targetPrimary)) * 100)),
    };
  }

  if (sim.missionId === 'protect_vendors') {
    const threat = ROUTES[sim.routeId].threatName;
    const vendors = Math.min(sim.targetPrimary, sim.missionVendorsSafe);
    const gangs = Math.min(sim.targetSecondary, sim.missionTroublemakersCleared);
    const pct =
      ((vendors / Math.max(1, sim.targetPrimary)) * 0.6 +
        (gangs / Math.max(1, sim.targetSecondary)) * 0.4) *
      100;
    return {
      missionTitle: `${prefix}Escorte Marché`,
      missionProgressLabel: `${vendors}/${sim.targetPrimary} vend. · ${gangs}/${sim.targetSecondary} ${threat}`,
      missionProgressPct: Math.min(100, Math.round(pct)),
    };
  }

  const dist = Math.min(sim.targetPrimary, sim.distanceKm - sim.missionStartKm);
  const fuelCount = Math.min(sim.targetSecondary, sim.missionFuelPicked);
  const pct =
    ((dist / Math.max(0.1, sim.targetPrimary)) * 0.6 +
      (fuelCount / Math.max(1, sim.targetSecondary)) * 0.4) *
    100;
  return {
    missionTitle: `${prefix}${sim.levelConfig.title}`,
    missionProgressLabel: `${dist.toFixed(1)}/${sim.targetPrimary.toFixed(1)} km · ${fuelCount}/${sim.targetSecondary} bidons`,
    missionProgressPct: Math.min(100, Math.round(pct)),
  };
}

export function stepSimulation(
  sim: GameSimulation,
  dtRaw: number,
  input: InputState
): StepOutcome {
  if (sim.finished) return null;

  const dt = Math.min(dtRaw, 0.05);
  sim.elapsedSec += dt;

  const route = ROUTES[sim.routeId];
  const vehicle = VEHICLES[sim.vehicleId];
  const diff = DIFFICULTIES[sim.difficultyId];
  const levelSpeedScale = sim.isFreeRoam ? 1.0 : sim.levelConfig.speedScale;
  const levelTrafficScale = sim.isFreeRoam ? 1.0 : sim.levelConfig.trafficScale;
  const levelObstacleScale = sim.isFreeRoam ? 1.0 : sim.levelConfig.obstacleScale;

  if (sim.invulnTimer > 0) sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
  if (sim.slowTimer > 0) sim.slowTimer = Math.max(0, sim.slowTimer - dt);
  if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
  if (sim.sirenCooldownSec > 0) sim.sirenCooldownSec = Math.max(0, sim.sirenCooldownSec - dt);
  if (sim.sirenActiveSec > 0) {
    sim.sirenActiveSec = Math.max(0, sim.sirenActiveSec - dt);
    disperseNearbyTroublemakers(sim);
  }
  if (sim.checkpointBannerTimer > 0) {
    sim.checkpointBannerTimer = Math.max(0, sim.checkpointBannerTimer - dt);
  }
  if (sim.missionBannerTimer > 0) {
    sim.missionBannerTimer = Math.max(0, sim.missionBannerTimer - dt);
    if (sim.missionBannerTimer <= 0) {
      sim.missionBannerText = null;
    }
  }
  if (sim.activeAlert) {
    sim.activeAlert.remainingSec -= dt;
    if (sim.activeAlert.remainingSec <= 0) {
      sim.activeAlert = null;
    }
  }

  sim.isAccelerating = input.accelerate;
  sim.isBraking = input.brake;

  // Smooth auto-cruise throttle: returns gently toward 0 when neither boost nor brake is held
  if (input.accelerate) {
    sim.speedThrottle = Math.min(0.42, sim.speedThrottle + dt * 0.9);
  } else if (input.brake) {
    sim.speedThrottle = Math.max(-0.38, sim.speedThrottle - dt * 1.1);
  } else {
    sim.speedThrottle += (0 - sim.speedThrottle) * Math.min(1, dt * 1.6);
  }

  const baseRamp = Math.min(
    route.maxSpeedKmh,
    route.baseSpeedKmh + sim.distanceKm * route.speedRampPerKm
  );
  const rainFactor = sim.weather === 'rain' ? 0.94 : 1.0;
  const sirenBoost = sim.sirenActiveSec > 0 ? 1.08 : 1.0;
  let targetSpeed =
    baseRamp * levelSpeedScale * vehicle.speedBonus * sirenBoost * rainFactor * (1 + sim.speedThrottle);
  targetSpeed = Math.max(30, Math.min(118, targetSpeed));
  if (sim.slowTimer > 0) targetSpeed *= 0.68;

  sim.speedKmh += (targetSpeed - sim.speedKmh) * Math.min(1, dt * 4.2);

  let moveDir = 0;
  if (input.left) moveDir -= 1;
  if (input.right) moveDir += 1;

  if (moveDir !== 0) {
    sim.playerX += moveDir * vehicle.steerSpeed * dt;
    sim.playerTilt += (moveDir * 0.14 - sim.playerTilt) * Math.min(1, dt * 10);
  } else if (input.pointerSteerX !== null) {
    const dx = input.pointerSteerX - sim.playerX;
    if (Math.abs(dx) > 3) {
      const step = Math.sign(dx) * Math.min(Math.abs(dx), vehicle.steerSpeed * 1.25 * dt);
      sim.playerX += step;
      sim.playerTilt += (Math.sign(dx) * 0.12 - sim.playerTilt) * Math.min(1, dt * 10);
    } else {
      sim.playerTilt *= 0.85;
    }
  } else if (input.tiltSteer !== null && Math.abs(input.tiltSteer) > 0.02) {
    const steerFactor = Math.max(-1, Math.min(1, input.tiltSteer));
    sim.playerX += steerFactor * vehicle.steerSpeed * 0.62 * dt;
    sim.playerTilt += (steerFactor * 0.14 - sim.playerTilt) * Math.min(1, dt * 7);
  } else {
    sim.playerTilt += (0 - sim.playerTilt) * Math.min(1, dt * 8);
  }

  const minX = ROAD_LEFT + vehicle.width / 2 + 8;
  const maxX = ROAD_RIGHT - vehicle.width / 2 - 8;
  sim.playerX = Math.max(minX, Math.min(maxX, sim.playerX));
  sim.playerY = sim.arenaHeight - 125;

  const roadPxPerSec = sim.speedKmh * 3.0;
  sim.roadOffset = (sim.roadOffset + roadPxPerSec * dt) % 120;

  const kmDelta = (sim.speedKmh / 3600) * 2.35 * dt;
  sim.distanceKm += kmDelta;
  sim.score += kmDelta * 460 * diff.scoreMultiplier;

  const avenues = route.landmarks;
  if (sim.distanceKm - sim.lastAvenueKm >= AVENUE_SEGMENT_KM) {
    sim.lastAvenueKm += AVENUE_SEGMENT_KM;
    sim.avenueIndex = (sim.avenueIndex + 1) % avenues.length;
    sim.currentAvenue = avenues[sim.avenueIndex];
    sim.nextAvenue = avenues[(sim.avenueIndex + 1) % avenues.length];
    sim.checkpointBannerLabel = `${route.cityLabel} · ${sim.currentAvenue}`;
    sim.checkpointBannerTimer = 1.8;
  }

  // Very fair fuel economy
  const fuelDrain =
    (0.36 + (sim.speedKmh / 100) * 0.25) * vehicle.fuelEfficiency * diff.fuelDrainMultiplier;
  sim.fuel = Math.max(0, sim.fuel - fuelDrain * dt);

  if (sim.fuel > 0 && sim.fuel <= 25) {
    pushAlert(sim, 'Carburant bas ! Attrapez un bidon vert', 'danger', 1.4);
    soundEngine.playLowFuelTick(dt);
  }

  sim.timeLeftSec = Math.max(0, sim.timeLeftSec - dt);

  if (sim.distanceKm >= sim.nextCheckpointKm) {
    sim.checkpointsPassed += 1;
    const landmarkIdx = sim.checkpointsPassed % avenues.length;
    const landmark = avenues[landmarkIdx];
    const bonusSec = Math.round(route.checkpointBonusSec * diff.timeMultiplier);
    sim.timeLeftSec += bonusSec;
    const bonusPts = Math.round(220 * diff.scoreMultiplier);
    sim.score += bonusPts;
    sim.nextCheckpointKm += route.checkpointIntervalKm;
    sim.checkpointBannerLabel = `${landmark} · +${bonusSec}s`;
    sim.checkpointBannerTimer = 2.4;
    pushAlert(sim, `${landmark} · +${bonusSec}s !`, 'success', 2.0);
    addFloatingText(sim, sim.playerX, sim.playerY - 48, `+${bonusPts} pts`, '#34D399');
    soundEngine.playCheckpoint();
  }

  // Fair, well-spaced spawn timers
  const paceFactor = Math.max(0.68, 1 - sim.distanceKm * 0.015);
  sim.trafficSpawnTimer -= dt;
  if (sim.trafficSpawnTimer <= 0) {
    spawnTraffic(sim);
    sim.trafficSpawnTimer =
      ((1.45 + Math.random() * 0.95) * paceFactor) /
      Math.max(0.4, route.trafficDensity * diff.trafficMultiplier * levelTrafficScale);
  }

  sim.obstacleSpawnTimer -= dt;
  if (sim.obstacleSpawnTimer <= 0) {
    spawnObstacle(sim);
    sim.obstacleSpawnTimer =
      ((2.8 + Math.random() * 1.6) * paceFactor) /
      Math.max(0.35, route.obstacleFrequency * diff.obstacleMultiplier * levelObstacleScale);
  }

  // Vegetable vendors ONLY spawn during Day or Rain — NEVER at night!
  if (sim.weather !== 'night') {
    sim.vendorSpawnTimer -= dt;
    if (sim.vendorSpawnTimer <= 0) {
      spawnCrossingVendor(sim);
      const rainDelay = sim.weather === 'rain' ? 1.5 : 1.0;
      sim.vendorSpawnTimer =
        (sim.missionId === 'protect_vendors'
          ? 3.8 + Math.random() * 2.0
          : 7.2 + Math.random() * 3.8) * rainDelay;
    }
  }

  sim.troublemakerSpawnTimer -= dt;
  if (sim.troublemakerSpawnTimer <= 0) {
    spawnTroublemaker(sim);
    const nightBoost = sim.weather === 'night' ? 0.86 : 1.0;
    sim.troublemakerSpawnTimer =
      (sim.missionId === 'street_patrol'
        ? 3.0 + Math.random() * 1.6
        : 6.2 + Math.random() * 3.2) * nightBoost;
  }

  sim.fuelSpawnTimer -= dt;
  if (sim.fuelSpawnTimer <= 0) {
    spawnFuel(sim);
    sim.fuelSpawnTimer =
      sim.missionId === 'mining_convoy'
        ? 5.0 + Math.random() * 1.8
        : sim.fuel < 40
        ? 4.6 + Math.random() * 1.6
        : 7.6 + Math.random() * 2.6;
  }

  sim.coinSpawnTimer -= dt;
  if (sim.coinSpawnTimer <= 0) {
    spawnCoins(sim);
    sim.coinSpawnTimer =
      sim.missionId === 'express_delivery'
        ? 1.7 + Math.random() * 1.1
        : 2.2 + Math.random() * 1.5;
  }

  sim.scenerySpawnTimer -= dt;
  if (sim.scenerySpawnTimer <= 0) {
    spawnSceneryRow(sim, SPAWN_TOP_Y - 50);
    sim.scenerySpawnTimer = 0.24 + Math.random() * 0.12;
  }

  // Segmented concrete median blocks with wide pass-through gaps
  sim.medianProgressPx += roadPxPerSec * dt;
  while (sim.medianProgressPx >= 30) {
    sim.medianProgressPx -= 30;
    const spawnY = SPAWN_TOP_Y - 12;
    const nearRoundabout = sim.entities.some(
      (ent) => ent.kind === 'roundabout' && Math.abs(ent.y - spawnY) < 190
    );
    if (!nearRoundabout && sim.medianBlockStep % 12 < 4) {
      sim.entities.push({
        id: sim.nextEntityId++,
        kind: 'median_block',
        x: ARENA_WIDTH * 0.5,
        y: spawnY,
        width: 12,
        height: 24,
        speedKmh: 0,
        lane: 1,
      });
    }
    sim.medianBlockStep++;
  }

  for (let i = sim.scenery.length - 1; i >= 0; i--) {
    const prop = sim.scenery[i];
    prop.y += roadPxPerSec * dt;
    if (prop.y > sim.arenaHeight + 170) {
      sim.scenery.splice(i, 1);
    }
  }

  // Accurate, tight visual-matched hitboxes (no phantom hits before visual contact!)
  const isBike = vehicle.category === 'moto';
  const playerHalfW = vehicle.width * (isBike ? 0.24 : 0.28);
  const playerHalfH = vehicle.height * (isBike ? 0.24 : 0.27);

  for (let i = sim.entities.length - 1; i >= 0; i--) {
    const e = sim.entities[i];
    const relSpeedKmh = sim.speedKmh - e.speedKmh;
    const relPxPerSec = relSpeedKmh * 3.0;
    e.y += relPxPerSec * dt;

    if (e.vx) {
      e.x += e.vx * dt;
      if (!e.scattered) {
        if (e.x < ROAD_LEFT + 18) {
          e.x = ROAD_LEFT + 18;
          e.vx = Math.abs(e.vx);
        } else if (e.x > ROAD_RIGHT - 18) {
          e.x = ROAD_RIGHT - 18;
          e.vx = -Math.abs(e.vx);
        }
      }
    }

    if (e.y > sim.arenaHeight + 200 || e.y < SPAWN_TOP_Y - 350) {
      if (e.kind === 'vendor' && !e.hit && e.y > sim.arenaHeight) {
        sim.missionVendorsSafe += 1;
      }
      sim.entities.splice(i, 1);
      continue;
    }

    const dx = Math.abs(e.x - sim.playerX);
    const dy = Math.abs(e.y - sim.playerY);
    const entityHalfW =
      e.kind === 'vendor' || e.kind === 'troublemaker'
        ? e.width * 0.24
        : e.kind === 'pothole' || e.kind === 'roadwork'
        ? e.width * 0.26
        : e.width * 0.27;
    const entityHalfH =
      e.kind === 'vendor' || e.kind === 'troublemaker'
        ? e.height * 0.24
        : e.kind === 'pothole' || e.kind === 'roadwork'
        ? e.height * 0.25
        : e.height * 0.26;
    const hitW = entityHalfW + playerHalfW;
    const hitH = entityHalfH + playerHalfH;

    if (e.kind === 'fuel' && !e.collected) {
      // Generous magnet pickup radius for fuel
      if (dx < hitW + 22 && dy < hitH + 22) {
        e.collected = true;
        sim.fuel = Math.min(100, sim.fuel + 45);
        const healed = sim.health < sim.maxHealth;
        if (healed) {
          sim.health = Math.min(sim.maxHealth, sim.health + 1);
        }
        sim.missionFuelPicked += 1;
        const pts = Math.round(120 * diff.scoreMultiplier);
        sim.score += pts;
        addFloatingText(
          sim,
          e.x,
          e.y,
          healed ? '+45% Carb. · +1 Vie' : '+45% Carburant',
          '#10B981'
        );
        spawnParticles(sim, e.x, e.y, '#10B981', 12);
        soundEngine.playFuel();
        sim.entities.splice(i, 1);
        continue;
      }
    } else if (e.kind === 'coin' && !e.collected) {
      // Generous magnet pickup radius for coins
      if (dx < hitW + 24 && dy < hitH + 24) {
        e.collected = true;
        sim.coinsCollected += 1;
        sim.missionCoins += 1;
        const pts = Math.round(150 * diff.scoreMultiplier);
        sim.score += pts;
        addFloatingText(sim, e.x, e.y, `+${pts}`, '#FBBF24');
        spawnParticles(sim, e.x, e.y, '#FBBF24', 9);
        soundEngine.playCoin();
        sim.entities.splice(i, 1);
        continue;
      }
    } else if (e.kind === 'median_block') {
      if (dx < hitW && dy < hitH) {
        // Gentle slide deflection off concrete median blocks — zero health lost
        const midX = ARENA_WIDTH * 0.5;
        sim.playerX = sim.playerX < midX ? midX - hitW - 2 : midX + hitW + 2;
        if (!e.hit) {
          e.hit = true;
          sim.shakeTimer = Math.max(sim.shakeTimer, 0.1);
          sim.shakeIntensity = Math.max(sim.shakeIntensity, 2.5);
          sim.speedKmh = Math.max(36, sim.speedKmh * 0.94);
          spawnParticles(sim, sim.playerX, sim.playerY, '#CBD5E1', 5);
        }
      }
    } else if (isHazardEntity(e) || e.kind === 'pothole') {
      if (e.kind === 'troublemaker' && e.scattered) continue;

      if (dx < hitW && dy < hitH && !e.hit) {
        if (e.kind === 'troublemaker' && sim.sirenActiveSec > 0) {
          e.scattered = true;
          e.vx = e.x < ARENA_WIDTH * 0.5 ? -190 : 190;
          sim.troublemakersCleared += 1;
          sim.missionTroublemakersCleared += 1;
          const pts = Math.round(250 * diff.scoreMultiplier);
          sim.score += pts;
          addFloatingText(sim, e.x, e.y - 25, `+${pts} Neutralisé !`, '#38BDF8');
          spawnParticles(sim, e.x, e.y, '#38BDF8', 14);
          continue;
        }

        if (e.kind === 'pothole') {
          e.hit = true;
          sim.slowTimer = Math.max(sim.slowTimer, 0.45);
          sim.shakeTimer = Math.max(sim.shakeTimer, 0.16);
          sim.shakeIntensity = Math.max(sim.shakeIntensity, 3.5);
          sim.speedKmh = Math.max(35, sim.speedKmh * 0.88);
          spawnParticles(sim, sim.playerX, sim.playerY, '#A16207', 6);
          soundEngine.playHit(false);
          continue;
        }

        if (sim.invulnTimer <= 0) {
          e.hit = true;
          const isHeavy =
            e.kind.startsWith('traffic_') ||
            e.kind === 'roundabout' ||
            e.kind === 'vendor' ||
            e.kind === 'troublemaker';
          sim.health = Math.max(0, sim.health - 1);
          // 2.8 seconds of post-hit invulnerability prevents unfair double-hits
          sim.invulnTimer = 2.8;
          sim.slowTimer = isHeavy ? 0.55 : 0.4;
          sim.shakeTimer = isHeavy ? 0.25 : 0.16;
          sim.shakeIntensity = isHeavy ? 5.5 : 3.5;
          sim.speedKmh = Math.max(36, sim.speedKmh * (isHeavy ? 0.72 : 0.84));

          if (e.kind === 'troublemaker') {
            sim.score = Math.max(0, sim.score - 60);
          }

          const threatName = route.threatName;
          const hitMsg =
            e.kind === 'troublemaker'
              ? `Choc ${threatName} ! Utilisez la Sirène`
              : e.kind === 'vendor'
              ? 'Attention aux vendeuses !'
              : e.kind === 'roadwork'
              ? 'Choc : Zone de chantier !'
              : e.kind === 'roundabout'
              ? 'Bordure du rond-point !'
              : 'Collision ! (-1 Vie)';

          pushAlert(sim, hitMsg, 'danger', 1.7);
          addFloatingText(sim, sim.playerX, sim.playerY - 35, '-1 Vie', '#EF4444');
          spawnParticles(sim, sim.playerX, sim.playerY, isHeavy ? '#F97316' : '#A16207', 14);
          soundEngine.playHit(isHeavy);

          if (e.kind.startsWith('traffic_')) {
            e.speedKmh = Math.max(15, e.speedKmh * 0.55);
          }
        }
      } else if (
        (e.kind.startsWith('traffic_') || e.kind === 'vendor' || e.kind === 'troublemaker') &&
        !e.nearMissed &&
        !e.hit &&
        dy < hitH + 22 &&
        dx >= hitW &&
        dx < hitW + 32
      ) {
        e.nearMissed = true;
        if (e.kind === 'vendor') {
          sim.missionVendorsSafe += 1;
        }
        const bonus = Math.round(
          (e.kind === 'troublemaker' ? 95 : e.kind === 'vendor' ? 75 : 55) * diff.scoreMultiplier
        );
        sim.score += bonus;
        addFloatingText(
          sim,
          sim.playerX,
          sim.playerY - 38,
          e.kind === 'vendor'
            ? `+${bonus} Prudence !`
            : e.kind === 'troublemaker'
            ? `+${bonus} Esquive !`
            : `+${bonus} Frôlement !`,
          '#38BDF8'
        );
        soundEngine.playNearMiss();
      }
    }
  }

  // Update score & particles before checking completion
  if (sim.score > sim.highScore) {
    sim.highScore = Math.floor(sim.score);
  }

  for (let i = sim.particles.length - 1; i >= 0; i--) {
    const p = sim.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) sim.particles.splice(i, 1);
  }

  for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
    const ft = sim.floatingTexts[i];
    ft.y -= 42 * dt;
    ft.life -= dt;
    if (ft.life <= 0) sim.floatingTexts.splice(i, 1);
  }

  soundEngine.updateEngine(sim.speedKmh, true);

  // Check 100-Level Mission Victory!
  if (checkMissionComplete(sim)) {
    sim.finished = true;
    sim.missionsCompleted += 1;
    const runScore = Math.floor(sim.score);
    const levelRewardPoints = Math.round(sim.levelConfig.rewardPoints * diff.scoreMultiplier);
    const totalEarnedPoints = runScore + levelRewardPoints;
    const newWalletBalance = addWalletPoints(totalEarnedPoints);

    const prevUnlocked = getHighestUnlockedLevel();
    const nextLevel = sim.level < TOTAL_LEVELS ? sim.level + 1 : null;
    const unlockedNewLevel = nextLevel !== null && nextLevel > prevUnlocked;
    if (nextLevel !== null) {
      unlockUpToLevel(nextLevel);
    }

    const hpRatio = sim.health / Math.max(1, sim.maxHealth);
    const stars: 1 | 2 | 3 = hpRatio >= 0.8 ? 3 : hpRatio >= 0.45 ? 2 : 1;
    saveLevelStar(sim.level, stars);

    if (totalEarnedPoints > sim.previousHighScore) {
      saveHighScore(totalEarnedPoints);
      sim.highScore = totalEarnedPoints;
    }

    recordLeaderboardRun({
      playerName: sim.playerName || 'Pilote',
      score: totalEarnedPoints,
      distanceKm: Number(sim.distanceKm.toFixed(2)),
      routeId: sim.routeId,
      vehicleId: sim.vehicleId,
      levelReached: sim.level,
      missionsCompleted: sim.missionsCompleted,
    });

    soundEngine.playMissionComplete();

    return {
      kind: 'level_complete',
      summary: {
        playerName: sim.playerName,
        level: sim.level,
        nextLevel,
        unlockedNewLevel,
        chapterName: sim.levelConfig.chapterName,
        levelTitle: sim.levelConfig.title,
        routeId: sim.routeId,
        weather: sim.weather,
        vehicleId: sim.vehicleId,
        runScore,
        levelRewardPoints,
        totalEarnedPoints,
        newWalletBalance,
        distanceKm: Number(sim.distanceKm.toFixed(2)),
        coinsCollected: sim.coinsCollected,
        troublemakersCleared: sim.troublemakersCleared,
        healthRemaining: sim.health,
        maxHealth: sim.maxHealth,
        stars,
      },
    };
  }

  let reason: GameOverReason | null = null;
  if (sim.health <= 0) {
    reason = 'collision';
  } else if (sim.fuel <= 0) {
    reason = 'fuel';
  } else if (sim.timeLeftSec <= 0) {
    reason = 'time';
  }

  if (reason) {
    sim.finished = true;
    sim.gameOverReason = reason;
    const finalScore = Math.floor(sim.score);
    // Still reward the player's earned points into their shop wallet!
    const earnedWalletPoints = Math.max(0, Math.floor(finalScore * 0.75));
    const newWalletBalance = addWalletPoints(earnedWalletPoints);
    const isNewRecord = finalScore > sim.previousHighScore;
    if (isNewRecord) {
      saveHighScore(finalScore);
      sim.highScore = finalScore;
    }
    recordLeaderboardRun({
      playerName: sim.playerName || 'Pilote',
      score: finalScore,
      distanceKm: Number(sim.distanceKm.toFixed(2)),
      routeId: sim.routeId,
      vehicleId: sim.vehicleId,
      levelReached: sim.level,
      missionsCompleted: sim.missionsCompleted,
    });
    soundEngine.playGameOver();

    return {
      kind: 'game_over',
      summary: {
        playerName: sim.playerName,
        reason,
        level: sim.level,
        isFreeRoam: sim.isFreeRoam,
        weather: sim.weather,
        score: finalScore,
        earnedWalletPoints,
        newWalletBalance,
        previousHighScore: sim.previousHighScore,
        isNewRecord,
        distanceKm: Number(sim.distanceKm.toFixed(2)),
        coinsCollected: sim.coinsCollected,
        missionsCompleted: sim.missionsCompleted,
        troublemakersCleared: sim.troublemakersCleared,
        routeId: sim.routeId,
        vehicleId: sim.vehicleId,
        difficultyId: sim.difficultyId,
        checkpointsPassed: sim.checkpointsPassed,
      },
    };
  }

  return null;
}

export function getHudSnapshot(sim: GameSimulation): HudSnapshot {
  const avenues = ROUTES[sim.routeId].landmarks;
  const nextLandmark = avenues[(sim.checkpointsPassed + 1) % avenues.length];
  const progress = Math.max(
    0,
    Math.min(1, (sim.distanceKm - sim.lastAvenueKm) / AVENUE_SEGMENT_KM)
  );
  const metersLeft = Math.max(10, Math.round((1 - progress) * AVENUE_SEGMENT_KM * 1000));
  const missionHud = getMissionHudInfo(sim);

  return {
    playerName: sim.playerName,
    routeId: sim.routeId,
    weather: sim.weather,
    level: sim.level,
    isFreeRoam: sim.isFreeRoam,
    cameraMode: sim.cameraMode,
    score: Math.floor(sim.score),
    highScore: Math.max(sim.highScore, Math.floor(sim.score)),
    walletPoints: sim.walletBasePoints + Math.floor(sim.score),
    distanceKm: sim.distanceKm,
    speedKmh: Math.round(sim.speedKmh),
    speedModifierPct: Math.round(sim.speedThrottle * 100),
    fuel: sim.fuel,
    health: sim.health,
    maxHealth: sim.maxHealth,
    timeLeftSec: sim.timeLeftSec,
    coinsCollected: sim.coinsCollected,
    troublemakersCleared: sim.troublemakersCleared,
    currentAvenue: sim.currentAvenue,
    nextAvenue: sim.nextAvenue,
    nextAvenueMeters: metersLeft,
    avenueProgressPct: Math.round(progress * 100),
    nextLandmark,
    nextCheckpointDistKm: Math.max(0, sim.nextCheckpointKm - sim.distanceKm),
    activeAlert: sim.activeAlert ? { ...sim.activeAlert } : null,
    missionId: sim.missionId,
    missionTitle: missionHud.missionTitle,
    missionProgressLabel: missionHud.missionProgressLabel,
    missionProgressPct: missionHud.missionProgressPct,
    missionsCompleted: sim.missionsCompleted,
    missionBannerText: sim.missionBannerText,
    sirenActiveSec: sim.sirenActiveSec,
    sirenCooldownSec: sim.sirenCooldownSec,
  };
}

// Keep unused reference cleanly exported if needed by callers
export { MISSIONS, MISSION_ORDER };
