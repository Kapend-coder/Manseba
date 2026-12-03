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
  VEHICLES,
  getLaneCenter,
  getSavedHighScore,
  recordLeaderboardRun,
  saveHighScore,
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
  MissionId,
  Particle,
  RoadAlert,
  RoadEntity,
  RouteId,
  SceneryProp,
  VehicleId,
} from './types';

const AVENUE_SEGMENT_KM = 0.45;
const SPAWN_TOP_Y = -720;

export interface GameSimulation {
  playerName: string;
  routeId: RouteId;
  vehicleId: VehicleId;
  difficultyId: DifficultyId;
  cameraMode: CameraMode;
  missionId: MissionId;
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
  gameOverReason: GameOverReason | null;
}

export function createSimulation(
  playerName: string,
  routeId: RouteId,
  vehicleId: VehicleId,
  difficultyId: DifficultyId,
  missionId: MissionId = 'express_delivery',
  cameraMode: CameraMode = 'chase',
  arenaHeight: number = ARENA_HEIGHT
): GameSimulation {
  const route = ROUTES[routeId];
  const vehicle = VEHICLES[vehicleId];
  const diff = DIFFICULTIES[difficultyId];
  const highScore = getSavedHighScore();
  const initialAvenue = route.landmarks[0];
  const secondAvenue = route.landmarks[1 % route.landmarks.length];

  const sim: GameSimulation = {
    playerName: playerName.trim() || 'Mutombo',
    routeId,
    vehicleId,
    difficultyId,
    cameraMode,
    missionId,
    missionsCompleted: 0,
    missionStartKm: 0,
    missionCoins: 0,
    missionFuelPicked: 0,
    missionVendorsSafe: 0,
    missionTroublemakersCleared: 0,
    missionBannerTimer: 2.8,
    missionBannerText: `Mission : ${MISSIONS[missionId].shortTitle}`,
    arenaHeight,
    playerX: getLaneCenter(2),
    playerY: arenaHeight - 125,
    playerTilt: 0,
    speedKmh: route.baseSpeedKmh * vehicle.speedBonus,
    speedThrottle: 0,
    isAccelerating: false,
    isBraking: false,
    roadOffset: 0,
    distanceKm: 0,
    score: 0,
    highScore,
    previousHighScore: highScore,
    fuel: 100,
    health: vehicle.maxHealth,
    maxHealth: vehicle.maxHealth,
    timeLeftSec: Math.round(route.initialTimeSec * diff.timeMultiplier),
    coinsCollected: 0,
    troublemakersCleared: 0,
    checkpointsPassed: 0,
    nextCheckpointKm: route.checkpointIntervalKm,
    invulnTimer: 0,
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
    trafficSpawnTimer: 0.7,
    obstacleSpawnTimer: 2.0,
    vendorSpawnTimer: 3.4,
    troublemakerSpawnTimer: missionId === 'street_patrol' ? 2.1 : 4.2,
    fuelSpawnTimer: 6.5,
    coinSpawnTimer: 1.5,
    scenerySpawnTimer: 0.1,
    medianProgressPx: 0,
    medianBlockStep: 0,
    roundaboutCooldownKm: 0.95,
    elapsedSec: 0,
    gameOverReason: null,
  };

  for (let y = SPAWN_TOP_Y; y < arenaHeight + 140; y += 92) {
    spawnSceneryRow(sim, y);
  }

  // Pre-populate concrete Jersey median blocks (séparateur en bloc ciment) along road center
  for (let y = SPAWN_TOP_Y; y < arenaHeight - 40; y += 28) {
    if (sim.medianBlockStep % 9 < 5) {
      sim.entities.push({
        id: sim.nextEntityId++,
        kind: 'median_block',
        x: ARENA_WIDTH * 0.5,
        y,
        width: 14,
        height: 24,
        speedKmh: 0,
        lane: 1,
      });
    }
    sim.medianBlockStep++;
  }

  return sim;
}

export function adjustSimulationThrottle(sim: GameSimulation, delta: number): void {
  sim.speedThrottle = Math.max(-0.42, Math.min(0.45, sim.speedThrottle + delta));
}

