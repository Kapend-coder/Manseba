import {
  DifficultyConfig,
  DifficultyId,
  LeaderboardEntry,
  LevelConfig,
  MissionConfig,
  MissionId,
  RouteConfig,
  RouteId,
  VehicleConfig,
  VehicleId,
  WeatherMode,
} from './types';

export const ARENA_WIDTH = 520;
export const ARENA_HEIGHT = 700;
export const ROAD_WIDTH = 340;
export const ROAD_LEFT = (ARENA_WIDTH - ROAD_WIDTH) / 2; // 90
export const ROAD_RIGHT = ROAD_LEFT + ROAD_WIDTH; // 430
export const LANE_COUNT = 4;
export const LANE_WIDTH = ROAD_WIDTH / LANE_COUNT; // 85

export const TOTAL_LEVELS = 100;

export const HIGH_SCORE_STORAGE_KEY = 'katanga_turbo_high_score_v1';
export const PLAYER_NAME_STORAGE_KEY = 'katanga_wewa_player_name_v1';
export const LEADERBOARD_STORAGE_KEY = 'katanga_wewa_leaderboard_v1';
export const GYRO_STORAGE_KEY = 'manseba_gyro_enabled_v1';
export const MUSIC_STORAGE_KEY = 'manseba_music_enabled_v1';
export const WALLET_STORAGE_KEY = 'manseba_wallet_points_v1';
export const UNLOCKED_LEVEL_STORAGE_KEY = 'manseba_unlocked_level_v1';
export const OWNED_VEHICLES_STORAGE_KEY = 'manseba_owned_vehicles_v1';
export const LEVEL_STARS_STORAGE_KEY = 'manseba_level_stars_v1';

export const DEFAULT_OWNED_VEHICLES: VehicleId[] = ['moto', 'taxi'];

export const DEVELOPER_INFO = {
  appName: 'Manseba — Lubumbashi & Kolwezi',
  version: '4.0 · Édition Nouvelle Génération',
  studioName: 'Smart Solution',
  developerName: 'Arsène KAPEND A KALEND',
  role: 'Ingénieur & Développeur de Solutions Logicielles Indépendantes',
  coDesignerName: 'MUJING IRUNG Reagan',
  coDesignerRole: 'Ingénieur Électromécanicien',
  email: 'kapend@katanga-tech.online',
  phone: '+243 977 811 446',
  phoneLocal: '0977811446',
  whatsappUrl: 'https://wa.me/243977811446',
  whatsappChannelUrl: 'https://whatsapp.com/channel/0029Vb6HksaDp2QDgIu4Mg3k',
  websitePrimary: 'https://smartsolutio.netlify.app',
  websiteCloud: 'https://smartsolution-jq7ceh5rya-nw.a.run.app',
  location: 'Kolwezi, Province du Lualaba · RDC',
  coverage: 'Kolwezi • Lubumbashi • Kinshasa • Goma • Afrique & Monde',
  bio: 'Conçu par Arsène KAPEND A KALEND (Ingénieur & Développeur de Solutions Logicielles Indépendantes) et MUJING IRUNG Reagan (Ingénieur Électromécanicien), ce projet illustre l’ingénierie numérique du Katanga : des applications et jeux 100 % autonomes, hors-ligne et adaptés aux réalités locales.',
  services: [
    'Création de Sites Web Vitrine & E-commerce avec commandes WhatsApp',
    'Développement d’Applications Mobiles Android sur mesure (100 % hors-ligne)',
    'Logiciels de Gestion Commerciale & Facturation (SmartStock, CV Pro)',
  ],
  pillars: [
    '100 % Autonomie Hors-Ligne — pas de cloud obligatoire ni de coupure réseau',
    'Sécurité & Confidentialité — données stockées et protégées localement',
    'Assistance Directe WhatsApp au +243 977 811 446',
  ],
  description:
    'Jeu d’action et de course réaliste nouvelle génération conçu par Smart Solution (Arsène KAPEND A KALEND & MUJING IRUNG Reagan), 100 % local et hors-ligne. 100 niveaux progressifs entre Lubumbashi et Kolwezi, météo dynamique (jour, pluie, nuit) et garage de véhicules de luxe.',
};

export const WEATHER_META: Record<
  WeatherMode,
  { label: string; shortLabel: string; description: string }
