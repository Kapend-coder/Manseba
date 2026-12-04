import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ARENA_WIDTH, ROAD_LEFT, ROAD_RIGHT } from './constants';
import { GameSimulation } from './engine';
import {
  AnimatedActorUserData,
  buildMedianBlock3D,
  buildMiningTruck3D,
  buildObstacle3D,
  buildPickup3D,
  buildScenery3D,
  buildTroublemaker3D,
  buildVendor3D,
} from './models3d';
import {
  buildDetailedConvertible3D,
  buildDetailedHiace3D,
  buildDetailedHypercar3D,
  buildDetailedMotoWewa3D,
  buildDetailedSuperbike3D,
  buildDetailedSuv3D,
  buildDetailedTaxiOrSedan3D,
} from './vehicles3d';
import { ProceduralTextureSet, createProceduralTextureSet } from './textures3d';
import { CameraMode, RoadEntity, RouteId, SceneryProp, VehicleId, WeatherMode } from './types';

const X_SCALE = 0.042;
const Z_SCALE = 0.125;
const RAIN_COUNT = 380;

const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(0, 1.2, -16);
const _targetBgColor = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();
const _targetSunColor = new THREE.Color();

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
  private weather: WeatherMode;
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

  // Dynamic weather lighting & atmosphere handles
  private bgColor: THREE.Color;
  private fog: THREE.FogExp2;
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private headSpotLight!: THREE.SpotLight;
  private headlightBeams!: THREE.Group;
  private headlightBeamMat!: THREE.MeshBasicMaterial;
  private sunDisc!: THREE.Mesh;
  private moonDisc!: THREE.Mesh;
  private starsPoints!: THREE.Points;
  private roadMat!: THREE.MeshStandardMaterial;
  private sidewalkMat!: THREE.MeshStandardMaterial;
  private rainLines!: THREE.LineSegments;
  private rainPositions!: Float32Array;
  private rainMat!: THREE.LineBasicMaterial;
  private lightningTimer = 5.5;
  private lightningFlash = 0;
  private nightFactor = 0;
  private rainFactor = 0;

  constructor(
    container: HTMLElement,
    routeId: RouteId,
    vehicleId: VehicleId,
    playerName: string,
    initialWeather: WeatherMode = 'day'
  ) {
    this.container = container;
    this.routeId = routeId;
    this.vehicleId = vehicleId;
    this.playerName = playerName;
    this.weather = initialWeather;
    this.nightFactor = initialWeather === 'night' ? 1 : 0;
    this.rainFactor = initialWeather === 'rain' ? 1 : 0;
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
    this.renderer.toneMappingExposure = 1.15;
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
    const initialHex = this.getTargetHorizonHex(initialWeather, isKolwezi);
    this.bgColor = new THREE.Color(initialHex);
    this.scene.background = this.bgColor;
    this.fog = new THREE.FogExp2(initialHex, this.getTargetFogDensity(initialWeather));
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.15, 280);
    this.camera.position.set(0, 3.85, 7.35);
    this.camera.lookAt(_currentLookAt);

    // Procedural Studio / Outdoor Reflections (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextureSet(maxAniso, isKolwezi);

    this.setupLighting(isKolwezi);
    this.setupWorldGround(isKolwezi);
    this.setupWeatherEffects();

    this.playerMesh = this.createPlayerMesh(vehicleId, playerName);
    this.scene.add(this.playerMesh);

    this.scene.add(this.particleGroup);
    this.initParticlePool();

    // Apply initial weather immediately
    this.applyWeatherImmediate(initialWeather);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private getTargetHorizonHex(weather: WeatherMode, isKolwezi: boolean): number {
    if (weather === 'night') return isKolwezi ? 0x0b1020 : 0x070d1c;
    if (weather === 'rain') return isKolwezi ? 0x2c3542 : 0x243140;
    return isKolwezi ? 0x7c4328 : 0x3b6288;
  }

  private getTargetFogDensity(weather: WeatherMode): number {
    if (weather === 'night') return 0.0115;
    if (weather === 'rain') return 0.0145;
    return 0.0078;
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
  };

  private setupLighting(isKolwezi: boolean): void {
    this.hemiLight = new THREE.HemisphereLight(
      isKolwezi ? 0xfdba74 : 0x93c5fd,
      isKolwezi ? 0x7c2d12 : 0x451a03,
      0.92
    );
    this.hemiLight.position.set(0, 40, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(isKolwezi ? 0xffd19c : 0xfff3d6, 2.25);
    this.sunLight.position.set(22, 34, 14);
    this.sunLight.target.position.set(0, 0, -28);
    this.scene.add(this.sunLight.target);

    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.width = 1024;
      this.sunLight.shadow.mapSize.height = 1024;
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 140;
      const d = 34;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xbae6fd, 0.72);
    this.rimLight.position.set(-18, 14, -55);
    this.scene.add(this.rimLight);

    // Player forward headlight SpotLight (illuminates road & hazards at night and in rain)
    this.headSpotLight = new THREE.SpotLight(0xfff7d6, 0, 56, Math.PI / 4.2, 0.65, 1.1);
    this.headSpotLight.position.set(0, 1.0, -1.6);
    this.headSpotLight.target.position.set(0, 0.2, -26);
    this.scene.add(this.headSpotLight);
    this.scene.add(this.headSpotLight.target);

    // Visible additive ground headlight beam cones (always crisp on GPU & software WebGL)
    this.headlightBeams = new THREE.Group();
    const beamGeo = new THREE.PlaneGeometry(3.4, 22);
    beamGeo.rotateX(-Math.PI / 2);
    this.headlightBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const leftBeam = new THREE.Mesh(beamGeo, this.headlightBeamMat);
    leftBeam.position.set(-0.7, 0.055, -12.6);
    leftBeam.rotation.y = 0.06;
    this.headlightBeams.add(leftBeam);

    const rightBeam = new THREE.Mesh(beamGeo, this.headlightBeamMat);
    rightBeam.position.set(0.7, 0.055, -12.6);
    rightBeam.rotation.y = -0.06;
    this.headlightBeams.add(rightBeam);
    this.headlightBeams.visible = false;
    this.scene.add(this.headlightBeams);

    // Warm Katanga sunset sun disc (day)
    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 24),
      new THREE.MeshBasicMaterial({
        color: isKolwezi ? 0xfb923c : 0xfde047,
        fog: false,
        transparent: true,
        opacity: 0.78,
      })
    );
    this.sunDisc.position.set(-28, 24, -210);
    this.scene.add(this.sunDisc);

    // Luminous silver moon disc (night)
    this.moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(10, 24),
      new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        fog: false,
        transparent: true,
        opacity: 0.9,
      })
    );
    this.moonDisc.position.set(34, 38, -215);
    this.moonDisc.visible = false;
    this.scene.add(this.moonDisc);

    // Night starfield (single Points draw call)
    const starCount = 180;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 320;
      starPos[i * 3 + 1] = 18 + Math.random() * 95;
      starPos[i * 3 + 2] = -140 - Math.random() * 110;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starsPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: 0xf8fafc,
        size: 1.15,
        fog: false,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.starsPoints.visible = false;
    this.scene.add(this.starsPoints);
  }

  private setupWorldGround(isKolwezi: boolean): void {
    const roadWidthM = (ROAD_RIGHT - ROAD_LEFT) * X_SCALE + 0.5;
    const roadLengthM = 250;

    // 1. Extending Katanga laterite terrain
    const earthGeo = new THREE.PlaneGeometry(180, roadLengthM);
    earthGeo.rotateX(-Math.PI / 2);
    const earthMat = new THREE.MeshStandardMaterial({
      map: this.textures.lateriteMap,
      roughness: 0.92,
      metalness: 0.02,
    });
    const earth = new THREE.Mesh(earthGeo, earthMat);
    earth.position.set(0, -0.04, -roadLengthM * 0.38);
    earth.receiveShadow = true;
    this.scene.add(earth);

    // 2. Concrete sidewalks
    this.sidewalkMat = new THREE.MeshStandardMaterial({
      color: isKolwezi ? 0x64748b : 0x475569,
      roughness: 0.86,
      metalness: 0.05,
    });
    const swWidth = 4.6;
    const swGeo = new THREE.BoxGeometry(swWidth, 0.14, roadLengthM);
    const leftSidewalk = new THREE.Mesh(swGeo, this.sidewalkMat);
    leftSidewalk.position.set(-roadWidthM * 0.5 - swWidth * 0.5, 0.03, -roadLengthM * 0.38);
    leftSidewalk.receiveShadow = true;
    this.scene.add(leftSidewalk);

    const rightSidewalk = new THREE.Mesh(swGeo, this.sidewalkMat);
    rightSidewalk.position.set(roadWidthM * 0.5 + swWidth * 0.5, 0.03, -roadLengthM * 0.38);
    rightSidewalk.receiveShadow = true;
    this.scene.add(rightSidewalk);

    // 3. Asphalt 4-lane road (reacts dynamically to rain wetness!)
    const roadGeo = new THREE.PlaneGeometry(roadWidthM, roadLengthM);
    roadGeo.rotateX(-Math.PI / 2);
    this.roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphaltMap,
      bumpMap: this.textures.asphaltBump,
      bumpScale: 0.04,
      roughness: 0.78,
      metalness: 0.06,
      envMapIntensity: 0.8,
    });
    const road = new THREE.Mesh(roadGeo, this.roadMat);
    road.position.set(0, 0.0, -roadLengthM * 0.38);
    road.receiveShadow = true;
    this.scene.add(road);
  }

  private setupWeatherEffects(): void {
    // 3D Rain streaks via single LineSegments draw call (zero GC per frame)
    this.rainPositions = new Float32Array(RAIN_COUNT * 2 * 3);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const rx = (Math.random() - 0.5) * 34;
      const ry = Math.random() * 18;
      const rz = 6 - Math.random() * 58;
      const idx = i * 6;
      this.rainPositions[idx] = rx;
      this.rainPositions[idx + 1] = ry;
      this.rainPositions[idx + 2] = rz;
      this.rainPositions[idx + 3] = rx - 0.12;
      this.rainPositions[idx + 4] = ry - 0.95;
      this.rainPositions[idx + 5] = rz + 0.25;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);
  }

  private applyWeatherImmediate(weather: WeatherMode): void {
    const isKolwezi = this.routeId === 'kolwezi';
    const hex = this.getTargetHorizonHex(weather, isKolwezi);
    this.bgColor.setHex(hex);
    this.fog.color.setHex(hex);
    this.fog.density = this.getTargetFogDensity(weather);
    this.nightFactor = weather === 'night' ? 1 : 0;
    this.rainFactor = weather === 'rain' ? 1 : 0;
    this.updateWeather(weather, 1, 0, 50);
  }

  private updateWeather(
    targetWeather: WeatherMode,
    dt: number,
    playerWorldX: number,
    speedKmh: number
  ): void {
    this.weather = targetWeather;
    const isKolwezi = this.routeId === 'kolwezi';
    const lerpSpeed = Math.min(1, dt * 2.8);

    const targetNight = targetWeather === 'night' ? 1 : 0;
    const targetRain = targetWeather === 'rain' ? 1 : 0;
    this.nightFactor += (targetNight - this.nightFactor) * lerpSpeed;
    this.rainFactor += (targetRain - this.rainFactor) * lerpSpeed;

    // Subtle distant lightning flash during rain
    if (targetWeather === 'rain') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 1.0;
        this.lightningTimer = 7 + Math.random() * 10;
      }
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 5.2);
    }

    // Horizon background & fog
    _targetBgColor.setHex(this.getTargetHorizonHex(targetWeather, isKolwezi));
    if (this.lightningFlash > 0.05) {
      _targetBgColor.offsetHSL(0, -0.05, this.lightningFlash * 0.22);
    }
    this.bgColor.lerp(_targetBgColor, lerpSpeed);
    this.fog.color.copy(this.bgColor);
    const targetFog = this.getTargetFogDensity(targetWeather);
    this.fog.density += (targetFog - this.fog.density) * lerpSpeed;

    // Sky / Sun / Moon / Star intensities
    if (targetWeather === 'night') {
      _targetHemiSky.setHex(0x334155);
      _targetHemiGround.setHex(0x0f172a);
      _targetSunColor.setHex(0x93c5fd);
    } else if (targetWeather === 'rain') {
      _targetHemiSky.setHex(0x64748b);
      _targetHemiGround.setHex(0x1e293b);
      _targetSunColor.setHex(0xcbd5e1);
    } else {
      _targetHemiSky.setHex(isKolwezi ? 0xfdba74 : 0x93c5fd);
      _targetHemiGround.setHex(isKolwezi ? 0x7c2d12 : 0x451a03);
      _targetSunColor.setHex(isKolwezi ? 0xffd19c : 0xfff3d6);
    }

    this.hemiLight.color.lerp(_targetHemiSky, lerpSpeed);
    this.hemiLight.groundColor.lerp(_targetHemiGround, lerpSpeed);
    this.sunLight.color.lerp(_targetSunColor, lerpSpeed);

    const targetHemiInt = targetWeather === 'night' ? 0.42 : targetWeather === 'rain' ? 0.58 : 0.94;
    const targetSunInt =
      (targetWeather === 'night' ? 0.52 : targetWeather === 'rain' ? 0.82 : 2.25) +
      this.lightningFlash * 1.9;
    const targetRimInt = targetWeather === 'night' ? 0.95 : targetWeather === 'rain' ? 0.55 : 0.72;
    this.hemiLight.intensity += (targetHemiInt - this.hemiLight.intensity) * lerpSpeed;
    this.sunLight.intensity += (targetSunInt - this.sunLight.intensity) * lerpSpeed;
    this.rimLight.intensity += (targetRimInt - this.rimLight.intensity) * lerpSpeed;

    const targetExposure = targetWeather === 'night' ? 1.05 : targetWeather === 'rain' ? 1.06 : 1.16;
    this.renderer.toneMappingExposure += (targetExposure - this.renderer.toneMappingExposure) * lerpSpeed;

    // Celestial visibility
    this.sunDisc.visible = this.nightFactor < 0.35 && this.rainFactor < 0.45;
    this.moonDisc.visible = this.nightFactor > 0.25;
    this.starsPoints.visible = this.nightFactor > 0.35;

    // Wet glossy asphalt reflections in rain
    const targetRough = 0.78 - this.rainFactor * 0.62 - this.nightFactor * 0.14;
    const targetMetal = 0.06 + this.rainFactor * 0.26 + this.nightFactor * 0.08;
    const targetEnv = 0.8 + this.rainFactor * 1.15 - this.nightFactor * 0.2;
    this.roadMat.roughness = Math.max(0.14, targetRough);
    this.roadMat.metalness = targetMetal;
    this.roadMat.envMapIntensity = Math.max(0.35, targetEnv);
    this.sidewalkMat.roughness = 0.86 - this.rainFactor * 0.48;

    // Player headlights (active at night & softly during rain)
    const beamPower = Math.max(this.nightFactor, this.rainFactor * 0.48);
    this.headSpotLight.intensity = beamPower * 28;
    this.headSpotLight.position.set(playerWorldX, 1.05, -1.35);
    this.headSpotLight.target.position.set(playerWorldX * 0.92, 0.1, -28);
    this.headlightBeams.position.set(playerWorldX, 0, 0);
    this.headlightBeams.visible = beamPower > 0.08;
    this.headlightBeamMat.opacity = beamPower * 0.17;

    // Animate 3D rain streaks
    if (this.rainFactor > 0.04) {
      this.rainLines.visible = true;
      this.rainMat.opacity = Math.min(0.55, this.rainFactor * 0.52);
      const fallY = 26 * Math.max(0.008, dt);
      const driftZ = (10 + speedKmh * 0.32) * Math.max(0.008, dt);
      const windX = -2.2 * Math.max(0.008, dt);
      const arr = this.rainPositions;
      for (let i = 0; i < RAIN_COUNT; i++) {
        const idx = i * 6;
        let x = arr[idx] + windX;
        let y = arr[idx + 1] - fallY;
        let z = arr[idx + 2] + driftZ;
        if (y < 0 || z > 8) {
          x = playerWorldX + (Math.random() - 0.5) * 32;
          y = 11 + Math.random() * 9;
          z = -5 - Math.random() * 52;
        }
        arr[idx] = x;
        arr[idx + 1] = y;
        arr[idx + 2] = z;
        arr[idx + 3] = x - 0.11;
        arr[idx + 4] = y - 1.05;
        arr[idx + 5] = z + 0.32;
      }
      (this.rainLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    } else {
      this.rainLines.visible = false;
    }
  }

  private createPlayerMesh(vehicleId: VehicleId, pilotName: string): THREE.Group {
    if (vehicleId === 'moto') {
      return buildDetailedMotoWewa3D(this.textures.contactShadowMap, true, pilotName);
    }
    if (vehicleId === 'superbike') {
      return buildDetailedSuperbike3D(this.textures.contactShadowMap, pilotName);
    }
    if (vehicleId === 'suv') {
      return buildDetailedSuv3D(this.textures.contactShadowMap, true);
    }
    if (vehicleId === 'convertible') {
      return buildDetailedConvertible3D(this.textures.contactShadowMap);
    }
    if (vehicleId === 'hypercar') {
      return buildDetailedHypercar3D(this.textures.contactShadowMap);
    }
    return buildDetailedTaxiOrSedan3D(this.textures.contactShadowMap, '#FACC15', true, true);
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
        mesh = buildDetailedMotoWewa3D(this.textures.contactShadowMap, false);
        break;
      case 'traffic_hiace':
        mesh = buildDetailedHiace3D(this.textures.contactShadowMap);
        break;
      case 'traffic_truck':
        mesh = buildMiningTruck3D(this.textures.contactShadowMap);
        break;
      case 'traffic_sedan': {
        const color = e.color ?? '#FACC15';
        const upper = color.toUpperCase();
        const isTaxi = upper === '#FACC15' || upper === '#1D4ED8';
        mesh = buildDetailedTaxiOrSedan3D(this.textures.contactShadowMap, color, isTaxi, false);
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

    // Rebuild player mesh if vehicle or playerName changed
    if (sim.vehicleId !== this.vehicleId || sim.playerName !== this.playerName) {
      this.scene.remove(this.playerMesh);
      disposeObject3D(this.playerMesh);
      this.vehicleId = sim.vehicleId;
      this.playerName = sim.playerName;
      this.playerMesh = this.createPlayerMesh(sim.vehicleId, sim.playerName);
      this.scene.add(this.playerMesh);
    }

    // Scroll road & laterite UV textures locked cleanly to ground speed
    const groundMetersDelta = sim.speedKmh * 3.0 * Z_SCALE * safeDt;
    this.roadMeters += groundMetersDelta;
    this.textures.asphaltMap.offset.y = -(this.roadMeters / (250 / 9)) % 1;
    this.textures.asphaltBump.offset.y = -(this.roadMeters / (250 / 16)) % 1;
    this.textures.lateriteMap.offset.y = -(this.roadMeters / (250 / 18)) % 1;

    this.wheelSpin += groundMetersDelta / 0.36;

    // Update Player transform & blink on invulnerability
    const px = toWorldX(sim.playerX);
    this.playerMesh.position.set(px, 0, 0);
    const invulnBlink = sim.invulnTimer > 0 && Math.floor(sim.invulnTimer * 12) % 2 === 1;
    this.playerMesh.visible = !invulnBlink;

    // Update dynamic weather atmosphere (day / rain / night)
    this.updateWeather(sim.weather, safeDt > 0 ? safeDt : 0.016, px, sim.speedKmh);

    const isBike = sim.vehicleId === 'moto' || sim.vehicleId === 'superbike';
    const pData = this.playerMesh.userData as AnimatedActorUserData;
    if (pData.leanPivot) {
      const leanAngle = isBike ? -sim.playerTilt * 1.65 : -sim.playerTilt * 0.28;
      pData.leanPivot.rotation.z = leanAngle;
      pData.leanPivot.rotation.y = -sim.playerTilt * (isBike ? 0.58 : 0.48);
    }
    if (pData.wheels) {
      pData.wheels.forEach((w) => {
        w.rotation.x = -this.wheelSpin;
      });
    }
    if (pData.underglow) {
      const glowAlpha = Math.max(this.nightFactor * 0.34, this.rainFactor * 0.16);
      pData.underglow.visible = glowAlpha > 0.03;
      (pData.underglow.material as THREE.MeshBasicMaterial).opacity = glowAlpha;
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

    // Sync Scenery Props (buildings, stalls, palms, mine hills, glowing streetlamps)
    const activeSceneryIds = new Set<number>();
    const lampAlpha = Math.max(this.nightFactor * 0.22, this.rainFactor * 0.08);
    for (const prop of sim.scenery) {
      activeSceneryIds.add(prop.id);
      const mesh = this.getOrCreateSceneryMesh(prop);
      const wx = toWorldX(prop.x);
      const wz = toWorldZ(prop.y, sim.playerY);
      mesh.position.set(wx, 0, wz);

      const sData = mesh.userData as AnimatedActorUserData;
      if (sData.lampGlow) {
        sData.lampGlow.visible = lampAlpha > 0.02;
        (sData.lampGlow.material as THREE.MeshBasicMaterial).opacity = lampAlpha;
      }
    }

    for (const [id, mesh] of this.sceneryMeshes.entries()) {
      if (!activeSceneryIds.has(id)) {
        this.scene.remove(mesh);
        disposeObject3D(mesh);
        this.sceneryMeshes.delete(id);
      }
    }

    // Sync Impact & Pickup Particles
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

    this.updateCamera(sim, px, safeDt);
    this.renderer.render(this.scene, this.camera);
  }

  private updateCamera(sim: GameSimulation, playerWorldX: number, dt: number): void {
    const mode: CameraMode = sim.cameraMode;
    const isBike = sim.vehicleId === 'moto' || sim.vehicleId === 'superbike';
    let shakeX = 0;
    let shakeY = 0;
    if (sim.shakeTimer > 0) {
      const mag = sim.shakeIntensity * 0.032;
      shakeX = (Math.random() - 0.5) * mag;
      shakeY = (Math.random() - 0.5) * mag;
    }

    let targetFov = 60;
    if (mode === 'hood') {
      const hoodY = sim.vehicleId === 'suv' ? 1.85 : isBike ? 1.48 : 1.38;
      _targetCamPos.set(playerWorldX + shakeX, hoodY + shakeY, -0.55);
      _targetLookAt.set(playerWorldX * 0.9, 1.25, -32);
      targetFov = 70 + Math.max(0, (sim.speedKmh - 75) * 0.14);
    } else if (mode === 'aerial') {
      _targetCamPos.set(playerWorldX * 0.35 + shakeX, 19.5 + shakeY, 10.5);
      _targetLookAt.set(playerWorldX * 0.35, 0.4, -12);
      targetFov = 54;
    } else {
      const camH = isBike ? 3.15 : 3.85;
      const camZ = isBike ? 6.1 : 7.35;
      const lookY = isBike ? 0.95 : 1.0;
      const lookZ = isBike ? -20 : -22;
      _targetCamPos.set(playerWorldX * 0.82 + shakeX, camH + shakeY, camZ);
      _targetLookAt.set(playerWorldX * 0.65, lookY, lookZ);
      targetFov = 58 + Math.max(0, (sim.speedKmh - 55) * 0.12);
    }

    const dampFactor = 1 - Math.exp(-8.5 * Math.max(0.001, dt));
    this.camera.position.lerp(_targetCamPos, dampFactor);
    _currentLookAt.lerp(_targetLookAt, dampFactor);
    this.camera.lookAt(_currentLookAt);

    if (mode === 'chase') {
      this.camera.rotation.z += -sim.playerTilt * 0.13;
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