export function triggerSiren(sim: GameSimulation): boolean {
  if (sim.gameOverReason || sim.sirenCooldownSec > 0) return false;
  sim.sirenActiveSec = 2.4;
  sim.sirenCooldownSec = 6.0;
  soundEngine.playSiren();
  const threat = ROUTES[sim.routeId].threatName;
  pushAlert(sim, `Sirène activée ! Dispersez les ${threat} !`, 'info', 2.0);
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
    // Scatter any troublemaker within ~240px ahead or ~90px behind
    if (dy > -90 && dy < 320 && dx < 240) {
      e.scattered = true;
      e.vx = e.x < ARENA_WIDTH * 0.5 ? -160 : 160;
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
  duration = 2.1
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

function spawnSceneryRow(sim: GameSimulation, yPos = SPAWN_TOP_Y - 60): void {
  const isUrban = sim.routeId === 'lubumbashi';
  const avenues = ROUTES[sim.routeId].landmarks;
  const sides: Array<'left' | 'right'> = ['left', 'right'];

  for (const side of sides) {
    const baseX = side === 'left' ? 42 : ARENA_WIDTH - 42;
    const jitter = (Math.random() - 0.5) * 16;
    const roll = Math.random();
    const variant = Math.floor(Math.random() * 6);
    const umbrellaColors = ['#DC2626', '#16A34A', '#EA580C', '#2563EB', '#EAB308', '#0891B2'];
    const shopColors = ['#D97706', '#2563EB', '#DC2626', '#059669', '#EAB308', '#475569'];

    if (isUrban) {
      if (roll < 0.22) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'building',
          x: side === 'left' ? 36 : ARENA_WIDTH - 36,
          y: yPos,
          color: '#475569',
          scale: 0.92 + Math.random() * 0.28,
          variant,
        });
      } else if (roll < 0.4) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'house',
          x: side === 'left' ? 34 : ARENA_WIDTH - 34,
          y: yPos,
          color: '#D4A373',
          scale: 0.92 + Math.random() * 0.18,
          variant,
        });
      } else if (roll < 0.56) {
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
      } else if (roll < 0.69) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'shop',
          x: side === 'left' ? 38 : ARENA_WIDTH - 38,
          y: yPos,
          color: shopColors[variant % shopColors.length],
          scale: 0.95 + Math.random() * 0.15,
          variant,
        });
      } else if (roll < 0.77) {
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
      } else if (roll < 0.84) {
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
      if (roll < 0.14) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'building',
          x: side === 'left' ? 36 : ARENA_WIDTH - 36,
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
          x: side === 'left' ? 34 : ARENA_WIDTH - 34,
          y: yPos,
          color: '#D4A373',
          scale: 0.9 + Math.random() * 0.18,
          variant,
        });
      } else if (roll < 0.51) {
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
      } else if (roll < 0.61) {
        sim.scenery.push({
          id: sim.nextEntityId++,
          side,
          kind: 'shop',
          x: side === 'left' ? 38 : ARENA_WIDTH - 38,
          y: yPos,
          color: shopColors[variant % shopColors.length],
          scale: 0.95 + Math.random() * 0.15,
          variant,
        });
      } else if (roll < 0.69) {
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
      } else if (roll < 0.77) {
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

function isLaneClearAtTop(sim: GameSimulation, lane: number, minY = SPAWN_TOP_Y + 260): boolean {
  const cx = getLaneCenter(lane);
  for (const e of sim.entities) {
    if (e.kind === 'median_block') continue;
    if (e.y < minY && Math.abs(e.x - cx) < LANE_WIDTH * 0.85) {
      return false;
    }
  }
  return true;
}

function countBlockedLanesNearTop(sim: GameSimulation, maxY = SPAWN_TOP_Y + 280): number {
  let blocked = 0;
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    if (!isLaneClearAtTop(sim, lane, maxY)) blocked++;
  }
  return blocked;
}

