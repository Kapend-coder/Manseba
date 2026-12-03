import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ARENA_WIDTH, ROAD_LEFT, ROAD_RIGHT } from './constants';
import { GameSimulation } from './engine';
import {
  AnimatedActorUserData,
  buildHiace3D,
  buildMedianBlock3D,
  buildMiningTruck3D,
  buildMotoWewa3D,
  buildObstacle3D,
  buildPickup3D,
  buildScenery3D,
  buildSuv3D,
  buildTaxiOrSedan3D,
  buildTroublemaker3D,
  buildVendor3D,
} from './models3d';
import { ProceduralTextureSet, createProceduralTextureSet } from './textures3d';
import { CameraMode, RoadEntity, RouteId, SceneryProp, VehicleId } from './types';

const X_SCALE = 0.042; // Maps 328 road px -> ~13.78 meters
const Z_SCALE = 0.125; // Maps vertical simulation delta -> meters

const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(0, 1.2, -16);

export function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function toWorldX(simX: number): number {
  return (simX - ARENA_WIDTH * 0.5) * X_SCALE;
}

export function toWorldZ(simY: number, playerY: number): number {
  return -(playerY - simY) * Z_SCALE;
}

function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}

export class KatangaScene3D {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly isSoftwareGl: boolean;

  private textures: ProceduralTextureSet;
  private routeId: RouteId;
  private vehicleId: VehicleId;
  private playerName: string;
  private playerMesh: THREE.Group;
  private entityMeshes = new Map<number, THREE.Group>();
  private sceneryMeshes = new Map<number, THREE.Group>();
  private particlePool: THREE.Mesh[] = [];
  private particleGroup = new THREE.Group();
  private envRT: THREE.WebGLRenderTarget;
  private wheelSpin = 0;
  private roadMeters = 0;
  private contextLost = false;
  private container: HTMLElement;

  constructor(
    container: HTMLElement,
    routeId: RouteId,
    vehicleId: VehicleId,
    playerName: string
  ) {
    this.container = container;
    this.routeId = routeId;
    this.vehicleId = vehicleId;
    this.playerName = playerName;
    this.isSoftwareGl = detectSoftwareWebGL();

    const isKolwezi = routeId === 'kolwezi';
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(320, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';

    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene = new THREE.Scene();
    const horizonHex = isKolwezi ? 0x6b3a24 : 0x3b4d63;
    this.scene.background = new THREE.Color(horizonHex);
    this.scene.fog = new THREE.FogExp2(horizonHex, 0.0085);

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.15, 280);
    this.camera.position.set(0, 3.4, 6.2);
    this.camera.lookAt(_currentLookAt);

    // Studio & Outdoor Reflections (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextureSet(maxAniso, isKolwezi);

    this.setupLighting(isKolwezi);
    this.setupWorldGround(isKolwezi);

    this.playerMesh = this.createPlayerMesh(vehicleId, playerName);
    this.scene.add(this.playerMesh);

    this.scene.add(this.particleGroup);
    this.initParticlePool();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
  };

