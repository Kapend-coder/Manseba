import {
  DifficultyConfig,
  DifficultyId,
  LeaderboardEntry,
  MissionConfig,
  MissionId,
  RouteConfig,
  RouteId,
  VehicleConfig,
  VehicleId,
} from './types';

export const ARENA_WIDTH = 520;
export const ARENA_HEIGHT = 700;
export const ROAD_WIDTH = 328;
export const ROAD_LEFT = (ARENA_WIDTH - ROAD_WIDTH) / 2; // 96
export const ROAD_RIGHT = ROAD_LEFT + ROAD_WIDTH; // 424
export const LANE_COUNT = 4;
export const LANE_WIDTH = ROAD_WIDTH / LANE_COUNT; // 82

export const HIGH_SCORE_STORAGE_KEY = 'katanga_turbo_high_score_v1';
export const PLAYER_NAME_STORAGE_KEY = 'katanga_wewa_player_name_v1';
export const LEADERBOARD_STORAGE_KEY = 'katanga_wewa_leaderboard_v1';
export const GYRO_STORAGE_KEY = 'manseba_gyro_enabled_v1';
export const MUSIC_STORAGE_KEY = 'manseba_music_enabled_v1';

export const DEVELOPER_INFO = {
  appName: 'Manseba — Lubumbashi & Kolwezi',
  version: '3.2 · Édition Console & Android',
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
    'Jeu d’action et de course réaliste conçu par Smart Solution (Arsène KAPEND A KALEND & MUJING IRUNG Reagan), 100 % local et hors-ligne. Choisissez les rues de Lubumbashi ou de Kolwezi, protégez les vendeuses de légumes et neutralisez les Kuluna et Biongozis au fil des missions.',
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
      'Sillonnez les grandes artères de Lushi entre taxis jaune-bleu, bus Hiace jaune-bleu, vendeuses de légumes et embuscades de Kuluna.',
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
    baseSpeedKmh: 46,
    maxSpeedKmh: 96,
    speedRampPerKm: 2.4,
    trafficDensity: 1.1,
    obstacleFrequency: 1.0,
    initialTimeSec: 85,
    checkpointIntervalKm: 1.3,
    checkpointBonusSec: 28,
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
      'Affrontez la poussière de cuivre de Kolwezi, les camions miniers géants, les marchés de Manika et les gangs Biongozis qui bloquent les axes.',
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
    baseSpeedKmh: 50,
    maxSpeedKmh: 106,
    speedRampPerKm: 2.8,
    trafficDensity: 0.98,
    obstacleFrequency: 1.05,
    initialTimeSec: 90,
    checkpointIntervalKm: 1.5,
    checkpointBonusSec: 28,
    hasRoundabouts: true,
  },
};

export const MISSIONS: Record<MissionId, MissionConfig> = {
  express_delivery: {
    id: 'express_delivery',
    title: '01. Course Express',
    shortTitle: 'Course Express',
    descriptionByCity: {
      lubumbashi:
        'Parcourir 2,2 km entre Lumumba et Kenya et ramasser 8 pièces de recette.',
      kolwezi:
        'Parcourir 2,2 km de Mzee Kabila à Manika et ramasser 8 pièces de recette.',
    },
    rewardScore: 900,
    targetPrimary: 2.2,
    targetSecondary: 8,
  },
  street_patrol: {
    id: 'street_patrol',
    title: '02. Chasse aux Trouble-Fêtes',
    shortTitle: 'Patrouille Anti-Gangs',
    descriptionByCity: {
      lubumbashi:
        'Utilisez la Sirène (touche E ou bouton Sirène) pour disperser 4 groupes de Kuluna voleurs.',
      kolwezi:
        'Utilisez la Sirène (touche E ou bouton Sirène) pour neutraliser 4 groupes de Biongozis.',
    },
    rewardScore: 1200,
    targetPrimary: 4,
  },
  protect_vendors: {
    id: 'protect_vendors',
    title: '03. Protéger les Mamans Vendeuses',
    shortTitle: 'Escorte Marché',
    descriptionByCity: {
      lubumbashi:
        'Éviter 4 vendeuses de légumes qui traversent et disperser ou esquiver 2 Kuluna.',
      kolwezi:
        'Éviter 4 vendeuses de légumes à Manika et disperser ou esquiver 2 Biongozis.',
    },
    rewardScore: 1100,
    targetPrimary: 4,
    targetSecondary: 2,
  },
  mining_convoy: {
    id: 'mining_convoy',
    title: '04. Ravitaillement & Endurance',
    shortTitle: 'Convoi Katanga',
    descriptionByCity: {
      lubumbashi:
        'Tenir 3,0 km dans le trafic dense de Lushi et récupérer 2 jerricans de carburant.',
      kolwezi:
        'Tenir 3,0 km face aux camions miniers et récupérer 2 jerricans de carburant.',
    },
    rewardScore: 1400,
    targetPrimary: 3.0,
    targetSecondary: 2,
  },
  free_roam: {
    id: 'free_roam',
    title: 'Mode Libre (Sans fin)',
    shortTitle: 'Mode Libre',
    descriptionByCity: {
      lubumbashi:
        'Circulation libre dans Lubumbashi pour explorer la ville et battre le record.',
      kolwezi:
        'Circulation libre dans Kolwezi pour explorer la ville et battre le record.',
    },
    rewardScore: 0,
    targetPrimary: 0,
  },
};