> = {
  day: {
    label: 'Jour ensoleillé',
    shortLabel: 'Jour',
    description: 'Soleil doré du Katanga, marché animé et vendeuses actives.',
  },
  rain: {
    label: 'Pluie tropicale',
    shortLabel: 'Pluie',
    description: 'Averse sur l’asphalte mouillé, reflets brillants et visibilité réduite.',
  },
  night: {
    label: 'Nuit urbaine',
    shortLabel: 'Nuit',
    description: 'Phares allumés, lampadaires dorés — les vendeuses ne vendent pas la nuit.',
  },
};

export const ROUTES: Record<RouteId, RouteConfig> = {
  lubumbashi: {
    id: 'lubumbashi',
    name: 'Rues de Lubumbashi',
    cityLabel: 'Lubumbashi',
    shortTitle: 'LUBUMBASHI',
    subtitle: 'Haut-Katanga · Avenues & Ronds-Points',
    routeSummary: 'Lumumba, Kenya, Bel-Air · Menace : Kuluna',
    threatName: 'Kuluna',
    threatDescription: 'Bandes de voleurs et semeurs de troubles dans les carrefours.',
    description:
      'Sillonnez les grandes artères de Lushi entre taxis jaune-bleu, bus Hiace, marchés du jour et embuscades de Kuluna.',
    landmarks: [
      'Avenue Lumumba',
      'Chaussée Mzee Kabila',
      'Avenue Kasa-Vubu · Kenya',
      'Rond-Point Mwangezi',
      'Avenue Sendwe · Bel-Air',
      'Boulevard Kamanyola',
      'Avenue du Golf',
      'Route de Luano',
    ],
    baseSpeedKmh: 44,
    maxSpeedKmh: 92,
    speedRampPerKm: 1.8,
    trafficDensity: 0.92,
    obstacleFrequency: 0.78,
    initialTimeSec: 95,
    checkpointIntervalKm: 1.2,
    checkpointBonusSec: 32,
    hasRoundabouts: true,
  },
  kolwezi: {
    id: 'kolwezi',
    name: 'Rues de Kolwezi',
    cityLabel: 'Kolwezi',
    shortTitle: 'KOLWEZI',
    subtitle: 'Lualaba · Cité Minière & Grands Axes',
    routeSummary: 'Mzee Kabila, Manika, Dilala · Menace : Biongozis',
    threatName: 'Biongozis',
    threatDescription: 'Bandits agressifs, voleurs et semeurs de troubles de Kolwezi.',
    description:
      'Affrontez les grands axes miniers de Kolwezi, les camions de cuivre, les avenues de Manika et les gangs Biongozis.',
    landmarks: [
      'Bd Mzee Kabila · Kolwezi',
      'Av. du 30 Juin · Manika',
      'Carrefour Dilala',
      'Quartier Joli Site',
      'Rond-Point Kapata',
      'Route de Musonoi',
      'Site Minier de Kamoto',
      'Avenue du Cuivre',
    ],
    baseSpeedKmh: 47,
    maxSpeedKmh: 98,
    speedRampPerKm: 2.0,
    trafficDensity: 0.86,
    obstacleFrequency: 0.82,
    initialTimeSec: 100,
    checkpointIntervalKm: 1.35,
    checkpointBonusSec: 32,
    hasRoundabouts: true,
  },
};