  private setupLighting(isKolwezi: boolean): void {
    // Cool sky / warm Katanga earth fill
    const hemi = new THREE.HemisphereLight(
      isKolwezi ? 0xfdba74 : 0x93c5fd,
      isKolwezi ? 0x7c2d12 : 0x451a03,
      0.85
    );
    hemi.position.set(0, 40, 0);
    this.scene.add(hemi);

    // Warm golden-hour sun key light
    const sun = new THREE.DirectionalLight(isKolwezi ? 0xffd19c : 0xfff1d0, 2.1);
    sun.position.set(22, 34, 14);
    sun.target.position.set(0, 0, -28);
    this.scene.add(sun.target);

    if (!this.isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 140;
      const d = 34;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
    }
    this.scene.add(sun);

    // Subtle cool rim light from ahead for car body silhouette contrast
    const rim = new THREE.DirectionalLight(0xbae6fd, 0.65);
    rim.position.set(-18, 14, -55);
    this.scene.add(rim);

    // Distant warm Katanga sunset sun disc on the horizon
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 24),
      new THREE.MeshBasicMaterial({
        color: isKolwezi ? 0xfb923c : 0xfde047,
        fog: false,
        transparent: true,
        opacity: 0.72,
      })
    );
    sunDisc.position.set(-28, 22, -210);
    this.scene.add(sunDisc);
  }

  private setupWorldGround(isKolwezi: boolean): void {
    const roadWidthM = (ROAD_RIGHT - ROAD_LEFT) * X_SCALE + 0.5;
    const roadLengthM = 250;

    // 1. Extending Katanga laterite terrain beyond playable road (y = -0.04)
    const earthGeo = new THREE.PlaneGeometry(180, roadLengthM);
    earthGeo.rotateX(-Math.PI / 2);
    const earthMat = new THREE.MeshStandardMaterial({
      map: this.textures.lateriteMap,
      roughness: 0.94,
      metalness: 0.02,
    });
    const earth = new THREE.Mesh(earthGeo, earthMat);
    earth.position.set(0, -0.04, -roadLengthM * 0.38);
    earth.receiveShadow = true;
    this.scene.add(earth);

    // 2. Concrete sidewalks flanking the 4-lane avenue (y = 0.03)
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: isKolwezi ? 0x64748b : 0x475569,
      roughness: 0.88,
      metalness: 0.04,
    });
    const swWidth = 4.6;
    const swGeo = new THREE.BoxGeometry(swWidth, 0.14, roadLengthM);
    const leftSidewalk = new THREE.Mesh(swGeo, sidewalkMat);
    leftSidewalk.position.set(-roadWidthM * 0.5 - swWidth * 0.5, 0.03, -roadLengthM * 0.38);
    leftSidewalk.receiveShadow = true;
    this.scene.add(leftSidewalk);

    const rightSidewalk = new THREE.Mesh(swGeo, sidewalkMat);
    rightSidewalk.position.set(roadWidthM * 0.5 + swWidth * 0.5, 0.03, -roadLengthM * 0.38);
    rightSidewalk.receiveShadow = true;
    this.scene.add(rightSidewalk);

    // 3. Asphalt 4-lane road (y = 0.0)
    const roadGeo = new THREE.PlaneGeometry(roadWidthM, roadLengthM);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphaltMap,
      bumpMap: this.textures.asphaltBump,
      bumpScale: 0.04,
      roughness: 0.78,
      metalness: 0.06,
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.position.set(0, 0.0, -roadLengthM * 0.38);
    road.receiveShadow = true;
    this.scene.add(road);
  }

  private createPlayerMesh(vehicleId: VehicleId, pilotName: string): THREE.Group {
    if (vehicleId === 'moto') {
      return buildMotoWewa3D(this.textures.contactShadowMap, true, pilotName);
    }
    if (vehicleId === 'suv') {
      return buildSuv3D(this.textures.contactShadowMap, true);
    }
    return buildTaxiOrSedan3D(this.textures.contactShadowMap, '#FACC15', true, true);
  }

  private initParticlePool(): void {
    const geo = new THREE.SphereGeometry(0.16, 6, 6);
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.particleGroup.add(mesh);
      this.particlePool.push(mesh);
    }
  }

  public resize(): void {
    const width = Math.max(320, this.container.clientWidth);
    const height = Math.max(320, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private getOrCreateEntityMesh(e: RoadEntity): THREE.Group {
    let mesh = this.entityMeshes.get(e.id);
    if (mesh) return mesh;

    const isKolwezi = this.routeId === 'kolwezi';

    switch (e.kind) {
      case 'traffic_moto':
        mesh = buildMotoWewa3D(this.textures.contactShadowMap, false);
        break;
      case 'traffic_hiace':
        mesh = buildHiace3D(this.textures.contactShadowMap);
        break;
      case 'traffic_truck':
        mesh = buildMiningTruck3D(this.textures.contactShadowMap);
        break;
      case 'traffic_sedan': {
        const color = e.color ?? '#FACC15';
        const upper = color.toUpperCase();
        const isTaxi = upper === '#FACC15' || upper === '#1D4ED8';
        mesh = buildTaxiOrSedan3D(this.textures.contactShadowMap, color, isTaxi, false);
        break;
      }
      case 'vendor':
        mesh = buildVendor3D(this.textures.contactShadowMap, e.variant ?? 0);
        break;
      case 'troublemaker':
        mesh = buildTroublemaker3D(this.textures.contactShadowMap, isKolwezi);
        break;
      case 'pothole':
      case 'roadwork':
      case 'roundabout':
        mesh = buildObstacle3D(e.kind);
        break;
      case 'median_block':
        mesh = buildMedianBlock3D(this.textures.concreteBarrierMap);
        break;
      case 'fuel':
      case 'coin':
        mesh = buildPickup3D(e.kind);
        break;
    }

    this.scene.add(mesh);
    this.entityMeshes.set(e.id, mesh);
    return mesh;
  }

  private getOrCreateSceneryMesh(prop: SceneryProp): THREE.Group {
    let mesh = this.sceneryMeshes.get(prop.id);
    if (mesh) return mesh;

    mesh = buildScenery3D(
      prop.kind,
      prop.side,
      prop.color,
      prop.scale,
      prop.variant ?? 0,
      this.textures,
      this.routeId === 'kolwezi',
      prop.text
    );
    this.scene.add(mesh);
    this.sceneryMeshes.set(prop.id, mesh);
    return mesh;
  }

  public syncAndRender(sim: GameSimulation, dt: number): void {
    if (this.contextLost) return;

    const safeDt = Math.min(dt, 0.05);

    // Rebuild player/world if vehicle or playerName changed
    if (sim.vehicleId !== this.vehicleId || sim.playerName !== this.playerName) {
      this.scene.remove(this.playerMesh);
      disposeObject3D(this.playerMesh);
      this.vehicleId = sim.vehicleId;
      this.playerName = sim.playerName;
      this.playerMesh = this.createPlayerMesh(sim.vehicleId, sim.playerName);
      this.scene.add(this.playerMesh);
    }

    // Scroll road & laterite UV textures locked cleanly to ground speed (roadLengthM = 250)
    const groundMetersDelta = sim.speedKmh * 3.1 * Z_SCALE * safeDt;
    this.roadMeters += groundMetersDelta;
    this.textures.asphaltMap.offset.y = -(this.roadMeters / (250 / 9)) % 1;
    this.textures.asphaltBump.offset.y = -(this.roadMeters / (250 / 16)) % 1;
    this.textures.lateriteMap.offset.y = -(this.roadMeters / (250 / 18)) % 1;

    // Spin wheels proportionally to ground meters traveled (r ≈ 0.36m)
    this.wheelSpin += groundMetersDelta / 0.36;

    // Update Player 3D transform & blink on invulnerability
    const px = toWorldX(sim.playerX);
    this.playerMesh.position.set(px, 0, 0);
    const invulnBlink = sim.invulnTimer > 0 && Math.floor(sim.invulnTimer * 14) % 2 === 1;
    this.playerMesh.visible = !invulnBlink;

    const pData = this.playerMesh.userData as AnimatedActorUserData;
    if (pData.leanPivot) {
      const leanAngle = sim.vehicleId === 'moto' ? -sim.playerTilt * 1.45 : -sim.playerTilt * 0.35;
      pData.leanPivot.rotation.z = leanAngle;
      pData.leanPivot.rotation.y = -sim.playerTilt * 0.65;
    }
    if (pData.wheels) {
      pData.wheels.forEach((w) => {
        w.rotation.x = -this.wheelSpin;
      });
    }
    if (pData.sirenBeacon) {
      const active = sim.sirenActiveSec > 0;
      pData.sirenBeacon.visible = active;
      if (active) {
        const pulse = 1 + Math.sin(sim.elapsedSec * 18) * 0.22;
        pData.sirenBeacon.scale.setScalar(pulse);
        const mat = pData.sirenBeacon.material as THREE.MeshBasicMaterial;
        mat.color.setHex(Math.floor(sim.elapsedSec * 12) % 2 === 0 ? 0x38bdf8 : 0xfacc15);
      }
    }

    // Sync Road Entities
    const activeEntityIds = new Set<number>();
    for (const e of sim.entities) {
      activeEntityIds.add(e.id);
      const mesh = this.getOrCreateEntityMesh(e);
      const wx = toWorldX(e.x);
      const wz = toWorldZ(e.y, sim.playerY);
      mesh.position.set(wx, 0, wz);

      const udata = mesh.userData as AnimatedActorUserData;
      if (udata.wheels) {
        udata.wheels.forEach((w) => {
          w.rotation.x = -(this.wheelSpin * (e.speedKmh / Math.max(40, sim.speedKmh)));
        });
      }
      if (e.kind === 'vendor' && udata.leftLeg && udata.rightLeg) {
        const walk = Math.sin(sim.elapsedSec * 9 + e.id);
        udata.leftLeg.rotation.x = walk * 0.45;
        udata.rightLeg.rotation.x = -walk * 0.45;
        mesh.rotation.y = (e.vx ?? 1) >= 0 ? -Math.PI / 2 : Math.PI / 2;
      } else if (e.kind === 'troublemaker') {
        if (udata.leftLeg && udata.rightLeg) {
          const rush = Math.sin(sim.elapsedSec * (e.scattered ? 18 : 8) + e.id);
          udata.leftLeg.rotation.x = rush * 0.55;
          udata.rightLeg.rotation.x = -rush * 0.55;
        }
        if (udata.warningRing) {
          udata.warningRing.visible = !e.scattered;
          const s = 1 + Math.sin(sim.elapsedSec * 7) * 0.1;
          udata.warningRing.scale.setScalar(s);
        }
        if (e.scattered) {
          mesh.rotation.y = (e.vx ?? 1) >= 0 ? -Math.PI / 2 : Math.PI / 2;
        } else {
          mesh.rotation.y = Math.sin(sim.elapsedSec * 3 + e.id) * 0.25;
        }
      } else if ((e.kind === 'fuel' || e.kind === 'coin') && udata.spinTarget) {
        udata.spinTarget.rotation.y = sim.elapsedSec * 3.2 + e.id;
        udata.spinTarget.position.y = Math.sin(sim.elapsedSec * 4.5 + e.id) * 0.14;
      }
    }

    for (const [id, mesh] of this.entityMeshes.entries()) {
      if (!activeEntityIds.has(id)) {
        this.scene.remove(mesh);
        disposeObject3D(mesh);
        this.entityMeshes.delete(id);
      }
    }

    // Sync Scenery Props (buildings, stalls, palms, mine hills)
    const activeSceneryIds = new Set<number>();
    for (const prop of sim.scenery) {
      activeSceneryIds.add(prop.id);
      const mesh = this.getOrCreateSceneryMesh(prop);
      const wx = toWorldX(prop.x);
      const wz = toWorldZ(prop.y, sim.playerY);
      mesh.position.set(wx, 0, wz);
    }

    for (const [id, mesh] of this.sceneryMeshes.entries()) {
      if (!activeSceneryIds.has(id)) {
        this.scene.remove(mesh);
        disposeObject3D(mesh);
        this.sceneryMeshes.delete(id);
      }
    }

    // Sync 3D Impact & Pickup Particles
    for (let i = 0; i < this.particlePool.length; i++) {
      const pm = this.particlePool[i];
      if (i < sim.particles.length) {
        const p = sim.particles[i];
        pm.visible = true;
        pm.position.set(
          toWorldX(p.x),
          0.5 + (1 - p.life / p.maxLife) * 1.6,
          toWorldZ(p.y, sim.playerY)
        );
        const mat = pm.material as THREE.MeshBasicMaterial;
        mat.color.set(p.color);
        mat.opacity = Math.max(0, p.life / p.maxLife);
      } else {
        pm.visible = false;
      }
    }

    // Smooth GTA Camera Choreography
    this.updateCamera(sim, px, safeDt);

    this.renderer.render(this.scene, this.camera);
  }

  private updateCamera(sim: GameSimulation, playerWorldX: number, dt: number): void {
    const mode: CameraMode = sim.cameraMode;
    let shakeX = 0;
    let shakeY = 0;
    if (sim.shakeTimer > 0) {
      const mag = sim.shakeIntensity * 0.035;
      shakeX = (Math.random() - 0.5) * mag;
      shakeY = (Math.random() - 0.5) * mag;
    }

    let targetFov = 62;
    if (mode === 'hood') {
      const hoodY = sim.vehicleId === 'suv' ? 1.85 : sim.vehicleId === 'moto' ? 1.48 : 1.5;
      _targetCamPos.set(playerWorldX + shakeX, hoodY + shakeY, -0.55);
      _targetLookAt.set(playerWorldX * 0.9, 1.3, -32);
      targetFov = 72 + Math.max(0, (sim.speedKmh - 80) * 0.14);
    } else if (mode === 'aerial') {
      _targetCamPos.set(playerWorldX * 0.35 + shakeX, 19.5 + shakeY, 10.5);
      _targetLookAt.set(playerWorldX * 0.35, 0.4, -12);
      targetFov = 54;
    } else {
      // Classic GTA 3rd-person Chase Camera (framed closer & lower for Moto so bike + rider shine)
      const camH = sim.vehicleId === 'moto' ? 2.65 : 3.25;
      const camZ = sim.vehicleId === 'moto' ? 4.95 : 5.9;
      _targetCamPos.set(playerWorldX * 0.85 + shakeX, camH + shakeY, camZ);
      _targetLookAt.set(playerWorldX * 0.65, 1.15, -18);
      targetFov = 58 + Math.max(0, (sim.speedKmh - 50) * 0.14);
    }

    const dampFactor = 1 - Math.exp(-8.5 * Math.max(0.001, dt));
    this.camera.position.lerp(_targetCamPos, dampFactor);
    _currentLookAt.lerp(_targetLookAt, dampFactor);
    this.camera.lookAt(_currentLookAt);

    if (mode === 'chase') {
      this.camera.rotation.z += -sim.playerTilt * 0.14;
    }

    const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, Math.max(0.001, dt));
    if (Math.abs(nextFov - this.camera.fov) > 0.05) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
  }

  public dispose(): void {
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    for (const mesh of this.entityMeshes.values()) {
      disposeObject3D(mesh);
    }
    this.entityMeshes.clear();

    for (const mesh of this.sceneryMeshes.values()) {
      disposeObject3D(mesh);
    }
    this.sceneryMeshes.clear();

    disposeObject3D(this.playerMesh);
    disposeObject3D(this.scene);

    this.textures.dispose();
    this.envRT.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