function spawnTraffic(sim: GameSimulation): void {
  if (countBlockedLanesNearTop(sim) >= LANE_COUNT - 1) return;

  const availableLanes: number[] = [];
  for (let i = 0; i < LANE_COUNT; i++) {
    if (isLaneClearAtTop(sim, i, SPAWN_TOP_Y + 290)) availableLanes.push(i);
  }
  if (availableLanes.length === 0) return;

  const lane = availableLanes[Math.floor(Math.random() * availableLanes.length)];
  const x = getLaneCenter(lane);
  const roll = Math.random();

  let kind: EntityKind = 'traffic_sedan';
  let width = 42;
  let height = 78;
  let speedKmh = 46 + Math.random() * 20;
  let color = '#F8FAFC';

  if (sim.routeId === 'kolwezi' && roll < 0.34) {
    kind = 'traffic_truck';
    width = 56;
    height = 128;
    speedKmh = 36 + Math.random() * 14;
    color = '#C2410C';
    pushAlert(sim, 'Camion minier devant !', 'info', 1.6);
  } else if (roll < 0.56) {
    kind = 'traffic_hiace';
    width = 46;
    height = 88;
    speedKmh = 44 + Math.random() * 18;
    color = '#FACC15';
  } else if (roll < 0.78) {
    kind = 'traffic_moto';
    width = 30;
    height = 60;
    speedKmh = 58 + Math.random() * 22;
    color = '#2563EB';
  } else {
    // DRC national & city transport colors: Jaune (#FACC15), Bleu (#1D4ED8), plus white/silver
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

  if (sim.entities.filter((e) => e.kind.startsWith('traffic_')).length >= 6) {
    pushAlert(sim, 'Trafic dense !', 'warning', 1.8);
  }
}

function spawnCrossingVendor(sim: GameSimulation): void {
  if (countBlockedLanesNearTop(sim, SPAWN_TOP_Y + 240) >= LANE_COUNT - 1) return;

  const fromLeft = Math.random() > 0.5;
  const startX = fromLeft ? ROAD_LEFT + 16 : ROAD_RIGHT - 16;
  const vx = fromLeft ? 40 : -40;

  sim.entities.push({
    id: sim.nextEntityId++,
    kind: 'vendor',
    x: startX,
    y: SPAWN_TOP_Y - 40,
    vx,
    width: 34,
    height: 40,
    speedKmh: 0,
    lane: fromLeft ? 0 : 3,
    variant: Math.floor(Math.random() * 3),
  });

  pushAlert(sim, 'Vendeuse de légumes qui traverse !', 'warning', 2.0);
}

function spawnTroublemaker(sim: GameSimulation): void {
  if (countBlockedLanesNearTop(sim, SPAWN_TOP_Y + 240) >= LANE_COUNT - 1) return;

  const availableLanes: number[] = [];
  for (let i = 0; i < LANE_COUNT; i++) {
    if (isLaneClearAtTop(sim, i, SPAWN_TOP_Y + 240)) availableLanes.push(i);
  }
  if (availableLanes.length === 0) return;

  const lane = availableLanes[Math.floor(Math.random() * availableLanes.length)];
  const x = getLaneCenter(lane);
  const isKolwezi = sim.routeId === 'kolwezi';
  const threatLabel = isKolwezi ? 'BIONGOZIS' : 'KULUNA';
  const vx = (Math.random() > 0.5 ? 1 : -1) * (24 + Math.random() * 18);

  sim.entities.push({
    id: sim.nextEntityId++,
    kind: 'troublemaker',
    x,
    y: SPAWN_TOP_Y - 45,
    vx,
    width: 44,
    height: 44,
    speedKmh: 0,
    lane,
    label: threatLabel,
    color: isKolwezi ? '#EA580C' : '#DC2626',
    variant: isKolwezi ? 1 : 0,
  });

  pushAlert(
    sim,
    isKolwezi
      ? 'Alerte Biongozis ! Bandits et voleurs devant (Sirène : E)'
      : 'Alerte Kuluna ! Voleurs et semeurs de troubles (Sirène : E)',
    'danger',
    2.4
  );
}

function spawnObstacle(sim: GameSimulation): void {
  const route = ROUTES[sim.routeId];

  if (
    route.hasRoundabouts &&
    sim.distanceKm >= sim.roundaboutCooldownKm &&
    countBlockedLanesNearTop(sim, SPAWN_TOP_Y + 340) <= 1
  ) {
    sim.roundaboutCooldownKm = sim.distanceKm + 1.2 + Math.random() * 0.45;
    sim.entities.push({
      id: sim.nextEntityId++,
      kind: 'roundabout',
      x: ROAD_LEFT + LANE_WIDTH * 2,
      y: SPAWN_TOP_Y - 120,
      width: 72,
      height: 170,
      speedKmh: 0,
      lane: 1,
      label: 'ROND-POINT',
    });
    pushAlert(sim, 'Rond-point devant ! Choisissez une voie', 'warning', 2.4);
    return;
  }

  if (countBlockedLanesNearTop(sim, SPAWN_TOP_Y + 260) >= LANE_COUNT - 2) return;

  const availableLanes: number[] = [];
  for (let i = 0; i < LANE_COUNT; i++) {
    if (isLaneClearAtTop(sim, i, SPAWN_TOP_Y + 260)) availableLanes.push(i);
  }
  if (availableLanes.length === 0) return;

  const lane = availableLanes[Math.floor(Math.random() * availableLanes.length)];
  const x = getLaneCenter(lane);
  const isRoadwork = Math.random() < 0.38;

  if (isRoadwork) {
    sim.entities.push({
      id: sim.nextEntityId++,
      kind: 'roadwork',
      x,
      y: SPAWN_TOP_Y - 45,
      width: 62,
      height: 36,
      speedKmh: 0,
      lane,
    });
    pushAlert(sim, 'Zone de chantier !', 'warning', 1.7);
  } else {
    sim.entities.push({
      id: sim.nextEntityId++,
      kind: 'pothole',
      x,
      y: SPAWN_TOP_Y - 36,
      width: 48,
      height: 32,
      speedKmh: 0,
      lane,
    });
    if (Math.random() < 0.45) {
      pushAlert(sim, 'Nid-de-poule !', 'warning', 1.5);
    }
  }
}

function spawnFuel(sim: GameSimulation): void {
  const lanes = [0, 1, 2, 3].filter((l) => isLaneClearAtTop(sim, l, SPAWN_TOP_Y + 180));
  if (lanes.length === 0) return;
  const lane = lanes[Math.floor(Math.random() * lanes.length)];
  sim.entities.push({
    id: sim.nextEntityId++,
    kind: 'fuel',
    x: getLaneCenter(lane),
    y: SPAWN_TOP_Y - 30,
    width: 32,
    height: 36,
    speedKmh: 0,
    lane,
  });
}

function spawnCoins(sim: GameSimulation): void {
  const lanes = [0, 1, 2, 3].filter((l) => isLaneClearAtTop(sim, l, SPAWN_TOP_Y + 190));
  if (lanes.length === 0) return;
  const lane = lanes[Math.floor(Math.random() * lanes.length)];
  const count = Math.random() > 0.45 ? 3 : 2;
  const x = getLaneCenter(lane);

  for (let i = 0; i < count; i++) {
    sim.entities.push({
      id: sim.nextEntityId++,
      kind: 'coin',
      x,
      y: SPAWN_TOP_Y - 30 - i * 48,
      width: 26,
      height: 26,
      speedKmh: 0,
      lane,
    });
  }
}

function evaluateMissionProgress(sim: GameSimulation): void {
  if (sim.missionId === 'free_roam') return;
  const m = MISSIONS[sim.missionId];
  const distInMission = sim.distanceKm - sim.missionStartKm;
  let completed = false;

  if (sim.missionId === 'express_delivery') {
    completed =
      distInMission >= m.targetPrimary && sim.missionCoins >= (m.targetSecondary ?? 8);
  } else if (sim.missionId === 'street_patrol') {
    completed = sim.missionTroublemakersCleared >= m.targetPrimary;
  } else if (sim.missionId === 'protect_vendors') {
    completed =
      sim.missionVendorsSafe >= m.targetPrimary &&
      sim.missionTroublemakersCleared >= (m.targetSecondary ?? 2);
  } else if (sim.missionId === 'mining_convoy') {
    completed =
      distInMission >= m.targetPrimary && sim.missionFuelPicked >= (m.targetSecondary ?? 2);
  }

  if (completed) {
    const diff = DIFFICULTIES[sim.difficultyId];
    const bonusPts = Math.round(m.rewardScore * diff.scoreMultiplier);
    sim.missionsCompleted += 1;
    sim.score += bonusPts;
    sim.fuel = Math.min(100, sim.fuel + 25);
    sim.health = Math.min(sim.maxHealth, sim.health + 1);
    sim.timeLeftSec += 25;

    const currentIdx = MISSION_ORDER.indexOf(sim.missionId);
    const nextMissionId = MISSION_ORDER[(currentIdx + 1) % MISSION_ORDER.length];
    const nextMission = MISSIONS[nextMissionId];

    sim.missionId = nextMissionId;
    sim.missionStartKm = sim.distanceKm;
    sim.missionCoins = 0;
    sim.missionFuelPicked = 0;
    sim.missionVendorsSafe = 0;
    sim.missionTroublemakersCleared = 0;

    sim.missionBannerText = `Mission accomplie ! +${bonusPts} pts · Suivante : ${nextMission.shortTitle}`;
    sim.missionBannerTimer = 3.6;
    pushAlert(
      sim,
      `MISSION ACCOMPLIE ! +${bonusPts} pts · +1 Vie · +25% carb. · +25s`,
      'success',
      3.0
    );
    addFloatingText(sim, sim.playerX, sim.playerY - 65, `+${bonusPts} MISSION !`, '#FACC15');
    soundEngine.playMissionComplete();
  }
}

function getMissionHudInfo(sim: GameSimulation): {
  missionTitle: string;
  missionProgressLabel: string;
  missionProgressPct: number;
} {
  const m = MISSIONS[sim.missionId];
  if (sim.missionId === 'free_roam') {
    return {
      missionTitle: m.shortTitle,
      missionProgressLabel: `Libre · ${sim.distanceKm.toFixed(1)} km`,
      missionProgressPct: 100,
    };
  }

  if (sim.missionId === 'express_delivery') {
    const dist = Math.min(m.targetPrimary, sim.distanceKm - sim.missionStartKm);
    const coins = Math.min(m.targetSecondary ?? 8, sim.missionCoins);
    const pct =
      ((dist / m.targetPrimary) * 0.5 + (coins / (m.targetSecondary ?? 8)) * 0.5) * 100;
    return {
      missionTitle: m.shortTitle,
      missionProgressLabel: `${dist.toFixed(1)}/${m.targetPrimary.toFixed(1)} km · ${coins}/${m.targetSecondary ?? 8} pièces`,
      missionProgressPct: Math.min(100, Math.round(pct)),
    };
  }

  if (sim.missionId === 'street_patrol') {
    const threat = ROUTES[sim.routeId].threatName;
    const count = Math.min(m.targetPrimary, sim.missionTroublemakersCleared);
    return {
      missionTitle: `Stop aux ${threat}`,
      missionProgressLabel: `${count}/${m.targetPrimary} ${threat} dispersés (E)`,
      missionProgressPct: Math.min(100, Math.round((count / m.targetPrimary) * 100)),
    };
  }

  if (sim.missionId === 'protect_vendors') {
    const threat = ROUTES[sim.routeId].threatName;
    const vendors = Math.min(m.targetPrimary, sim.missionVendorsSafe);
    const gangs = Math.min(m.targetSecondary ?? 2, sim.missionTroublemakersCleared);
    const pct =
      ((vendors / m.targetPrimary) * 0.6 + (gangs / (m.targetSecondary ?? 2)) * 0.4) * 100;
    return {
      missionTitle: m.shortTitle,
      missionProgressLabel: `${vendors}/${m.targetPrimary} vendeuses · ${gangs}/${m.targetSecondary ?? 2} ${threat}`,
      missionProgressPct: Math.min(100, Math.round(pct)),
    };
  }

  // mining_convoy
  const dist = Math.min(m.targetPrimary, sim.distanceKm - sim.missionStartKm);
  const fuelCount = Math.min(m.targetSecondary ?? 2, sim.missionFuelPicked);
  const pct =
    ((dist / m.targetPrimary) * 0.6 + (fuelCount / (m.targetSecondary ?? 2)) * 0.4) * 100;
  return {
    missionTitle: m.shortTitle,
    missionProgressLabel: `${dist.toFixed(1)}/${m.targetPrimary.toFixed(1)} km · ${fuelCount}/${m.targetSecondary ?? 2} bidons`,
    missionProgressPct: Math.min(100, Math.round(pct)),
  };
}

export function stepSimulation(
  sim: GameSimulation,
  dtRaw: number,
  input: InputState
): GameOverSummary | null {
  if (sim.gameOverReason) return null;

  const dt = Math.min(dtRaw, 0.05);
  sim.elapsedSec += dt;

  const route = ROUTES[sim.routeId];
  const vehicle = VEHICLES[sim.vehicleId];
  const diff = DIFFICULTIES[sim.difficultyId];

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

  if (input.accelerate) {
    sim.speedThrottle = Math.min(0.45, sim.speedThrottle + dt * 0.55);
  }
  if (input.brake) {
    sim.speedThrottle = Math.max(-0.42, sim.speedThrottle - dt * 0.7);
  }

  const baseRamp = Math.min(
    route.maxSpeedKmh,
    route.baseSpeedKmh + sim.distanceKm * route.speedRampPerKm
  );
  const sirenBoost = sim.sirenActiveSec > 0 ? 1.14 : 1.0;
  let targetSpeed = baseRamp * vehicle.speedBonus * sirenBoost * (1 + sim.speedThrottle);
  targetSpeed = Math.max(36, Math.min(route.maxSpeedKmh * 1.38, targetSpeed));
  if (sim.slowTimer > 0) targetSpeed *= 0.62;

  sim.speedKmh += (targetSpeed - sim.speedKmh) * Math.min(1, dt * 5.0);

  let moveDir = 0;
  if (input.left) moveDir -= 1;
  if (input.right) moveDir += 1;

  if (moveDir !== 0) {
    sim.playerX += moveDir * vehicle.steerSpeed * dt;
    sim.playerTilt += (moveDir * 0.16 - sim.playerTilt) * Math.min(1, dt * 12);
  } else if (input.pointerSteerX !== null) {
    const dx = input.pointerSteerX - sim.playerX;
    if (Math.abs(dx) > 4) {
      const step = Math.sign(dx) * Math.min(Math.abs(dx), vehicle.steerSpeed * 1.25 * dt);
      sim.playerX += step;
      sim.playerTilt += (Math.sign(dx) * 0.13 - sim.playerTilt) * Math.min(1, dt * 12);
    } else {
      sim.playerTilt *= 0.85;
    }
  } else if (input.tiltSteer !== null && Math.abs(input.tiltSteer) > 0.04) {
    const steerFactor = Math.max(-1, Math.min(1, input.tiltSteer));
    sim.playerX += steerFactor * vehicle.steerSpeed * 1.18 * dt;
    sim.playerTilt += (steerFactor * 0.22 - sim.playerTilt) * Math.min(1, dt * 12);
  } else {
    sim.playerTilt += (0 - sim.playerTilt) * Math.min(1, dt * 10);
  }

  const minX = ROAD_LEFT + vehicle.width / 2 + 6;
  const maxX = ROAD_RIGHT - vehicle.width / 2 - 6;
  sim.playerX = Math.max(minX, Math.min(maxX, sim.playerX));
  sim.playerY = sim.arenaHeight - 125;

  const roadPxPerSec = sim.speedKmh * 4.9;
  sim.roadOffset = (sim.roadOffset + roadPxPerSec * dt) % 120;

  const kmDelta = (sim.speedKmh / 3600) * 2.75 * dt;
  sim.distanceKm += kmDelta;
  sim.score += kmDelta * 420 * diff.scoreMultiplier;

  const avenues = route.landmarks;
  if (sim.distanceKm - sim.lastAvenueKm >= AVENUE_SEGMENT_KM) {
    sim.lastAvenueKm += AVENUE_SEGMENT_KM;
    sim.avenueIndex = (sim.avenueIndex + 1) % avenues.length;
    sim.currentAvenue = avenues[sim.avenueIndex];
    sim.nextAvenue = avenues[(sim.avenueIndex + 1) % avenues.length];
    sim.checkpointBannerLabel = `${route.cityLabel} · ${sim.currentAvenue}`;
    sim.checkpointBannerTimer = 1.8;
  }

  // Fuel lasts ~125-150s per tank so runs feel generous and fair
  const fuelDrain =
    (0.42 + (sim.speedKmh / 100) * 0.32) * vehicle.fuelEfficiency * diff.fuelDrainMultiplier;
  sim.fuel = Math.max(0, sim.fuel - fuelDrain * dt);

  if (sim.fuel > 0 && sim.fuel <= 25) {
    pushAlert(sim, 'Attention au carburant !', 'danger', 1.4);
    soundEngine.playLowFuelTick(dt);
  }

  sim.timeLeftSec = Math.max(0, sim.timeLeftSec - dt);

  if (sim.distanceKm >= sim.nextCheckpointKm) {
    sim.checkpointsPassed += 1;
    const landmarkIdx = sim.checkpointsPassed % avenues.length;
    const landmark = avenues[landmarkIdx];
    const bonusSec = Math.round(route.checkpointBonusSec * diff.timeMultiplier);
    sim.timeLeftSec += bonusSec;
    const bonusPts = Math.round(250 * diff.scoreMultiplier);
    sim.score += bonusPts;
    sim.nextCheckpointKm += route.checkpointIntervalKm;
    sim.checkpointBannerLabel = `${landmark} · +${bonusSec}s`;
    sim.checkpointBannerTimer = 2.6;
    pushAlert(sim, `${landmark} atteint ! +${bonusSec}s`, 'success', 2.4);
    addFloatingText(sim, sim.playerX, sim.playerY - 48, `+${bonusPts} pts`, '#34D399');
    soundEngine.playCheckpoint();
  }

  const paceFactor = Math.max(0.55, 1 - sim.distanceKm * 0.025);
  sim.trafficSpawnTimer -= dt;
  if (sim.trafficSpawnTimer <= 0) {
    spawnTraffic(sim);
    sim.trafficSpawnTimer =
      ((1.05 + Math.random() * 0.75) * paceFactor) /
      (route.trafficDensity * diff.trafficMultiplier);
  }

  sim.obstacleSpawnTimer -= dt;
  if (sim.obstacleSpawnTimer <= 0) {
    spawnObstacle(sim);
    sim.obstacleSpawnTimer =
      ((1.85 + Math.random() * 1.15) * paceFactor) /
      (route.obstacleFrequency * diff.obstacleMultiplier);
  }

  sim.vendorSpawnTimer -= dt;
  if (sim.vendorSpawnTimer <= 0) {
    spawnCrossingVendor(sim);
    sim.vendorSpawnTimer =
      sim.missionId === 'protect_vendors' ? 3.5 + Math.random() * 2.0 : 5.4 + Math.random() * 3.0;
  }

  sim.troublemakerSpawnTimer -= dt;
  if (sim.troublemakerSpawnTimer <= 0) {
    spawnTroublemaker(sim);
    sim.troublemakerSpawnTimer =
      sim.missionId === 'street_patrol' ? 2.8 + Math.random() * 1.8 : 5.0 + Math.random() * 2.8;
  }

  sim.fuelSpawnTimer -= dt;
  if (sim.fuelSpawnTimer <= 0) {
    spawnFuel(sim);
    sim.fuelSpawnTimer = sim.fuel < 35 ? 5.0 + Math.random() * 2.0 : 8.5 + Math.random() * 3.2;
  }

  sim.coinSpawnTimer -= dt;
  if (sim.coinSpawnTimer <= 0) {
    spawnCoins(sim);
    sim.coinSpawnTimer = 2.4 + Math.random() * 1.8;
  }

  sim.scenerySpawnTimer -= dt;
  if (sim.scenerySpawnTimer <= 0) {
    spawnSceneryRow(sim, SPAWN_TOP_Y - 50);
    sim.scenerySpawnTimer = 0.22 + Math.random() * 0.12;
  }

  // Spawn continuous segmented concrete median divider blocks (séparateur en bloc ciment)
  sim.medianProgressPx += roadPxPerSec * dt;
  while (sim.medianProgressPx >= 28) {
    sim.medianProgressPx -= 28;
    const spawnY = SPAWN_TOP_Y - 12;
    const nearRoundabout = sim.entities.some(
      (ent) => ent.kind === 'roundabout' && Math.abs(ent.y - spawnY) < 160
    );
    if (!nearRoundabout && sim.medianBlockStep % 9 < 5) {
      sim.entities.push({
        id: sim.nextEntityId++,
        kind: 'median_block',
        x: ARENA_WIDTH * 0.5,
        y: spawnY,
        width: 14,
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

  const playerHalfW = vehicle.width * 0.42;
  const playerHalfH = vehicle.height * 0.42;

  for (let i = sim.entities.length - 1; i >= 0; i--) {
    const e = sim.entities[i];
    const relSpeedKmh = sim.speedKmh - e.speedKmh;
    const relPxPerSec = relSpeedKmh * 4.9;
    e.y += relPxPerSec * dt;

    if (e.vx) {
      e.x += e.vx * dt;
      if (!e.scattered) {
        if (e.x < ROAD_LEFT + 16) {
          e.x = ROAD_LEFT + 16;
          e.vx = Math.abs(e.vx);
        } else if (e.x > ROAD_RIGHT - 16) {
          e.x = ROAD_RIGHT - 16;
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
    const hitW = e.width * 0.42 + playerHalfW;
    const hitH = e.height * 0.42 + playerHalfH;

    if (e.kind === 'fuel' && !e.collected) {
      if (dx < hitW + 8 && dy < hitH + 8) {
        e.collected = true;
        sim.fuel = Math.min(100, sim.fuel + 42);
        const healed = sim.health < sim.maxHealth;
        if (healed) {
          sim.health = Math.min(sim.maxHealth, sim.health + 1);
        }
        sim.missionFuelPicked += 1;
        const pts = Math.round(100 * diff.scoreMultiplier);
        sim.score += pts;
        addFloatingText(
          sim,
          e.x,
          e.y,
          healed ? '+42% Carburant · +1 Vie' : '+42% Carburant',
          '#10B981'
        );
        spawnParticles(sim, e.x, e.y, '#10B981', 12);
        soundEngine.playFuel();
        sim.entities.splice(i, 1);
        continue;
      }
    } else if (e.kind === 'coin' && !e.collected) {
      if (dx < hitW + 8 && dy < hitH + 8) {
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
        // Deflect player smoothly back onto their side of the concrete block divider without instant death
        const midX = ARENA_WIDTH * 0.5;
        sim.playerX = sim.playerX < midX ? midX - hitW - 3 : midX + hitW + 3;
        if (!e.hit) {
          e.hit = true;
          sim.slowTimer = Math.max(sim.slowTimer, 0.35);
          sim.shakeTimer = Math.max(sim.shakeTimer, 0.16);
          sim.shakeIntensity = Math.max(sim.shakeIntensity, 4);
          sim.speedKmh = Math.max(42, sim.speedKmh * 0.86);
          pushAlert(sim, 'Séparateur en bloc ciment ! Passez par les ouvertures', 'warning', 1.5);
          spawnParticles(sim, sim.playerX, sim.playerY, '#CBD5E1', 8);
          soundEngine.playHit(false);
        }
      }
    } else if (
      e.kind.startsWith('traffic_') ||
      e.kind === 'vendor' ||
      e.kind === 'troublemaker' ||
      e.kind === 'pothole' ||
      e.kind === 'roadwork' ||
      e.kind === 'roundabout'
    ) {
      if (e.kind === 'troublemaker' && e.scattered) continue;

      if (dx < hitW && dy < hitH && !e.hit) {
        if (e.kind === 'troublemaker' && sim.sirenActiveSec > 0) {
          e.scattered = true;
          e.vx = e.x < ARENA_WIDTH * 0.5 ? -180 : 180;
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
          sim.slowTimer = Math.max(sim.slowTimer, 0.65);
          sim.shakeTimer = Math.max(sim.shakeTimer, 0.2);
          sim.shakeIntensity = Math.max(sim.shakeIntensity, 4.5);
          sim.speedKmh = Math.max(40, sim.speedKmh * 0.82);
          pushAlert(sim, 'Nid-de-poule ! Ralentissement', 'warning', 1.4);
          spawnParticles(sim, sim.playerX, sim.playerY, '#A16207', 8);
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
          sim.invulnTimer = 2.2;
          sim.slowTimer = isHeavy ? 0.75 : 0.55;
          sim.shakeTimer = isHeavy ? 0.3 : 0.2;
          sim.shakeIntensity = isHeavy ? 7 : 4.5;
          sim.speedKmh = Math.max(40, sim.speedKmh * (isHeavy ? 0.62 : 0.78));

          if (e.kind === 'troublemaker') {
            sim.score = Math.max(0, sim.score - 100);
          }

          const threatName = route.threatName;
          const hitMsg =
            e.kind === 'troublemaker'
              ? `Agression ${threatName} ! -100 pts volés !`
              : e.kind === 'vendor'
              ? 'Attention aux vendeuses !'
              : e.kind === 'roadwork'
              ? 'Choc : Zone de chantier !'
              : e.kind === 'roundabout'
              ? 'Choc : Bordure du rond-point !'
              : 'Collision !';

          pushAlert(sim, hitMsg, 'danger', 1.9);
          addFloatingText(sim, sim.playerX, sim.playerY - 35, '-1 Vie', '#EF4444');
          spawnParticles(sim, sim.playerX, sim.playerY, isHeavy ? '#F97316' : '#A16207', 16);
          soundEngine.playHit(isHeavy);

          if (e.kind.startsWith('traffic_')) {
            e.speedKmh = Math.max(15, e.speedKmh * 0.5);
          }
        }
      } else if (
        (e.kind.startsWith('traffic_') || e.kind === 'vendor' || e.kind === 'troublemaker') &&
        !e.nearMissed &&
        !e.hit &&
        dy < hitH + 14 &&
        dx >= hitW &&
        dx < hitW + 24
      ) {
        e.nearMissed = true;
        if (e.kind === 'vendor') {
          sim.missionVendorsSafe += 1;
        }
        const bonus = Math.round(
          (e.kind === 'troublemaker' ? 85 : e.kind === 'vendor' ? 65 : 45) * diff.scoreMultiplier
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

  evaluateMissionProgress(sim);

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

  let reason: GameOverReason | null = null;
  if (sim.health <= 0) {
    reason = 'collision';
  } else if (sim.fuel <= 0) {
    reason = 'fuel';
  } else if (sim.timeLeftSec <= 0) {
    reason = 'time';
  }

  if (reason) {
    sim.gameOverReason = reason;
    const finalScore = Math.floor(sim.score);
    const isNewRecord = finalScore > sim.previousHighScore;
    if (isNewRecord) {
      saveHighScore(finalScore);
      sim.highScore = finalScore;
    }
    recordLeaderboardRun({
      playerName: sim.playerName,
      score: finalScore,
      distanceKm: Number(sim.distanceKm.toFixed(2)),
      routeId: sim.routeId,
      vehicleId: sim.vehicleId,
      missionsCompleted: sim.missionsCompleted,
    });
    soundEngine.playGameOver();

    return {
      playerName: sim.playerName,
      reason,
      score: finalScore,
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
    cameraMode: sim.cameraMode,
    score: Math.floor(sim.score),
    highScore: Math.max(sim.highScore, Math.floor(sim.score)),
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