export const MISSIONS: Record<MissionId, MissionConfig> = {
  express_delivery: {
    id: 'express_delivery',
    title: '01. Course Express',
    shortTitle: 'Course Express',
    descriptionByCity: {
      lubumbashi: 'Parcourir la distance demandée dans Lushi et ramasser les pièces de recette.',
      kolwezi: 'Parcourir la distance demandée dans Kolwezi et ramasser les pièces de recette.',
    },
    rewardScore: 450,
    targetPrimary: 1.2,
    targetSecondary: 4,
  },
  street_patrol: {
    id: 'street_patrol',
    title: '02. Chasse aux Trouble-Fêtes',
    shortTitle: 'Patrouille Anti-Gangs',
    descriptionByCity: {
      lubumbashi: 'Activez la Sirène pour disperser les groupes de Kuluna.',
      kolwezi: 'Activez la Sirène pour neutraliser les groupes de Biongozis.',
    },
    rewardScore: 600,
    targetPrimary: 3,
  },
  protect_vendors: {
    id: 'protect_vendors',
    title: '03. Protéger les Mamans Vendeuses',
    shortTitle: 'Escorte Marché',
    descriptionByCity: {
      lubumbashi: 'Éviter prudemment les vendeuses de légumes et disperser les Kuluna.',
      kolwezi: 'Éviter prudemment les vendeuses de légumes et disperser les Biongozis.',
    },
    rewardScore: 550,
    targetPrimary: 3,
    targetSecondary: 1,
  },
  mining_convoy: {
    id: 'mining_convoy',
    title: '04. Ravitaillement & Endurance',
    shortTitle: 'Convoi Katanga',
    descriptionByCity: {
      lubumbashi: 'Tenir la distance dans Lushi et récupérer les bidons de carburant.',
      kolwezi: 'Tenir la distance face aux camions miniers et récupérer le carburant.',
    },
    rewardScore: 650,
    targetPrimary: 1.6,
    targetSecondary: 1,
  },
  free_roam: {
    id: 'free_roam',
    title: 'Mode Libre (Sans fin)',
    shortTitle: 'Mode Libre',
    descriptionByCity: {
      lubumbashi: 'Circulation libre dans Lubumbashi pour cumuler des points et battre le record.',
      kolwezi: 'Circulation libre dans Kolwezi pour cumuler des points et battre le record.',
    },
    rewardScore: 0,
    targetPrimary: 0,
  },
};

export const MISSION_ORDER: Array<Exclude<MissionId, 'free_roam'>> = [
  'express_delivery',
  'street_patrol',
  'protect_vendors',
  'mining_convoy',
];

export const CHAPTERS = [
  { index: 0, name: 'Recrue du Katanga', start: 1, end: 25, badge: 'I' },
  { index: 1, name: 'As des Avenues', start: 26, end: 50, badge: 'II' },
  { index: 2, name: 'Gardien de la Cité', start: 51, end: 75, badge: 'III' },
  { index: 3, name: 'Légende du Milieu', start: 76, end: 100, badge: 'IV' },
] as const;

