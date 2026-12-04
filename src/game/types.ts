export type RouteId = 'lubumbashi' | 'kolwezi';
export type VehicleId = 'moto' | 'taxi' | 'suv' | 'superbike' | 'convertible' | 'hypercar';
export type DifficultyId = 'facile' | 'normal' | 'difficile';
export type CameraMode = 'chase' | 'hood' | 'aerial';
export type WeatherMode = 'day' | 'rain' | 'night';
export type WeatherPreference = 'auto' | WeatherMode;

export type MissionId =
  | 'express_delivery'
  | 'protect_vendors'
  | 'street_patrol'
  | 'mining_convoy'
  | 'free_roam';

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'LEVEL_COMPLETE' | 'GAME_OVER';

export type GameOverReason = 'fuel' | 'collision' | 'time';

export interface RouteConfig {
  id: RouteId;
  name: string;
  cityLabel: string;
  shortTitle: string;
  subtitle: string;
  routeSummary: string;
  threatName: string;
  threatDescription: string;
  description: string;
  landmarks: string[];
  baseSpeedKmh: number;
  maxSpeedKmh: number;
  speedRampPerKm: number;
  trafficDensity: number;
  obstacleFrequency: number;
  initialTimeSec: number;
  checkpointIntervalKm: number;
  checkpointBonusSec: number;
  hasRoundabouts: boolean;
}

export interface MissionConfig {
  id: MissionId;
  title: string;
  shortTitle: string;
  descriptionByCity: Record<RouteId, string>;
  rewardScore: number;
  targetPrimary: number;
  targetSecondary?: number;
}

export interface LevelConfig {
  level: number;
  chapterName: string;
  title: string;
  routeId: RouteId;
  weather: WeatherMode;
  missionType: Exclude<MissionId, 'free_roam'>;
  objectiveText: string;
  targetPrimary: number;
  targetSecondary: number;
  rewardPoints: number;
  timeLimitSec: number;
  speedScale: number;
  trafficScale: number;
  obstacleScale: number;
  isBossLevel: boolean;
}

export interface VehicleConfig {
  id: VehicleId;
  name: string;
  category: 'moto' | 'voiture' | 'luxe';
  tagline: string;
  description: string;
  price: number; // 0 = gratuit dès le départ
  width: number;
  height: number;
  steerSpeed: number;
  speedBonus: number;
  maxHealth: number;
  fuelEfficiency: number;
  ratingSpeed: number;
  ratingHandling: number;
  ratingArmor: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  previewImage?: string;
}

export interface DifficultyConfig {
  id: DifficultyId;
  name: string;
  description: string;
  trafficMultiplier: number;
  obstacleMultiplier: number;
  fuelDrainMultiplier: number;
  timeMultiplier: number;
  scoreMultiplier: number;
}

export type EntityKind =
  | 'traffic_sedan'
  | 'traffic_hiace'
  | 'traffic_moto'
  | 'traffic_truck'
  | 'vendor'
  | 'troublemaker'
  | 'pothole'
  | 'roadwork'
  | 'roundabout'
  | 'median_block'
  | 'fuel'
  | 'coin';

export interface RoadEntity {
  id: number;
  kind: EntityKind;
  x: number;
  y: number;
  vx?: number;
  width: number;
  height: number;
  speedKmh: number;
  lane: number;
  color?: string;
  label?: string;
  nearMissed?: boolean;
  collected?: boolean;
  hit?: boolean;
  scattered?: boolean;
  variant?: number;
}

export interface SceneryProp {
  id: number;
  side: 'left' | 'right';
  kind:
    | 'tree'
    | 'palm'
    | 'shop'
    | 'building'
    | 'vendor_stall'
    | 'kiosk'
    | 'billboard'
    | 'lamp'
    | 'sign'
    | 'mine_hill'
    | 'house'
    | 'residence_kalend'
    | 'pharmacy_joel'
    | 'boutique_fabrice'
    | 'atelier_mujing';
  x: number;
  y: number;
  color: string;
  text?: string;
  scale: number;
  variant?: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface RoadAlert {
  id: number;
  text: string;
  tone: 'warning' | 'danger' | 'info' | 'success';
  remainingSec: number;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  distanceKm: number;
  routeId: RouteId;
  vehicleId: VehicleId;
  levelReached?: number;
  missionsCompleted?: number;
  dateIso: string;
}

export interface HudSnapshot {
  playerName: string;
  routeId: RouteId;
  weather: WeatherMode;
  level: number;
  isFreeRoam: boolean;
  cameraMode: CameraMode;
  score: number;
  highScore: number;
  walletPoints: number;
  distanceKm: number;
  speedKmh: number;
  speedModifierPct: number;
  fuel: number;
  health: number;
  maxHealth: number;
  timeLeftSec: number;
  coinsCollected: number;
  troublemakersCleared: number;
  currentAvenue: string;
  nextAvenue: string;
  nextAvenueMeters: number;
  avenueProgressPct: number;
  nextLandmark: string;
  nextCheckpointDistKm: number;
  activeAlert: RoadAlert | null;
  missionId: MissionId;
  missionTitle: string;
  missionProgressLabel: string;
  missionProgressPct: number;
  missionsCompleted: number;
  missionBannerText: string | null;
  sirenActiveSec: number;
  sirenCooldownSec: number;
}

export interface LevelCompleteSummary {
  playerName: string;
  level: number;
  nextLevel: number | null;
  unlockedNewLevel: boolean;
  chapterName: string;
  levelTitle: string;
  routeId: RouteId;
  weather: WeatherMode;
  vehicleId: VehicleId;
  runScore: number;
  levelRewardPoints: number;
  totalEarnedPoints: number;
  newWalletBalance: number;
  distanceKm: number;
  coinsCollected: number;
  troublemakersCleared: number;
  healthRemaining: number;
  maxHealth: number;
  stars: 1 | 2 | 3;
}

export interface GameOverSummary {
  playerName: string;
  reason: GameOverReason;
  level: number;
  isFreeRoam: boolean;
  weather: WeatherMode;
  score: number;
  earnedWalletPoints: number;
  newWalletBalance: number;
  previousHighScore: number;
  isNewRecord: boolean;
  distanceKm: number;
  coinsCollected: number;
  missionsCompleted: number;
  troublemakersCleared: number;
  routeId: RouteId;
  vehicleId: VehicleId;
  difficultyId: DifficultyId;
  checkpointsPassed: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  accelerate: boolean;
  brake: boolean;
  pointerSteerX: number | null;
  tiltSteer: number | null;
}
