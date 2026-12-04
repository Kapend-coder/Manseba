import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  lateriteMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  concreteBarrierMap: THREE.CanvasTexture;
  roofTinMap: THREE.CanvasTexture;
  parpaingMap: THREE.CanvasTexture;
  facadeMaps: THREE.CanvasTexture[];
  billboardMaps: THREE.CanvasTexture[];
  getSignTexture: (label: string, isKolwezi: boolean) => THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextureSet(
  maxAnisotropy: number,
  isKolwezi: boolean
): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Asphalt Road Texture (4 lanes + yellow edges + subtle aggregate & laterite dust)
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rctx = roadCanvas.getContext('2d')!;

  rctx.fillStyle = isKolwezi ? '#24272e' : '#1f242d';
  rctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4; i++) {
    const lx = i * 128;
    const grad = rctx.createLinearGradient(lx, 0, lx + 128, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0.06)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.02)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.08)');
    grad.addColorStop(0.72, 'rgba(255,255,255,0.02)');
    grad.addColorStop(1, 'rgba(0,0,0,0.06)');
    rctx.fillStyle = grad;
    rctx.fillRect(lx, 0, 128, 512);
  }

  for (let i = 0; i < 6500; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    const v = 28 + Math.floor(Math.random() * 34);
    rctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    rctx.fillRect(gx, gy, 2, 2);
  }

  // Laterite shoulder dust edges
  const dustLeft = rctx.createLinearGradient(0, 0, 42, 0);
  dustLeft.addColorStop(0, isKolwezi ? 'rgba(180, 83, 9, 0.55)' : 'rgba(146, 64, 14, 0.28)');
  dustLeft.addColorStop(1, 'rgba(0,0,0,0)');
  rctx.fillStyle = dustLeft;
  rctx.fillRect(0, 0, 42, 512);

  const dustRight = rctx.createLinearGradient(470, 0, 512, 0);
  dustRight.addColorStop(0, 'rgba(0,0,0,0)');
  dustRight.addColorStop(1, isKolwezi ? 'rgba(180, 83, 9, 0.55)' : 'rgba(146, 64, 14, 0.28)');
  rctx.fillStyle = dustRight;
  rctx.fillRect(470, 0, 42, 512);

  // Outer yellow boundary lines
  rctx.fillStyle = '#FACC15';
  rctx.fillRect(10, 0, 7, 512);
  rctx.fillRect(495, 0, 7, 512);

  // Dashed white lane dividers (lanes 0|1 and 2|3)
  rctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
  for (let y = 16; y < 512; y += 128) {
    rctx.fillRect(126, y, 5, 68);
    rctx.fillRect(382, y, 5, 68);
  }
  // Center median corridor stripe beneath concrete blocks
  rctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
  rctx.fillRect(247, 0, 3, 512);
  rctx.fillRect(262, 0, 3, 512);

  const asphaltMap = new THREE.CanvasTexture(roadCanvas);
  asphaltMap.colorSpace = THREE.SRGBColorSpace;
  asphaltMap.wrapS = THREE.ClampToEdgeWrapping;
  asphaltMap.wrapT = THREE.RepeatWrapping;
  asphaltMap.repeat.set(1, 9);
  asphaltMap.anisotropy = aniso;

  // 2. Asphalt Bump Map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const shade = 95 + Math.floor(Math.random() * 65);
    bctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    bctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphaltBump = new THREE.CanvasTexture(bumpCanvas);
  asphaltBump.wrapS = THREE.RepeatWrapping;
  asphaltBump.wrapT = THREE.RepeatWrapping;
  asphaltBump.repeat.set(2, 16);

  // 3. Katanga Laterite / Earth Shoulder Texture
  const latCanvas = document.createElement('canvas');
  latCanvas.width = 256;
  latCanvas.height = 256;
  const lctx = latCanvas.getContext('2d')!;
  lctx.fillStyle = isKolwezi ? '#8a411c' : '#6e4526';
  lctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const r = (isKolwezi ? 140 : 112) + Math.floor(Math.random() * 40);
    const g = (isKolwezi ? 62 : 66) + Math.floor(Math.random() * 25);
    const b = 28 + Math.floor(Math.random() * 18);
    lctx.fillStyle = `rgb(${r},${g},${b})`;
    lctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const lateriteMap = new THREE.CanvasTexture(latCanvas);
  lateriteMap.colorSpace = THREE.SRGBColorSpace;
  lateriteMap.wrapS = THREE.RepeatWrapping;
  lateriteMap.wrapT = THREE.RepeatWrapping;
  lateriteMap.repeat.set(6, 18);
  lateriteMap.anisotropy = aniso;

  // 4. Radial Contact Shadow Texture
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const sctx = shCanvas.getContext('2d')!;
  const shGrad = sctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.75)');
  shGrad.addColorStop(0.65, 'rgba(0,0,0,0.35)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = shGrad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;

  // 5. Concrete Jersey Barrier Texture (Séparateur en bloc ciment)
  const cbCanvas = document.createElement('canvas');
  cbCanvas.width = 256;
  cbCanvas.height = 128;
  const cbctx = cbCanvas.getContext('2d')!;
  cbctx.fillStyle = '#94a3b8';
  cbctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 2400; i++) {
    const shade = 120 + Math.floor(Math.random() * 55);
    cbctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 6})`;
    cbctx.fillRect(Math.random() * 256, Math.random() * 128, 2, 2);
  }
  // Dust at base of concrete block
  const baseDust = cbctx.createLinearGradient(0, 88, 0, 128);
  baseDust.addColorStop(0, 'rgba(120, 53, 15, 0)');
  baseDust.addColorStop(1, 'rgba(120, 53, 15, 0.42)');
  cbctx.fillStyle = baseDust;
  cbctx.fillRect(0, 88, 256, 40);
  // Alternating yellow / white hazard paint bands on concrete divider
  cbctx.fillStyle = '#FACC15';
  cbctx.fillRect(0, 0, 72, 34);
  cbctx.fillRect(184, 0, 72, 34);
  cbctx.fillStyle = '#F8FAFC';
  cbctx.fillRect(72, 0, 112, 28);

  const concreteBarrierMap = new THREE.CanvasTexture(cbCanvas);
  concreteBarrierMap.colorSpace = THREE.SRGBColorSpace;
  concreteBarrierMap.anisotropy = aniso;

  // 6. Corrugated Tin Roof Texture (Tôle ondulée)
  const tinCanvas = document.createElement('canvas');
  tinCanvas.width = 256;
  tinCanvas.height = 256;
  const tctx = tinCanvas.getContext('2d')!;
  tctx.fillStyle = '#94a3b8';
  tctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 12) {
    tctx.fillStyle = '#cbd5e1';
    tctx.fillRect(x, 0, 5, 256);
    tctx.fillStyle = '#64748b';
    tctx.fillRect(x + 5, 0, 7, 256);
  }
  // Subtle rust patches
  for (let i = 0; i < 40; i++) {
    tctx.fillStyle = 'rgba(154, 52, 18, 0.18)';
    tctx.fillRect(Math.random() * 230, Math.random() * 230, 22, 14);
  }
  const roofTinMap = new THREE.CanvasTexture(tinCanvas);
  roofTinMap.colorSpace = THREE.SRGBColorSpace;
  roofTinMap.wrapS = THREE.RepeatWrapping;
  roofTinMap.wrapT = THREE.RepeatWrapping;
  roofTinMap.repeat.set(2, 2);
  roofTinMap.anisotropy = aniso;

  // 7. Parpaing / Concrete Block Wall Texture
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 256;
  pCanvas.height = 256;
  const pctx = pCanvas.getContext('2d')!;
  pctx.fillStyle = '#cbd5e1';
  pctx.fillRect(0, 0, 256, 256);
  pctx.strokeStyle = '#94a3b8';
  pctx.lineWidth = 3;
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    pctx.beginPath();
    pctx.moveTo(0, y);
    pctx.lineTo(256, y);
    pctx.stroke();
    const offset = row % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 256; x += 64) {
      pctx.beginPath();
      pctx.moveTo(x, y);
      pctx.lineTo(x, y + 32);
      pctx.stroke();
    }
  }
  const parpaingMap = new THREE.CanvasTexture(pCanvas);
  parpaingMap.colorSpace = THREE.SRGBColorSpace;
  parpaingMap.wrapS = THREE.RepeatWrapping;
  parpaingMap.wrapT = THREE.RepeatWrapping;
  parpaingMap.repeat.set(2, 1);
  parpaingMap.anisotropy = aniso;

  // 8. Realistic Katanga Building Facade Textures (6 local commercial & residential variants)
  const facadeSpecs = isKolwezi
    ? [
        { wall: '#e2cba8', trim: '#7c2d12', label: 'DÉPÔT MANIKA', signBg: '#1d4ed8', signFg: '#facc15' },
        { wall: '#cbd5e1', trim: '#1e293b', label: 'AIRTEL MONEY', signBg: '#dc2626', signFg: '#ffffff' },
        { wall: '#d6b89c', trim: '#9a3412', label: 'QUINCAILLERIE', signBg: '#b45309', signFg: '#ffffff' },
        { wall: '#e2e8f0', trim: '#334155', label: 'PHARMACIE LUALABA', signBg: '#15803d', signFg: '#ffffff' },
        { wall: '#fde68a', trim: '#1e3a8a', label: 'RAWBANK / AGENCE', signBg: '#1e3a8a', signFg: '#facc15' },
        { wall: '#d8cbb8', trim: '#475569', label: 'ALIMENTATION DILALA', signBg: '#047857', signFg: '#ffffff' },
      ]
    : [
        { wall: '#e5d5bc', trim: '#334155', label: 'GALERIE LUMUMBA', signBg: '#1d4ed8', signFg: '#facc15' },
        { wall: '#cbd5e1', trim: '#1e293b', label: 'M-PESA · VODACOM', signBg: '#dc2626', signFg: '#ffffff' },
        { wall: '#e2d4c0', trim: '#7c2d12', label: 'PHARMACIE KENYA', signBg: '#15803d', signFg: '#ffffff' },
        { wall: '#cbd5e1', trim: '#0f172a', label: 'QUINCAILLERIE LUSHI', signBg: '#ea580c', signFg: '#ffffff' },
        { wall: '#fef08a', trim: '#1e3a8a', label: 'DÉPÔT SIMBA / BRASIMBA', signBg: '#1e3a8a', signFg: '#facc15' },
        { wall: '#d6ccc2', trim: '#475569', label: 'BOUTIQUE BEL-AIR', signBg: '#0284c7', signFg: '#ffffff' },
      ];

  const facadeMaps = facadeSpecs.map((spec) => {
    const fCanvas = document.createElement('canvas');
    fCanvas.width = 256;
    fCanvas.height = 512;
    const fctx = fCanvas.getContext('2d')!;

    fctx.fillStyle = spec.wall;
    fctx.fillRect(0, 0, 256, 512);

    // Plaster / tropical weathering streaks
    for (let i = 0; i < 1100; i++) {
      fctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.045)';
      fctx.fillRect(Math.random() * 256, Math.random() * 512, 4, 4);
    }

    // Horizontal concrete slab ledges + balcony railings
    for (let y = 94; y < 400; y += 102) {
      fctx.fillStyle = spec.trim;
      fctx.fillRect(0, y, 256, 10);
      // Metal balcony bars
      fctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      for (let rx = 14; rx < 246; rx += 14) {
        fctx.fillRect(rx, y - 16, 2, 16);
      }
      fctx.fillRect(10, y - 16, 236, 3);
    }

    // Windows with shutters & AC boxes
    for (let row = 0; row < 4; row++) {
      const wy = 22 + row * 102;
      for (let col = 0; col < 3; col++) {
        const wx = 18 + col * 78;
        fctx.fillStyle = '#1e293b';
        fctx.fillRect(wx, wy, 56, 56);

        const lit = (row + col) % 3 === 0;
        const wGrad = fctx.createLinearGradient(wx, wy, wx + 56, wy + 56);
        if (lit) {
          wGrad.addColorStop(0, '#fef08a');
          wGrad.addColorStop(1, '#d97706');
        } else {
          wGrad.addColorStop(0, '#64748b');
          wGrad.addColorStop(1, '#0f172a');
        }
        fctx.fillStyle = wGrad;
        fctx.fillRect(wx + 4, wy + 4, 48, 48);

        fctx.fillStyle = '#1e293b';
        fctx.fillRect(wx + 27, wy + 4, 3, 48);
        fctx.fillRect(wx + 4, wy + 27, 48, 3);

        // Occasional AC condenser unit under window
        if ((row + col) % 4 === 1) {
          fctx.fillStyle = '#e2e8f0';
          fctx.fillRect(wx + 32, wy + 58, 22, 13);
          fctx.fillStyle = '#475569';
          fctx.fillRect(wx + 35, wy + 60, 10, 9);
        }
      }
    }

    // Ground floor commercial signage band & corrugated metal shutters
    fctx.fillStyle = spec.signBg;
    fctx.fillRect(6, 404, 244, 38);
    fctx.fillStyle = spec.signFg;
    fctx.font = 'bold 17px sans-serif';
    fctx.textAlign = 'center';
    fctx.fillText(spec.label, 128, 429, 230);

    // Storefront gallery columns & metal shutter doors
    fctx.fillStyle = '#1e293b';
    fctx.fillRect(12, 446, 232, 66);
    // Rolling steel shutter texture
    fctx.fillStyle = '#475569';
    fctx.fillRect(20, 452, 98, 56);
    fctx.fillStyle = '#fde68a';
    fctx.fillRect(132, 454, 102, 54);
    fctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    for (let sy = 458; sy < 508; sy += 6) {
      fctx.fillRect(20, sy, 98, 2);
    }

    const tex = new THREE.CanvasTexture(fCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    return tex;
  });

  // 9. Panneaux Publicitaires (Billboards — high-contrast 1024x512 for razor-sharp readability)
  const billboardSpecs = isKolwezi
    ? [
        { bg: '#13213C', accent: '#FACC15', title: 'FAMILLE KALEND NGUZ', sub: 'RÉSIDENCE · JEAN-CLAUDE', tag: 'ROUTE DE KOLWEZI · LUALABA' },
        { bg: '#064E3B', accent: '#4ADE80', title: 'PHARMACIE JOËL', sub: 'MUKATSHILAND · 24H/24', tag: 'SANTÉ & PRODUITS MÉDICAUX' },
        { bg: '#1E1B4B', accent: '#F59E0B', title: 'FABRICE MUZANG', sub: "BOUTIQUE D'HABILLEMENT", tag: 'MODE · PRÊT-À-PORTER · STYLE' },
        { bg: '#0C2444', accent: '#38BDF8', title: 'ATELIER MUJING IRUNG', sub: 'ÉLECTROMÉCANICIEN PRO', tag: 'ÉLECTRICITÉ & MÉCANIQUE' },
        { bg: '#1D4ED8', accent: '#FACC15', title: 'SMART SOLUTION', sub: 'KOLWEZI · APPS & SITES WEB', tag: '+243 977 811 446' },
        { bg: '#DC2626', accent: '#FFFFFF', title: 'AIRTEL MONEY', sub: 'ENVOI & RETRAIT INSTANTANÉ', tag: 'PARTOUT AU LUALABA' },
      ]
    : [
        { bg: '#064E3B', accent: '#4ADE80', title: 'PHARMACIE JOËL', sub: 'MUKATSHILAND · 24H/24', tag: 'SANTÉ & PRODUITS MÉDICAUX' },
        { bg: '#1E1B4B', accent: '#F59E0B', title: 'FABRICE MUZANG', sub: "BOUTIQUE D'HABILLEMENT", tag: 'MODE · PRÊT-À-PORTER · STYLE' },
        { bg: '#0C2444', accent: '#38BDF8', title: 'ATELIER MUJING IRUNG', sub: 'ÉLECTROMÉCANICIEN PRO', tag: 'ÉLECTRICITÉ & MÉCANIQUE' },
        { bg: '#1D4ED8', accent: '#FACC15', title: 'SMART SOLUTION', sub: 'SOLUTIONS LOGICIELS · RDC', tag: '100% HORS-LIGNE' },
        { bg: '#DC2626', accent: '#FEF08A', title: 'M-PESA · VODACOM', sub: 'PAIEMENT RAPIDE EN VILLE', tag: 'LUBUMBASHI CENTRE' },
        { bg: '#EA580C', accent: '#FFFFFF', title: 'ORANGE 4G+ LUSHI', sub: 'RÉSEAU ULTRA RAPIDE', tag: 'AV. LUMUMBA & KENYA' },
      ];

  const billboardMaps = billboardSpecs.map((bb) => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = bb.bg;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle top sheen
    const sheen = ctx.createLinearGradient(0, 0, 0, 360);
    sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 1024, 360);

    // Bold bottom accent banner
    ctx.fillStyle = bb.accent;
    ctx.beginPath();
    ctx.moveTo(0, 396);
    ctx.lineTo(1024, 360);
    ctx.lineTo(1024, 512);
    ctx.lineTo(0, 512);
    ctx.closePath();
    ctx.fill();

    // Crisp outer frame border
    ctx.strokeStyle = bb.accent;
    ctx.lineWidth = 16;
    ctx.strokeRect(14, 14, 996, 484);

    // Title with dark drop shadow for instant readability at speed
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 84px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.fillText(bb.title, 512, 168, 920);

    // Subtitle
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#FEF9C3';
    ctx.font = '800 50px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.fillText(bb.sub, 512, 276, 920);

    // Bottom tag on bright accent bar
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#0B1120';
    ctx.font = '900 48px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.fillText(bb.tag, 512, 444, 920);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.max(4, aniso);
    tex.needsUpdate = true;
    return tex;
  });

  // 10. Cached Street Sign / Pancarte Textures (crisp 512x256)
  const signCache = new Map<string, THREE.CanvasTexture>();
  const getSignTexture = (label: string, kolweziMode: boolean): THREE.CanvasTexture => {
    const clean = (label || (kolweziMode ? 'BD MZEE KABILA' : 'AV. LUMUMBA')).toUpperCase().slice(0, 22);
    const cacheKey = `${kolweziMode ? 'KW' : 'LU'}:${clean}`;
    const existing = signCache.get(cacheKey);
    if (existing) return existing;

    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = kolweziMode ? '#047857' : '#065F46';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 12;
    ctx.strokeRect(12, 12, 488, 232);

    // Yellow DRC route badge top
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(32, 28, 160, 48);
    ctx.fillStyle = '#0F172A';
    ctx.font = '900 28px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(kolweziMode ? 'LUALABA' : 'LUSHI', 112, 52);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 48px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.fillText(clean, 256, 152, 448);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'bold 26px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.fillText('R.D. CONGO · KATANGA →', 256, 212);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.max(4, aniso);
    tex.needsUpdate = true;
    signCache.set(cacheKey, tex);
    return tex;
  };

  return {
    asphaltMap,
    asphaltBump,
    lateriteMap,
    contactShadowMap,
    concreteBarrierMap,
    roofTinMap,
    parpaingMap,
    facadeMaps,
    billboardMaps,
    getSignTexture,
    dispose: () => {
      asphaltMap.dispose();
      asphaltBump.dispose();
      lateriteMap.dispose();
      contactShadowMap.dispose();
      concreteBarrierMap.dispose();
      roofTinMap.dispose();
      parpaingMap.dispose();
      facadeMaps.forEach((m) => m.dispose());
      billboardMaps.forEach((m) => m.dispose());
      signCache.forEach((m) => m.dispose());
      signCache.clear();
    },
  };
}

export function createReflectiveVestTexture(
  pilotName: string,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // High-visibility neon yellow vest fabric
  ctx.fillStyle = '#EAB308';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle vest mesh grain
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }

  // Blue DRC shoulder/collar trim
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(0, 0, 256, 26);
  ctx.fillRect(0, 232, 256, 24);

  // Top & bottom silver high-visibility reflective strips
  const drawReflectiveBand = (y: number, h: number) => {
    const grad = ctx.createLinearGradient(0, y, 256, y);
    grad.addColorStop(0, '#CBD5E1');
    grad.addColorStop(0.25, '#FFFFFF');
    grad.addColorStop(0.5, '#E2E8F0');
    grad.addColorStop(0.75, '#FFFFFF');
    grad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 256, h);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (let x = 0; x < 256; x += 22) {
      ctx.fillRect(x, y + 3, 10, h - 6);
    }
  };

  drawReflectiveBand(42, 24);
  drawReflectiveBand(192, 26);

  // Vertical reflective suspenders on edges
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(14, 26, 16, 206);
  ctx.fillRect(226, 26, 16, 206);

  // Label above player name
  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WEWA · RDC', 128, 104);

  // Player Name printed in bold across the back of the reflective vest!
  const cleanName = (pilotName.trim() || 'WEWA').toUpperCase().slice(0, 14);
  const fontSize = cleanName.length > 10 ? 28 : cleanName.length > 7 ? 34 : 42;
  ctx.fillStyle = '#0F172A';
  ctx.font = `900 ${fontSize}px sans-serif`;
  ctx.fillText(cleanName, 128, 154, 184);

  // Thin blue DRC underline
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(46, 166, 164, 7);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

export function createCartoonFaceTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Warm rich brown cartoon skin tone
  ctx.fillStyle = '#7C4A2D';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle cheek shading
  const cheekGrad = ctx.createRadialGradient(128, 136, 20, 128, 136, 118);
  cheekGrad.addColorStop(0, 'rgba(217, 138, 92, 0.35)');
  cheekGrad.addColorStop(1, 'rgba(67, 36, 18, 0.45)');
  ctx.fillStyle = cheekGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Short dark curly hair / forehead edge
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 256, 56);
  for (let x = 24; x <= 232; x += 22) {
    ctx.beginPath();
    ctx.arc(x, 56, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive cartoon eyebrows
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(68, 92);
  ctx.quadraticCurveTo(88, 82, 108, 90);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(148, 90);
  ctx.quadraticCurveTo(168, 82, 188, 92);
  ctx.stroke();

  // Large expressive cartoon eyes
  [88, 168].forEach((ex) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(ex, 114, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#29150B';
    ctx.beginPath();
    ctx.arc(ex, 114, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(ex, 114, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 3, 110, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  // Warm nose shadow
  ctx.fillStyle = '#5C341E';
  ctx.beginPath();
  ctx.ellipse(128, 144, 14, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bright friendly cartoon smile
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(92, 170);
  ctx.quadraticCurveTo(128, 198, 164, 170);
  ctx.quadraticCurveTo(128, 178, 92, 170);
  ctx.fill();

  ctx.strokeStyle = '#3B1E10';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(90, 170);
  ctx.quadraticCurveTo(128, 199, 166, 170);
  ctx.stroke();

  // Helmet chin strap across jaw
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 214, 256, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}