export function getLevelConfig(rawLevel: number, cityOverride?: RouteId): LevelConfig {
  const level = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(rawLevel)));
  const chapter =
    CHAPTERS.find((c) => level >= c.start && level <= c.end) ?? CHAPTERS[CHAPTERS.length - 1];

  // Smooth alternate between Lubumbashi and Kolwezi every 2 levels (respects optional override)
  const defaultRoute: RouteId = Math.floor((level - 1) / 2) % 2 === 0 ? 'lubumbashi' : 'kolwezi';
  const routeId: RouteId = cityOverride ?? defaultRoute;
  const threat = routeId === 'kolwezi' ? 'Biongozis' : 'Kuluna';
  const cityLabel = routeId === 'kolwezi' ? 'Kolwezi' : 'Lubumbashi';

  // Weather rhythm: Level 1 is sunny day, then dynamic alternation of day / rain / night
  const weatherCycle: WeatherMode[] = ['day', 'day', 'rain', 'night', 'day', 'rain', 'night'];
  const weather: WeatherMode = level === 1 ? 'day' : weatherCycle[(level - 1) % weatherCycle.length];

  // Mission type (NEVER assign 'protect_vendors' at night because vendors don't sell at night!)
  const rawMission = MISSION_ORDER[(level - 1) % MISSION_ORDER.length];
  const missionType: Exclude<MissionId, 'free_roam'> =
    weather === 'night' && rawMission === 'protect_vendors' ? 'street_patrol' : rawMission;

  const isBossLevel = level % 10 === 0;
  const tier = (level - 1) / 99; // 0.0 -> 1.0

  // Gentle, playable progression across 1..100
  const speedScale = 0.88 + tier * 0.48 + (isBossLevel ? 0.06 : 0);
  const trafficScale = 0.62 + tier * 0.72 + (isBossLevel ? 0.08 : 0);
  const obstacleScale = 0.55 + tier * 0.68;

  let targetPrimary = 1;
  let targetSecondary = 0;
  let title = '';
  let objectiveText = '';

  if (missionType === 'express_delivery') {
    targetPrimary = Number((0.75 + Math.floor((level - 1) / 5) * 0.14 + (isBossLevel ? 0.35 : 0)).toFixed(1));
    targetSecondary = Math.min(18, 3 + Math.floor((level - 1) / 8));
    title = isBossLevel ? `Grand Prix ${cityLabel}` : `Livraison Express`;
    objectiveText = `Parcourir ${targetPrimary.toFixed(1)} km et ramasser ${targetSecondary} pièces.`;
  } else if (missionType === 'street_patrol') {
    targetPrimary = Math.min(10, 2 + Math.floor((level - 1) / 14) + (isBossLevel ? 1 : 0));
    targetSecondary = 0;
    title = isBossLevel ? `Opération Anti-${threat}` : `Patrouille ${cityLabel}`;
    objectiveText = `Disperser ${targetPrimary} ${threat} avec la Sirène.`;
  } else if (missionType === 'protect_vendors') {
    targetPrimary = Math.min(8, 2 + Math.floor((level - 1) / 16));
    targetSecondary = Math.min(5, 1 + Math.floor((level - 1) / 24));
    title = `Escorte du Marché`;
    objectiveText = `Éviter ${targetPrimary} vendeuses et disperser ${targetSecondary} ${threat}.`;
  } else {
    targetPrimary = Number((0.95 + Math.floor((level - 1) / 5) * 0.16 + (isBossLevel ? 0.35 : 0)).toFixed(1));
    targetSecondary = Math.min(4, 1 + Math.floor((level - 1) / 30));
    title = isBossLevel ? `Convoi Royal ${cityLabel}` : `Ravitaillement`;
    objectiveText = `Tenir ${targetPrimary.toFixed(1)} km et prendre ${targetSecondary} bidon${targetSecondary > 1 ? 's' : ''}.`;
  }

  const rewardPoints = Math.round(
    (260 + level * 42) * (isBossLevel ? 1.85 : 1) * (weather === 'night' ? 1.15 : weather === 'rain' ? 1.1 : 1)
  );
  const timeLimitSec = Math.round(
    (missionType === 'street_patrol' ? 95 : 85) + targetPrimary * 28 + (isBossLevel ? 20 : 0)
  );

  return {
    level,
    chapterName: chapter.name,
    title,
    routeId,
    weather,
    missionType,
    objectiveText,
    targetPrimary,
    targetSecondary,
    rewardPoints,
    timeLimitSec,
    speedScale,
    trafficScale,
    obstacleScale,
    isBossLevel,
  };
}

