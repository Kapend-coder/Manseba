export type SpriteKey =
  | 'taxi'
  | 'moto'
  | 'suv'
  | 'truck'
  | 'hiace'
  | 'building'
  | 'vendeuse';

export interface ProcessedSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  rotationRad: number;
}

const SPRITE_SOURCES: Record<SpriteKey, { url: string; rotationRad: number }> = {
  taxi: {
    url: '/src/assets/images/congo_taxi_lushi_1796291421959.jpg',
    rotationRad: 0,
  },
  moto: {
    url: '/src/assets/images/congo_moto_wewa_1796291423166.jpg',
    rotationRad: 0,
  },
  suv: {
    url: '/src/assets/images/gta_suv_topdown_1796249698404.jpg',
    rotationRad: Math.PI,
  },
  truck: {
    url: '/src/assets/images/gta_truck_topdown_1796249698748.jpg',
    rotationRad: 0,
  },
  hiace: {
    url: '/src/assets/images/congo_hiace_bus_1796291423612.jpg',
    rotationRad: Math.PI,
  },
  building: {
    url: '/src/assets/images/gta_building_urban_1796249698701.jpg',
    rotationRad: 0,
  },
  vendeuse: {
    url: '/src/assets/images/congo_vendeuse_1796291424758.jpg',
    rotationRad: 0,
  },
};

export const HERO_RACE_BANNER_URL = '/src/assets/images/gta_hero_race_1796249699550.jpg';

const spriteCache: Partial<Record<SpriteKey, ProcessedSprite>> = {};
let loadStarted = false;

function chromaKeyAndCrop(
  img: HTMLImageElement,
  rotationRad: number
): ProcessedSprite {
  const work = document.createElement('canvas');
  work.width = img.naturalWidth || 512;
  work.height = img.naturalHeight || 512;
  const ctx = work.getContext('2d');
  if (!ctx) {
    return { canvas: work, width: work.width, height: work.height, rotationRad };
  }

  ctx.drawImage(img, 0, 0, work.width, work.height);
  const imgData = ctx.getImageData(0, 0, work.width, work.height);
  const data = imgData.data;

  let minX = work.width;
  let minY = work.height;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < work.height; y++) {
    for (let x = 0; x < work.width; x++) {
      const i = (y * work.width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      const magentaScore = Math.min(r, b) - g;
      if (r > 135 && b > 135 && magentaScore > 48) {
        data[i + 3] = 0;
      } else if (r > 120 && b > 120 && magentaScore > 22) {
        const alphaFactor = Math.max(0, Math.min(1, 1 - (magentaScore - 22) / 26));
        data[i + 3] = Math.round(data[i + 3] * alphaFactor);
        data[i] = Math.min(r, g + 25);
        data[i + 2] = Math.min(b, g + 25);
      }

      if (data[i + 3] > 24) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    return { canvas: work, width: work.width, height: work.height, rotationRad };
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const cropped = document.createElement('canvas');
  cropped.width = cropW;
  cropped.height = cropH;
  const cCtx = cropped.getContext('2d');
  if (cCtx) {
    cCtx.drawImage(work, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
  }

  return {
    canvas: cropped,
    width: cropW,
    height: cropH,
    rotationRad,
  };
}

export function preloadGameSprites(): void {
  if (loadStarted || typeof window === 'undefined') return;
  loadStarted = true;

  (Object.keys(SPRITE_SOURCES) as SpriteKey[]).forEach((key) => {
    const spec = SPRITE_SOURCES[key];
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        spriteCache[key] = chromaKeyAndCrop(img, spec.rotationRad);
      } catch {
        // Fallback to procedural drawing
      }
    };
    img.src = spec.url;
  });
}

export function getGameSprite(key: SpriteKey): ProcessedSprite | null {
  return spriteCache[key] ?? null;
}