export const MISSION_ORDER: MissionId[] = [
  'express_delivery',
  'street_patrol',
  'protect_vendors',
  'mining_convoy',
];

export const VEHICLES: Record<VehicleId, VehicleConfig> = {
  taxi: {
    id: 'taxi',
    name: 'Taxi / Citadine',
    tagline: 'Jaune & Bleu · RDC',
    description:
      'Taxi aux couleurs jaune et bleu du pays : tenue de route saine, bandes réfléchissantes et consommation maîtrisée.',
    width: 44,
    height: 84,
    steerSpeed: 215,
    speedBonus: 1.0,
    maxHealth: 6,
    fuelEfficiency: 0.9,
    ratingSpeed: 3,
    ratingHandling: 4,
    ratingArmor: 4,
    primaryColor: '#FACC15',
    secondaryColor: '#1D4ED8',
    previewImage: '/src/assets/images/congo_taxi_lushi_1796291421959.jpg',
  },
  moto: {
    id: 'moto',
    name: 'Moto Wewa',
    tagline: 'Bleu-Jaune · Gilet Nom',
    description:
      'Moto bleu et jaune avec motard portant un gilet réfléchissant floqué de votre nom dans le dos ! Agile et endurante.',
    width: 32,
    height: 66,
    steerSpeed: 245,
    speedBonus: 1.04,
    maxHealth: 5,
    fuelEfficiency: 0.72,
    ratingSpeed: 5,
    ratingHandling: 5,
    ratingArmor: 3,
    primaryColor: '#1D4ED8',
    secondaryColor: '#FACC15',
    previewImage: '/src/assets/images/congo_moto_wewa_1796291423166.jpg',
  },
  suv: {
    id: 'suv',
    name: '4x4 / Camionnette',
    tagline: 'Bleu & Jaune · Blindé',
    description:
      'Châssis 4x4 bleu et jaune renforcé pour la latérite minière, les nids-de-poule et les chocs, mais direction plus lourde.',
    width: 50,
    height: 90,
    steerSpeed: 185,
    speedBonus: 0.94,
    maxHealth: 8,
    fuelEfficiency: 1.0,
    ratingSpeed: 3,
    ratingHandling: 2,
    ratingArmor: 5,
    primaryColor: '#1D4ED8',
    secondaryColor: '#FACC15',
    previewImage: '/src/assets/images/gta_suv_topdown_1796249698404.jpg',
  },
};

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  facile: {
    id: 'facile',
    name: 'Facile',
    description: 'Trafic modéré, carburant généreux',
    trafficMultiplier: 0.78,
    obstacleMultiplier: 0.75,
    fuelDrainMultiplier: 0.78,
    timeMultiplier: 1.15,
    scoreMultiplier: 0.9,
  },
  normal: {
    id: 'normal',
    name: 'Normal',
    description: 'Rythme arcade équilibré',
    trafficMultiplier: 1.0,
    obstacleMultiplier: 1.0,
    fuelDrainMultiplier: 1.0,
    timeMultiplier: 1.0,
    scoreMultiplier: 1.0,
  },
  difficile: {
    id: 'difficile',
    name: 'Difficile',
    description: 'Circulation intense, bonus x1.4',
    trafficMultiplier: 1.32,
    obstacleMultiplier: 1.3,
    fuelDrainMultiplier: 1.2,
    timeMultiplier: 0.9,
    scoreMultiplier: 1.4,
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
    // Ignore storage quota errors
  }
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