export const VEHICLES: Record<VehicleId, VehicleConfig> = {
  moto: {
    id: 'moto',
    name: 'Moto Wewa',
    category: 'moto',
    tagline: 'Bleu-Jaune · Gilet Nom',
    description:
      'Moto bleu et jaune agile avec gilet réfléchissant floqué de votre nom dans le dos. Idéale pour débuter.',
    price: 0,
    width: 30,
    height: 62,
    steerSpeed: 265,
    speedBonus: 1.0,
    maxHealth: 6,
    fuelEfficiency: 0.68,
    ratingSpeed: 3,
    ratingHandling: 5,
    ratingArmor: 3,
    primaryColor: '#1D4ED8',
    secondaryColor: '#FACC15',
    accentColor: '#38BDF8',
    previewImage: '/src/assets/images/congo_moto_wewa_1796291423166.jpg',
  },
  taxi: {
    id: 'taxi',
    name: 'Taxi Katanga',
    category: 'voiture',
    tagline: 'Jaune & Bleu · RDC',
    description:
      'Berline taxi aux couleurs nationales jaune et bleu : conduite stable, carrosserie vernie et bonne autonomie.',
    price: 0,
    width: 42,
    height: 80,
    steerSpeed: 235,
    speedBonus: 0.98,
    maxHealth: 7,
    fuelEfficiency: 0.8,
    ratingSpeed: 3,
    ratingHandling: 4,
    ratingArmor: 4,
    primaryColor: '#FACC15',
    secondaryColor: '#1D4ED8',
    accentColor: '#F8FAFC',
    previewImage: '/src/assets/images/congo_taxi_lushi_1796291421959.jpg',
  },
  suv: {
    id: 'suv',
    name: '4x4 Minière',
    category: 'voiture',
    tagline: 'Blindé · Tout-Terrain',
    description:
      'Gros 4x4 bleu et jaune renforcé avec rampe LED et roue de secours. Encaisse jusqu’à 9 chocs !',
    price: 1500,
    width: 46,
    height: 86,
    steerSpeed: 215,
    speedBonus: 1.02,
    maxHealth: 9,
    fuelEfficiency: 0.86,
    ratingSpeed: 3,
    ratingHandling: 3,
    ratingArmor: 5,
    primaryColor: '#1D4ED8',
    secondaryColor: '#FACC15',
    accentColor: '#94A3B8',
    previewImage: '/src/assets/images/gta_suv_topdown_1796249698404.jpg',
  },
  superbike: {
    id: 'superbike',
    name: 'Superbike GT',
    category: 'moto',
    tagline: 'Moto Sport · Gilet Nom',
    description:
      'Moto sportive carénée rouge rubis & or avec double échappement, phare LED et votre nom sur le gilet.',
    price: 3500,
    width: 28,
    height: 62,
    steerSpeed: 300,
    speedBonus: 1.14,
    maxHealth: 7,
    fuelEfficiency: 0.64,
    ratingSpeed: 5,
    ratingHandling: 5,
    ratingArmor: 3,
    primaryColor: '#DC2626',
    secondaryColor: '#FACC15',
    accentColor: '#0F172A',
  },
  convertible: {
    id: 'convertible',
    name: 'Cabriolet Luxe',
    category: 'luxe',
    tagline: 'Décapotable · VIP',
    description:
      'Superbe voiture décapotable toit ouvert, intérieur cuir crème, pilote visible et peinture métallisée émeraude-or.',
    price: 6500,
    width: 43,
    height: 84,
    steerSpeed: 265,
    speedBonus: 1.16,
    maxHealth: 8,
    fuelEfficiency: 0.72,
    ratingSpeed: 5,
    ratingHandling: 4,
    ratingArmor: 4,
    primaryColor: '#0EA5E9',
    secondaryColor: '#FDE047',
    accentColor: '#FEF3C7',
  },
  hypercar: {
    id: 'hypercar',
    name: 'Légende V12',
    category: 'luxe',
    tagline: 'Hypercar · Élite Or',
    description:
      'La reine du Katanga : coupé aérodynamique noir & or, aileron sport, bandeau LED arrière et tenue de route divine.',
    price: 12000,
    width: 44,
    height: 86,
    steerSpeed: 290,
    speedBonus: 1.24,
    maxHealth: 10,
    fuelEfficiency: 0.65,
    ratingSpeed: 5,
    ratingHandling: 5,
    ratingArmor: 5,
    primaryColor: '#111827',
    secondaryColor: '#FACC15',
    accentColor: '#38BDF8',
  },
};

export const VEHICLE_ORDER: VehicleId[] = [
  'moto',
  'taxi',
  'suv',
  'superbike',
  'convertible',
  'hypercar',
];

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  facile: {
    id: 'facile',
    name: 'Facile',
    description: 'Route très dégagée, parfait pour avancer',
    trafficMultiplier: 0.62,
    obstacleMultiplier: 0.55,
    fuelDrainMultiplier: 0.65,
    timeMultiplier: 1.3,
    scoreMultiplier: 0.9,
  },
  normal: {
    id: 'normal',
    name: 'Normal',
    description: 'Équilibré et fluide',
    trafficMultiplier: 0.85,
    obstacleMultiplier: 0.8,
    fuelDrainMultiplier: 0.82,
    timeMultiplier: 1.12,
    scoreMultiplier: 1.0,
  },
  difficile: {
    id: 'difficile',
    name: 'Difficile',
    description: 'Trafic soutenu, points x1.45',
    trafficMultiplier: 1.15,
    obstacleMultiplier: 1.1,
    fuelDrainMultiplier: 1.0,
    timeMultiplier: 0.98,
    scoreMultiplier: 1.45,
  },
};

export function normalizeRouteId(raw: string): RouteId {
  if (raw === 'kolwezi' || raw === 'lushi-kolwezi') return 'kolwezi';
  return 'lubumbashi';
}

export function getSavedHighScore(): number {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(score: number): void {
  try {
    window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(Math.floor(score)));
  } catch {
    // Ignore
  }
}

export function getSavedWalletPoints(): number {
  try {
    const raw = window.localStorage.getItem(WALLET_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveWalletPoints(points: number): number {
  const safe = Math.max(0, Math.floor(points));
  try {
    window.localStorage.setItem(WALLET_STORAGE_KEY, String(safe));
  } catch {
    // Ignore
  }
  return safe;
}

export function addWalletPoints(delta: number): number {
  const next = getSavedWalletPoints() + Math.max(0, Math.floor(delta));
  return saveWalletPoints(next);
}

export function getHighestUnlockedLevel(): number {
  try {
    const raw = window.localStorage.getItem(UNLOCKED_LEVEL_STORAGE_KEY);
    if (!raw) return 1;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? Math.max(1, Math.min(TOTAL_LEVELS, parsed)) : 1;
  } catch {
    return 1;
  }
}

export function unlockUpToLevel(level: number): number {
  const current = getHighestUnlockedLevel();
  const next = Math.max(current, Math.min(TOTAL_LEVELS, Math.floor(level)));
  try {
    window.localStorage.setItem(UNLOCKED_LEVEL_STORAGE_KEY, String(next));
  } catch {
    // Ignore
  }
  return next;
}

export function getSavedLevelStars(): Record<number, number> {
  try {
    const raw = window.localStorage.getItem(LEVEL_STARS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    const clean: Record<number, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const lvl = Number.parseInt(k, 10);
      if (lvl >= 1 && lvl <= TOTAL_LEVELS && typeof v === 'number') {
        clean[lvl] = Math.max(1, Math.min(3, Math.floor(v)));
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveLevelStar(level: number, stars: 1 | 2 | 3): Record<number, number> {
  const map = getSavedLevelStars();
  map[level] = Math.max(map[level] ?? 0, stars);
  try {
    window.localStorage.setItem(LEVEL_STARS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
  return map;
}

export function getOwnedVehicles(): VehicleId[] {
  try {
    const raw = window.localStorage.getItem(OWNED_VEHICLES_STORAGE_KEY);
    if (!raw) return [...DEFAULT_OWNED_VEHICLES];
    const parsed = JSON.parse(raw) as string[];
    if (!Array.isArray(parsed)) return [...DEFAULT_OWNED_VEHICLES];
    const set = new Set<VehicleId>(DEFAULT_OWNED_VEHICLES);
    for (const id of parsed) {
      if (id in VEHICLES) set.add(id as VehicleId);
    }
    return Array.from(set);
  } catch {
    return [...DEFAULT_OWNED_VEHICLES];
  }
}

export function saveOwnedVehicles(ids: VehicleId[]): VehicleId[] {
  const set = new Set<VehicleId>([...DEFAULT_OWNED_VEHICLES, ...ids]);
  const arr = Array.from(set);
  try {
    window.localStorage.setItem(OWNED_VEHICLES_STORAGE_KEY, JSON.stringify(arr));
  } catch {
    // Ignore
  }
  return arr;
}

export function getSavedPlayerName(): string {
  try {
    const raw = window.localStorage.getItem(PLAYER_NAME_STORAGE_KEY);
    const trimmed = raw?.trim();
    if (!trimmed || trimmed === 'Mutombo') return '';
    return trimmed.slice(0, 18);
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    const clean = name.trim().slice(0, 18);
    if (clean) {
      window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(PLAYER_NAME_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
}

export function getSavedLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<LeaderboardEntry & { routeId: string }>;
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 5).map((entry) => ({
      ...entry,
      routeId: normalizeRouteId(entry.routeId),
    }));
  } catch {
    return [];
  }
}

export function recordLeaderboardRun(
  entry: Omit<LeaderboardEntry, 'id' | 'dateIso'>
): LeaderboardEntry[] {
  const existing = getSavedLeaderboard();
  const next: LeaderboardEntry[] = [
    ...existing,
    {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dateIso: new Date().toISOString(),
    },
  ]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  try {
    window.localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function clearSavedHighScore(): void {
  try {
    window.localStorage.removeItem(HIGH_SCORE_STORAGE_KEY);
    window.localStorage.removeItem(LEADERBOARD_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function getLaneCenter(laneIndex: number): number {
  return ROAD_LEFT + LANE_WIDTH * (laneIndex + 0.5);
}
