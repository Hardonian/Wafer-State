import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { Campus2D } from '../render/Campus2D';
import { BUILDINGS } from '../sim/buildings';
import { previewBuildPlacement } from '../sim/engine';
import type { BuildingType, GameState } from '../sim/types';
import { GRID_COLS, GRID_ROWS } from '../sim/types';
import {
  type AnimatedRig,
  TILE_PITCH,
  TILE_SIZE,
  applyThermalOverlayToBuilding,
  createBuildingMesh3D,
  createCleanroomPadTexture,
  createConduitTubeMesh,
  createRegionLandmarks3D,
  getPadBonusColor,
  getRegionLightingTheme,
  gridToWorld,
  samplePerimeterLoop,
} from './fabScene3D';

export type CameraPreset = 'iso' | 'cinematic' | 'top';
export type QualityPreset = 'low' | 'balanced' | 'high';

interface CameraPose {
  yaw: number;
  pitch: number;
  distance: number;
  panX: number;
  panZ: number;
}

const DEFAULT_CAMERA_POSE: CameraPose = {
  yaw: Math.PI * 0.23,
  pitch: 0.72,
  distance: 21.5,
  panX: 0,
  panZ: 0,
};

// Persists user camera orbit/pan/zoom seamlessly across 3D <-> 2D viewport toggles
let persistedCameraPose: CameraPose = { ...DEFAULT_CAMERA_POSE };
let persistedCameraPreset: CameraPreset = 'iso';

export function disposeObject3D(root: THREE.Object3D): {
  geometries: number;
  materials: number;
  textures: number;
} {
  let geometries = 0;
  let materials = 0;
  let textures = 0;
  const disposeMat = (m: THREE.Material) => {
    const std = m as THREE.MeshStandardMaterial;
    for (const tex of [std.map, std.emissiveMap, std.normalMap, std.roughnessMap, std.metalnessMap]) {
      if (tex) {
        tex.dispose();
        textures++;
      }
    }
    m.dispose();
    materials++;
  };
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      if (obj.geometry) {
        obj.geometry.dispose();
        geometries++;
      }
      const mat = obj.material;
      if (Array.isArray(mat)) mat.forEach(disposeMat);
      else if (mat) disposeMat(mat);
    }
  });
  return { geometries, materials, textures };
}

interface Campus3DProps {
  state: GameState;
  selectedTool: BuildingType;
  selectedTile: { x: number; y: number } | null;
  recommendedBuild?: { type: BuildingType; x: number; y: number };
  focusTile?: { x: number; y: number; seq: number } | null;
  accentColorHex?: string;
  reducedMotion: boolean;
  cameraPreset: CameraPreset;
  qualityPreset: QualityPreset;
  thermalOverlay: boolean;
  photoMode?: boolean;
  captureTrigger?: number;
  onTileClick: (x: number, y: number) => void;
  onTileHover?: (tile: { x: number; y: number } | null) => void;
  onEquipFix?: (type: BuildingType) => void;
  onFrameMetrics?: (frameMs: number) => void;
  onFallbackTo2D?: () => void;
}

interface RoofBadge {
  key: string;
  left: number;
  top: number;
  glyph: string;
  label: string;
  fixType: BuildingType;
  tone: 'danger' | 'warn';
}

interface ProjectedPopup {
  id: string;
  text: string;
  tone: 'positive' | 'warning' | 'danger' | 'info';
  left: number;
  top: number;
}

interface ConduitPipe {
  kind: 'power' | 'water' | 'wafer';
  points: THREE.Vector3[];
}

export const Campus3D: React.FC<Campus3DProps> = ({
  state,
  selectedTool,
  selectedTile,
  recommendedBuild,
  focusTile = null,
  accentColorHex = '#38bdf8',
  reducedMotion,
  cameraPreset,
  qualityPreset,
  thermalOverlay,
  photoMode = false,
  captureTrigger = 0,
  onTileClick,
  onTileHover,
  onEquipFix,
  onFrameMetrics,
  onFallbackTo2D,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [popups, setPopups] = useState<ProjectedPopup[]>([]);
  const [roofBadges, setRoofBadges] = useState<RoofBadge[]>([]);
  const [hoverLabel, setHoverLabel] = useState<{
    left: number;
    top: number;
    text: string;
  } | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const toolRef = useRef(selectedTool);
  toolRef.current = selectedTool;
  const selRef = useRef(selectedTile);
  selRef.current = selectedTile;
  const recRef = useRef(recommendedBuild);
  recRef.current = recommendedBuild;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const qualityRef = useRef(qualityPreset);
  qualityRef.current = qualityPreset;
  const thermalRef = useRef(thermalOverlay);
  thermalRef.current = thermalOverlay;
  const clickCbRef = useRef(onTileClick);
  clickCbRef.current = onTileClick;
  const hoverCbRef = useRef(onTileHover);
  hoverCbRef.current = onTileHover;
  const frameCbRef = useRef(onFrameMetrics);
  frameCbRef.current = onFrameMetrics;

  const camTargetRef = useRef<CameraPose>({ ...persistedCameraPose });
  const camCurrentRef = useRef<CameraPose>({ ...persistedCameraPose });
  const mountedPresetRef = useRef(false);

  useEffect(() => {
    if (!mountedPresetRef.current) {
      mountedPresetRef.current = true;
      if (cameraPreset === persistedCameraPreset) {
        return;
      }
    }
    persistedCameraPreset = cameraPreset;
    if (cameraPreset === 'iso') {
      camTargetRef.current = { yaw: Math.PI * 0.23, pitch: 0.72, distance: 21.5, panX: 0, panZ: 0 };
    } else if (cameraPreset === 'cinematic') {
      camTargetRef.current = { yaw: Math.PI * 0.16, pitch: 0.43, distance: 17.2, panX: 0, panZ: 0.6 };
    } else if (cameraPreset === 'top') {
      camTargetRef.current = { yaw: 0.001, pitch: 1.42, distance: 20.5, panX: 0, panZ: 0 };
    }
    persistedCameraPose = { ...camTargetRef.current };
  }, [cameraPreset]);

  useEffect(() => {
    return () => {
      persistedCameraPose = { ...camTargetRef.current };
    };
  }, []);

  // Smooth camera jump to FlowCoach focus tile
  useEffect(() => {
    if (!focusTile) return;
    const wPos = gridToWorld(focusTile.x, focusTile.y);
    camTargetRef.current.panX = Math.max(-7, Math.min(7, wPos.x * 0.65));
    camTargetRef.current.panZ = Math.max(-6, Math.min(6, wPos.z * 0.65));
  }, [focusTile]);

  const threeRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    composer: EffectComposer | null;
    bloomPass: UnrealBloomPass | null;
    buildingsGroup: THREE.Group;
    conduitsGroup: THREE.Group;
    flowGroup: THREE.Group;
    sparksGroup: THREE.Group;
    steamGroup: THREE.Group;
    weatherGroup: THREE.Group;
    orbitalGroup: THREE.Group;
    landmarksGroup: THREE.Group;
    landmarksRegionId: string;
    shockwavesGroup: THREE.Group;
    freightGroup: THREE.Group;
    ghostGroup: THREE.Group;
    beaconGroup: THREE.Group;
    hoverReticle: THREE.Mesh;
    selectionRing: THREE.Mesh;
    tileHitMeshes: THREE.Mesh[];
    deckMesh: THREE.Mesh;
    apronMesh: THREE.Mesh;
    surroundMesh: THREE.Mesh;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    rimLight: THREE.PointLight;
    rig: AnimatedRig;
    chillerPositions: THREE.Vector3[];
    flowInstanced: THREE.InstancedMesh | null;
    trafficInstanced: THREE.InstancedMesh | null;
    trafficCars: { t: number; speed: number; laneOffset: number; dir: 1 | -1 }[];
    maglevCars: THREE.Group[];
    maglevT: number;
    flowParticles: {
      pipe: ConduitPipe;
      t: number;
      speed: number;
      scale: number;
    }[];
    freightPulse: { mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; t: number } | null;
    sparks: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[];
    steams: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[];
    popIns: { mesh: THREE.Object3D; age: number }[];
    shockwaves: { mesh: THREE.Mesh; age: number }[];
    cleanSweeps: { mesh: THREE.Mesh; age: number }[];
    lastCueSeq: number;
    borderLine: THREE.LineSegments;
    knownBuildingKeys: Set<string>;
    rainDrops: THREE.LineSegments | null;
    hoverTile: { x: number; y: number } | null;
    ghostKey: string;
    quakeIntensity: number;
  } | null>(null);

  // Initialize Three.js WebGL2 Scene + Selective UnrealBloomPass once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: qualityRef.current !== 'low',
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const theme = getRegionLightingTheme(stateRef.current.regionId);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(theme.bg);
    scene.fog = new THREE.FogExp2(theme.fog, 0.016);

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(240, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 190);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    // Selective Unreal-Engine-style bloom pipeline
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    try {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.34, 0.42, 0.82);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    } catch {
      composer = null;
      bloomPass = null;
    }

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    const onGamepadCam = (e: Event) => {
      const detail = (e as CustomEvent<{ panX: number; panZ: number; orbitYaw: number; zoom: number }>).detail;
      if (!detail) return;
      camTargetRef.current.panX = Math.max(-7, Math.min(7, camTargetRef.current.panX + detail.panX * 0.16));
      camTargetRef.current.panZ = Math.max(-6, Math.min(6, camTargetRef.current.panZ + detail.panZ * 0.16));
      camTargetRef.current.yaw += detail.orbitYaw * 0.032;
      camTargetRef.current.distance = Math.max(
        11,
        Math.min(34, camTargetRef.current.distance + detail.zoom * 0.28),
      );
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);
    window.addEventListener('wafer:gamepad-cam', onGamepadCam);

    const hemiLight = new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, 1.05);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(theme.sunColor, theme.sunIntensity);
    sunLight.position.set(14, 24, 12);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 64;
    const d = 16;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.PointLight(theme.rimColor, 18, 44, 1.6);
    rimLight.position.set(-12, 8, -10);
    scene.add(rimLight);

    // Floating megafab plateau & regional surround
    const surroundMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(34, 38, 1.6, 48),
      new THREE.MeshStandardMaterial({ color: theme.surroundColor, roughness: 0.85, metalness: 0.15 }),
    );
    surroundMesh.position.y = -1.55;
    surroundMesh.receiveShadow = true;
    scene.add(surroundMesh);

    const campusW = GRID_COLS * TILE_PITCH + 1.8;
    const campusD = GRID_ROWS * TILE_PITCH + 1.8;

    const apronMesh = new THREE.Mesh(
      new THREE.BoxGeometry(campusW + 1.0, 0.72, campusD + 1.0),
      new THREE.MeshStandardMaterial({ color: theme.apronColor, roughness: 0.45, metalness: 0.55 }),
    );
    apronMesh.position.y = -0.46;
    apronMesh.receiveShadow = true;
    scene.add(apronMesh);

    const deckMesh = new THREE.Mesh(
      new THREE.BoxGeometry(campusW, 0.24, campusD),
      new THREE.MeshStandardMaterial({ color: theme.deckColor, roughness: 0.38, metalness: 0.48 }),
    );
    deckMesh.position.y = -0.14;
    deckMesh.receiveShadow = true;
    scene.add(deckMesh);

    const borderLine = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(campusW + 0.08, 0.26, campusD + 0.08)),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 }),
    );
    borderLine.position.y = -0.12;
    scene.add(borderLine);

    // Interactive 8x6 PBR anodized cleanroom build pads with procedural micro-grid textures
    const padTexEven = createCleanroomPadTexture('#38bdf8');
    const padTexOdd = createCleanroomPadTexture('#22d3ee');
    const tileHitMeshes: THREE.Mesh[] = [];
    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const pos = gridToWorld(x, y);
        const isEven = (x + y) % 2 === 0;
        const activePadTex = isEven ? padTexEven : padTexOdd;
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(TILE_SIZE, 0.08, TILE_SIZE),
          new THREE.MeshStandardMaterial({
            color: isEven ? 0xdbeafe : 0xbfdbfe,
            ...(activePadTex ? { map: activePadTex } : {}),
            roughness: 0.34,
            metalness: 0.56,
          }),
        );
        pad.position.set(pos.x, -0.01, pos.z);
        pad.receiveShadow = true;
        pad.userData = { gx: x, gy: y };
        scene.add(pad);
        tileHitMeshes.push(pad);

        const tile = stateRef.current.grid[y]?.[x];
        const bonusCol = tile ? getPadBonusColor(tile.padBonus) : null;
        if (bonusCol !== null) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(TILE_SIZE * 0.28, TILE_SIZE * 0.36, 20),
            new THREE.MeshBasicMaterial({
              color: bonusCol,
              transparent: true,
              opacity: 0.5,
              side: THREE.DoubleSide,
            }),
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(pos.x, 0.045, pos.z);
          scene.add(ring);
        }
      }
    }

    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(TILE_SIZE * 0.48, TILE_SIZE * 0.56, 4),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.rotation.z = Math.PI / 4;
    selectionRing.position.y = 0.06;
    selectionRing.visible = false;
    scene.add(selectionRing);

    // Crisp glowing hover reticle that tracks the cursor smoothly over pads
    const hoverReticle = new THREE.Mesh(
      new THREE.RingGeometry(TILE_SIZE * 0.45, TILE_SIZE * 0.52, 4),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
    );
    hoverReticle.rotation.x = -Math.PI / 2;
    hoverReticle.rotation.z = Math.PI / 4;
    hoverReticle.position.y = 0.055;
    hoverReticle.visible = false;
    scene.add(hoverReticle);

    const beaconGroup = new THREE.Group();
    const beaconRing = new THREE.Mesh(
      new THREE.RingGeometry(TILE_SIZE * 0.34, TILE_SIZE * 0.46, 24),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    beaconRing.rotation.x = -Math.PI / 2;
    beaconRing.position.y = 0.08;
    beaconGroup.add(beaconRing);
    const beaconBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.55, 2.5, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.24, side: THREE.DoubleSide }),
    );
    beaconBeam.position.y = 1.25;
    beaconGroup.add(beaconBeam);
    beaconGroup.visible = false;
    scene.add(beaconGroup);

    // Space Era & Lunar Ridge Orbital Skybox Starfield (fog: false!) + Orbiting LEO Satellite
    const orbitalGroup = new THREE.Group();
    const starPositions = new Float32Array(340 * 3);
    for (let i = 0; i < 340; i++) {
      const theta = (i * 137.5 * Math.PI) / 180;
      const phi = 0.14 + ((i * 29) % 100) / 122;
      const r = 64 + (i % 5) * 4;
      starPositions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
      starPositions[i * 3 + 1] = Math.sin(phi) * r * 0.65 + 8;
      starPositions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    }
    const starGeom = new THREE.BufferGeometry();
    starGeom.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeom,
      new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.72, transparent: true, opacity: 0.92, fog: false }),
    );
    orbitalGroup.add(stars);

    const orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(18.5, 0.055, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.32, fog: false }),
    );
    orbitRing.rotation.x = Math.PI * 0.44;
    orbitRing.position.y = 9.5;
    orbitalGroup.add(orbitRing);

    // Miniature LEO Orbital AI Satellite gliding on the ring
    const sat = new THREE.Group();
    const satCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.32, 0.42),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false }),
    );
    const satWing = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.04, 0.34),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, fog: false }),
    );
    sat.add(satCore, satWing);
    sat.position.set(18.5, 9.5, 0);
    orbitalGroup.add(sat);
    orbitalGroup.visible = false;
    scene.add(orbitalGroup);

    // Typhoon Rain Streaks (shown only during active typhoon weather)
    const weatherGroup = new THREE.Group();
    const rainCount = 160;
    const rainVerts = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = ((i * 73) % 34) - 17;
      const ry = ((i * 41) % 16) + 1;
      const rz = ((i * 59) % 28) - 14;
      rainVerts[i * 6] = rx;
      rainVerts[i * 6 + 1] = ry;
      rainVerts[i * 6 + 2] = rz;
      rainVerts[i * 6 + 3] = rx - 0.35;
      rainVerts[i * 6 + 4] = ry - 1.1;
      rainVerts[i * 6 + 5] = rz + 0.15;
    }
    const rainGeom = new THREE.BufferGeometry();
    rainGeom.setAttribute('position', new THREE.BufferAttribute(rainVerts, 3));
    const rainDrops = new THREE.LineSegments(
      rainGeom,
      new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.42 }),
    );
    weatherGroup.add(rainDrops);
    weatherGroup.visible = false;
    scene.add(weatherGroup);

    const buildingsGroup = new THREE.Group();
    const conduitsGroup = new THREE.Group();
    const flowGroup = new THREE.Group();
    const sparksGroup = new THREE.Group();
    const steamGroup = new THREE.Group();
    const landmarksGroup = new THREE.Group();
    const shockwavesGroup = new THREE.Group();
    const freightGroup = new THREE.Group();
    const ghostGroup = new THREE.Group();
    const cityMotionGroup = new THREE.Group();

    // SimCity Perimeter Commuter Traffic (28 vehicles batched into 1 InstancedMesh draw call!)
    const carGeom = new THREE.BoxGeometry(0.24, 0.14, 0.52);
    const carMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const trafficInstanced = new THREE.InstancedMesh(carGeom, carMat, 28);
    const trafficCars: { t: number; speed: number; laneOffset: number; dir: 1 | -1 }[] = [];
    const tmpCarCol = new THREE.Color();
    for (let i = 0; i < 28; i++) {
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      trafficCars.push({
        t: (i / 28 + (i % 3) * 0.013) % 1,
        speed: 0.028 + (i % 5) * 0.004,
        laneOffset: dir === 1 ? -0.36 : 0.36,
        dir,
      });
      tmpCarCol.setHex(dir === 1 ? (i % 4 === 0 ? 0x67e8f9 : 0xfef08a) : 0xfb7185);
      trafficInstanced.setColorAt(i, tmpCarCol);
    }
    if (trafficInstanced.instanceColor) trafficInstanced.instanceColor.needsUpdate = true;
    cityMotionGroup.add(trafficInstanced);

    // 3-Car Articulated Cyan Maglev Express Train gliding around the elevated viaduct
    const maglevCars: THREE.Group[] = [];
    const magBodyMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.72,
      roughness: 0.2,
    });
    const magGlowMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    for (let c = 0; c < 3; c++) {
      const car = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 1.35), magBodyMat);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.08, 1.25), magGlowMat);
      strip.position.y = 0.02;
      car.add(shell, strip);
      cityMotionGroup.add(car);
      maglevCars.push(car);
    }

    scene.add(
      landmarksGroup,
      cityMotionGroup,
      conduitsGroup,
      buildingsGroup,
      flowGroup,
      sparksGroup,
      steamGroup,
      shockwavesGroup,
      freightGroup,
      ghostGroup,
    );

    const rig: AnimatedRig = { fans: [], lasers: [], crystals: [], dishes: [], wafers: [], halos: [] };

    threeRef.current = {
      scene,
      camera,
      renderer,
      composer,
      bloomPass,
      buildingsGroup,
      conduitsGroup,
      flowGroup,
      sparksGroup,
      steamGroup,
      weatherGroup,
      orbitalGroup,
      landmarksGroup,
      landmarksRegionId: '',
      shockwavesGroup,
      freightGroup,
      ghostGroup,
      beaconGroup,
      hoverReticle,
      selectionRing,
      tileHitMeshes,
      deckMesh,
      apronMesh,
      surroundMesh,
      sunLight,
      hemiLight,
      rimLight,
      rig,
      chillerPositions: [],
      flowInstanced: null,
      trafficInstanced,
      trafficCars,
      maglevCars,
      maglevT: 0.12,
      flowParticles: [],
      freightPulse: null,
      sparks: [],
      steams: [],
      popIns: [],
      shockwaves: [],
      cleanSweeps: [],
      lastCueSeq: 0,
      borderLine,
      knownBuildingKeys: new Set<string>(),
      rainDrops,
      hoverTile: null,
      ghostKey: '',
      quakeIntensity: 0,
    };

    // Mouse + Touch Pinch/Orbit + Keyboard Pan controls
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isOrbiting = false;
    let isPanning = false;
    let pointerDownPos = { x: 0, y: 0 };
    let lastDrag = { x: 0, y: 0 };
    const activeTouches = new Map<number, { x: number; y: number }>();
    let prevPinchDist = 0;

    const pickTileFromClient = (clientX: number, clientY: number): { x: number; y: number } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(tileHitMeshes, false);
      const first = hits[0];
      if (!first) return null;
      return { x: first.object.userData.gx as number, y: first.object.userData.gy as number };
    };

    const onPointerDown = (e: PointerEvent) => {
      activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouches.size === 2) {
        const pts = Array.from(activeTouches.values());
        prevPinchDist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
        return;
      }
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lastDrag = { x: e.clientX, y: e.clientY };
      if (e.button === 2 || e.shiftKey) {
        isOrbiting = true;
        renderer.domElement.setPointerCapture(e.pointerId);
      } else if (e.button === 1 || e.altKey) {
        isPanning = true;
        renderer.domElement.setPointerCapture(e.pointerId);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activeTouches.has(e.pointerId)) {
        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activeTouches.size === 2) {
        const pts = Array.from(activeTouches.values());
        const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
        if (prevPinchDist > 0) {
          camTargetRef.current.distance = Math.max(
            11,
            Math.min(34, camTargetRef.current.distance - (dist - prevPinchDist) * 0.045),
          );
        }
        prevPinchDist = dist;
        return;
      }

      if (isOrbiting) {
        const dx = e.clientX - lastDrag.x;
        const dy = e.clientY - lastDrag.y;
        lastDrag = { x: e.clientX, y: e.clientY };
        camTargetRef.current.yaw -= dx * 0.0075;
        camTargetRef.current.pitch = Math.max(0.32, Math.min(1.45, camTargetRef.current.pitch + dy * 0.0065));
        return;
      }
      if (isPanning) {
        const dx = e.clientX - lastDrag.x;
        const dy = e.clientY - lastDrag.y;
        lastDrag = { x: e.clientX, y: e.clientY };
        camTargetRef.current.panX = Math.max(-8, Math.min(8, camTargetRef.current.panX - dx * 0.025));
        camTargetRef.current.panZ = Math.max(-6, Math.min(6, camTargetRef.current.panZ - dy * 0.025));
        return;
      }

      const hit = pickTileFromClient(e.clientX, e.clientY);
      const ctx3 = threeRef.current;
      if (!ctx3) return;
      ctx3.hoverTile = hit;
      hoverCbRef.current?.(hit);

      if (hit) {
        const t = stateRef.current.grid[hit.y]?.[hit.x];
        const rect = renderer.domElement.getBoundingClientRect();
        if (t?.building) {
          const def = BUILDINGS[t.building.type];
          setHoverLabel({
            left: e.clientX - rect.left,
            top: e.clientY - rect.top - 16,
            text: `${def.nickname} · T${t.building.level} (${def.name})`,
          });
        } else {
          const def = BUILDINGS[toolRef.current];
          const pv = previewBuildPlacement(stateRef.current, hit.x, hit.y, toolRef.current);
          if (!pv) {
            setHoverLabel(null);
            return;
          }
          const padText = t && t.padBonus !== 'none' ? ` · Bonus: ${t.padBonus.replace('_', ' ')}` : '';
          const sg = (n: number, d = 0) => `${n >= 0 ? '+' : ''}${n.toFixed(d)}`;
          setHoverLabel({
            left: e.clientX - rect.left,
            top: e.clientY - rect.top - 16,
            text: `Build ${def.nickname} ($${pv.costM}M)${padText} · Synergy ${pv.synergyPct}% · ${sg(pv.powerNetDeltaMW)} MW · ${sg(pv.upwNetDeltaML)} ML/day · ${sg(pv.thermalNetDelta)} W · Yield ${sg(pv.yieldDeltaPct, 1)}% · R&D ${sg(pv.rdDelta, 1)}`,
          });
        }
      } else {
        setHoverLabel(null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activeTouches.delete(e.pointerId);
      if (activeTouches.size < 2) prevPinchDist = 0;
      if (isOrbiting || isPanning) {
        isOrbiting = false;
        isPanning = false;
        try {
          renderer.domElement.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        return;
      }
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist < 10 && e.button === 0) {
        const hit = pickTileFromClient(e.clientX, e.clientY);
        if (hit) clickCbRef.current(hit.x, hit.y);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camTargetRef.current.distance = Math.max(11, Math.min(34, camTargetRef.current.distance + e.deltaY * 0.012));
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onPointerLeave = () => {
      if (threeRef.current) threeRef.current.hoverTile = null;
      setHoverLabel(null);
      hoverCbRef.current?.(null);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    const resizeObs = new ResizeObserver(() => {
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
      bloomPass?.setSize(w, h);
    });
    resizeObs.observe(container);

    let rafId = 0;
    let prevTs = performance.now();
    let elapsed = 0;
    // Pre-allocated scratch objects keep the per-frame hot loop zero-GC
    const scratchDummy = new THREE.Object3D();
    const scratchPoint = new THREE.Vector3();

    const animate = (ts: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (ts - prevTs) / 1000);
      prevTs = ts;
      const motionScale = reducedRef.current ? 0.15 : 1.0;
      elapsed += dt * motionScale;

      const ctx3 = threeRef.current;
      if (!ctx3) return;
      const st = stateRef.current;

      // Smooth spring-damped camera + Earthquake shake + Typhoon wind sway
      const lerpFactor = Math.min(1, dt * 8.5);
      const cur = camCurrentRef.current;
      const tgt = camTargetRef.current;
      cur.yaw += (tgt.yaw - cur.yaw) * lerpFactor;
      cur.pitch += (tgt.pitch - cur.pitch) * lerpFactor;
      cur.distance += (tgt.distance - cur.distance) * lerpFactor;
      cur.panX += (tgt.panX - cur.panX) * lerpFactor;
      cur.panZ += (tgt.panZ - cur.panZ) * lerpFactor;

      let shakeX = 0;
      let shakeY = 0;
      if (ctx3.quakeIntensity > 0.01 && !reducedRef.current) {
        shakeX = (Math.random() - 0.5) * ctx3.quakeIntensity;
        shakeY = (Math.random() - 0.5) * ctx3.quakeIntensity * 0.7;
        ctx3.quakeIntensity = Math.max(0, ctx3.quakeIntensity - dt * 0.55);
      }
      const windSway =
        st.activeWeather === 'typhoon' && !reducedRef.current ? Math.sin(elapsed * 2.1) * 0.025 : 0;

      const horiz = Math.cos(cur.pitch) * cur.distance;
      camera.position.set(
        cur.panX + Math.sin(cur.yaw + windSway) * horiz + shakeX,
        Math.sin(cur.pitch) * cur.distance + shakeY,
        cur.panZ + Math.cos(cur.yaw + windSway) * horiz,
      );
      camera.lookAt(cur.panX, 0.35, cur.panZ);

      // Brownout amber flicker, thermal crimson shimmer, embargo blue-steel & clean-batch gold diegetic lighting
      const baseTheme = getRegionLightingTheme(st.regionId);
      const rs = st.resources;
      const thermalCrisis = rs.coolingCapacity < rs.thermalLoad;
      const embargoCrisis = st.tension >= 75;
      const cleanBatchGold = (st.streaks?.cleanBatch ?? 0) >= 2;
      if (st.activeWeather === 'brownout' || rs.powerSupplyMW < rs.powerDemandMW) {
        const flicker = reducedRef.current ? 0.6 : 0.52 + 0.18 * Math.sin(elapsed * 19);
        ctx3.sunLight.intensity = baseTheme.sunIntensity * flicker;
        ctx3.sunLight.color.setHex(0xffb347);
      } else if (thermalCrisis) {
        const shimmer = reducedRef.current ? 1 : 0.9 + 0.1 * Math.sin(elapsed * 6);
        ctx3.sunLight.intensity = baseTheme.sunIntensity * shimmer;
        ctx3.sunLight.color.setHex(0xff5a4d);
      } else if (embargoCrisis) {
        ctx3.sunLight.intensity = baseTheme.sunIntensity * 0.9;
        ctx3.sunLight.color.setHex(0x8fb4d9);
      } else if (cleanBatchGold) {
        ctx3.sunLight.intensity = baseTheme.sunIntensity * 1.08;
        ctx3.sunLight.color.setHex(0xffd86b);
      } else {
        ctx3.sunLight.intensity = baseTheme.sunIntensity;
        ctx3.sunLight.color.setHex(baseTheme.sunColor);
      }

      // Typhoon rain fall
      ctx3.weatherGroup.visible = st.activeWeather === 'typhoon' && !reducedRef.current;
      if (ctx3.weatherGroup.visible && ctx3.rainDrops) {
        ctx3.rainDrops.position.y = -((elapsed * 14) % 8) + 4;
      }

      // Space Era & Lunar Ridge Orbital Skybox rotation
      const inSpaceEra =
        st.unlockedTechs.includes('space_leo_sat') || st.regionId === 'lunar-ridge';
      ctx3.orbitalGroup.visible = inSpaceEra;
      if (inSpaceEra) {
        ctx3.orbitalGroup.rotation.y += dt * 0.08 * motionScale;
      }

      // Spring-overshoot placement & upgrade pop-in animations
      for (let i = ctx3.popIns.length - 1; i >= 0; i--) {
        const pop = ctx3.popIns[i]!;
        pop.age += dt;
        const p = Math.min(1, pop.age / 0.4);
        const overshoot = p < 1 ? 1 + Math.sin(p * Math.PI) * 0.14 - (1 - p) * 0.6 : 1;
        pop.mesh.scale.set(1, Math.max(0.25, overshoot), 1);
        if (p >= 1) ctx3.popIns.splice(i, 1);
      }

      // Expanding holographic build/upgrade/contract/wafer-shimmer shockwave rings
      for (let i = ctx3.shockwaves.length - 1; i >= 0; i--) {
        const sw = ctx3.shockwaves[i]!;
        sw.age += dt;
        const p = sw.age / 0.75;
        if (p >= 1) {
          ctx3.shockwavesGroup.remove(sw.mesh);
          sw.mesh.geometry.dispose();
          (sw.mesh.material as THREE.Material).dispose();
          ctx3.shockwaves.splice(i, 1);
          continue;
        }
        sw.mesh.scale.setScalar(0.6 + p * 3.1);
        (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.65;
      }

      // Subtle cleanroom laminar light sweep bars across the campus deck
      for (let i = ctx3.cleanSweeps.length - 1; i >= 0; i--) {
        const cs = ctx3.cleanSweeps[i]!;
        cs.age += dt;
        const p = cs.age / 0.9;
        if (p >= 1) {
          ctx3.shockwavesGroup.remove(cs.mesh);
          cs.mesh.geometry.dispose();
          (cs.mesh.material as THREE.Material).dispose();
          ctx3.cleanSweeps.splice(i, 1);
          continue;
        }
        cs.mesh.position.x = -8.5 + p * 17.0;
        (cs.mesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(p * Math.PI) * 0.34;
      }

      // Smooth 3D hover reticle tracking cursor tile
      if (ctx3.hoverTile) {
        const hp = gridToWorld(ctx3.hoverTile.x, ctx3.hoverTile.y);
        ctx3.hoverReticle.position.set(hp.x, 0.06, hp.z);
        ctx3.hoverReticle.visible = true;
        const occupied = Boolean(st.grid[ctx3.hoverTile.y]?.[ctx3.hoverTile.x]?.building);
        (ctx3.hoverReticle.material as THREE.MeshBasicMaterial).color.setHex(
          occupied ? 0xfbbf24 : 0x34d399,
        );
      } else {
        ctx3.hoverReticle.visible = false;
      }

      // Animate building rigs
      for (const fan of ctx3.rig.fans) fan.rotation.y += dt * 4.8 * motionScale;
      for (const wafer of ctx3.rig.wafers) wafer.rotation.y += dt * 1.4 * motionScale;
      for (const dish of ctx3.rig.dishes) dish.rotation.y += dt * 0.6 * motionScale;
      for (const l of ctx3.rig.lasers) l.mesh.position.x = Math.sin(elapsed * 2.8 + l.phase) * 0.24;
      for (const c of ctx3.rig.crystals) {
        c.mesh.rotation.y += dt * 1.2 * motionScale;
        c.mesh.position.y = c.baseY + Math.sin(elapsed * 2.2 + c.phase) * 0.09;
      }
      for (const h of ctx3.rig.halos) {
        if (h.health !== 'optimal') {
          const mat = h.mesh.material as THREE.MeshBasicMaterial;
          mat.opacity = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * (h.health === 'critical' ? 7 : 3.5) + h.phase));
        }
      }

      // Animate InstancedMesh 3D conduit flow pulses + diegetic Mindustry backpressure!
      if (ctx3.flowInstanced && ctx3.flowParticles.length > 0) {
        const r = st.resources;
        const pwrStarved = r.powerSupplyMW < r.powerDemandMW;
        const upwStarved = r.upwSupplyML < r.upwDemandML;
        const packFull = r.packagingDemand > r.packagingCapacity * 1.05;
        const dummy = scratchDummy;
        for (let i = 0; i < ctx3.flowParticles.length; i++) {
          const fp = ctx3.flowParticles[i]!;
          const kind = fp.pipe.kind;
          const speedMult =
            (kind === 'power' && pwrStarved) || (kind === 'water' && upwStarved)
              ? 0.22
              : kind === 'wafer' && packFull
                ? 0.14
                : 1.0;
          fp.t = (fp.t + dt * fp.speed * speedMult * motionScale) % 1;
          // Physical backpressure bunching on overhead wafer rail when Packaging is full
          const effT = kind === 'wafer' && packFull ? 0.56 + fp.t * 0.36 : fp.t;
          const pts = fp.pipe.points;
          if (pts.length === 3 && pts[0] && pts[1] && pts[2]) {
            if (effT < 0.5) dummy.position.lerpVectors(pts[0], pts[1], effT * 2);
            else dummy.position.lerpVectors(pts[1], pts[2], (effT - 0.5) * 2);
          }
          dummy.rotation.set(0, elapsed * 2.4 + i, 0);
          dummy.scale.setScalar(fp.scale);
          dummy.updateMatrix();
          ctx3.flowInstanced.setMatrixAt(i, dummy.matrix);
        }
        ctx3.flowInstanced.instanceMatrix.needsUpdate = true;
      }

      // Animate global freight shipping arc pulse along campus perimeter
      if (ctx3.freightPulse) {
        ctx3.freightPulse.t = (ctx3.freightPulse.t + dt * 0.26 * motionScale) % 1;
        ctx3.freightPulse.curve.getPoint(ctx3.freightPulse.t, scratchPoint);
        ctx3.freightPulse.mesh.position.copy(scratchPoint);
      }

      // Animate SimCity perimeter commuter traffic (single InstancedMesh) + 3-car Maglev Express
      if (ctx3.trafficInstanced && ctx3.trafficCars.length > 0) {
        const carDummy = scratchDummy;
        for (let i = 0; i < ctx3.trafficCars.length; i++) {
          const car = ctx3.trafficCars[i]!;
          car.t = (car.t + dt * car.speed * car.dir * motionScale + 1) % 1;
          const pt = samplePerimeterLoop(car.t, car.laneOffset, -0.58);
          carDummy.position.copy(pt.pos);
          carDummy.rotation.set(0, pt.rotY + (car.dir === -1 ? Math.PI : 0), 0);
          carDummy.scale.setScalar(1);
          carDummy.updateMatrix();
          ctx3.trafficInstanced.setMatrixAt(i, carDummy.matrix);
        }
        ctx3.trafficInstanced.instanceMatrix.needsUpdate = true;
      }

      if (ctx3.maglevCars.length > 0) {
        ctx3.maglevT = (ctx3.maglevT + dt * 0.052 * motionScale) % 1;
        for (let c = 0; c < ctx3.maglevCars.length; c++) {
          const segT = (ctx3.maglevT - c * 0.018 + 1) % 1;
          const pt = samplePerimeterLoop(segT, 1.35, 1.0);
          const carMesh = ctx3.maglevCars[c]!;
          carMesh.position.copy(pt.pos);
          carMesh.rotation.set(0, pt.rotY, 0);
        }
      }

      // Rising steam puffs from Cryo-Thermal Chillers (Mega Fans)
      if (!reducedRef.current && ctx3.chillerPositions.length > 0 && ctx3.steams.length < 24 && Math.random() < dt * 3.5) {
        const origin = ctx3.chillerPositions[Math.floor(Math.random() * ctx3.chillerPositions.length)]!;
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.32 }),
        );
        puff.position.set(
          origin.x + (Math.random() - 0.5) * 0.35,
          1.35,
          origin.z + (Math.random() - 0.5) * 0.35,
        );
        ctx3.steamGroup.add(puff);
        ctx3.steams.push({
          mesh: puff,
          vel: new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.85, (Math.random() - 0.5) * 0.25),
          life: 1.25,
        });
      }
      for (let i = ctx3.steams.length - 1; i >= 0; i--) {
        const sm = ctx3.steams[i]!;
        sm.life -= dt;
        if (sm.life <= 0) {
          ctx3.steamGroup.remove(sm.mesh);
          sm.mesh.geometry.dispose();
          (sm.mesh.material as THREE.Material).dispose();
          ctx3.steams.splice(i, 1);
          continue;
        }
        sm.mesh.position.addScaledVector(sm.vel, dt);
        const s = 1 + (1.25 - sm.life) * 1.4;
        sm.mesh.scale.setScalar(s);
        (sm.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, sm.life * 0.24);
      }

      // Defect spark bursts on critical tiles (or during earthquake!)
      if (!reducedRef.current) {
        for (let y = 0; y < GRID_ROWS; y++) {
          for (let x = 0; x < GRID_COLS; x++) {
            const b = st.grid[y]?.[x]?.building;
            const sparkRate = st.activeWeather === 'quake' ? 5.5 : b?.health === 'critical' ? 3.2 : 0;
            if (b && sparkRate > 0 && Math.random() < dt * sparkRate && ctx3.sparks.length < 40) {
              const wpos = gridToWorld(x, y);
              const spark = new THREE.Mesh(
                new THREE.BoxGeometry(0.1, 0.1, 0.1),
                new THREE.MeshBasicMaterial({ color: 0xfb7185 }),
              );
              spark.position.set(wpos.x + (Math.random() - 0.5) * 1.1, 0.95, wpos.z + (Math.random() - 0.5) * 1.1);
              ctx3.sparksGroup.add(spark);
              ctx3.sparks.push({
                mesh: spark,
                vel: new THREE.Vector3((Math.random() - 0.5) * 1.6, 2.0 + Math.random() * 1.4, (Math.random() - 0.5) * 1.6),
                life: 0.65,
              });
            }
          }
        }
      }
      for (let i = ctx3.sparks.length - 1; i >= 0; i--) {
        const sp = ctx3.sparks[i]!;
        sp.life -= dt;
        if (sp.life <= 0) {
          ctx3.sparksGroup.remove(sp.mesh);
          sp.mesh.geometry.dispose();
          (sp.mesh.material as THREE.Material).dispose();
          ctx3.sparks.splice(i, 1);
          continue;
        }
        sp.mesh.position.addScaledVector(sp.vel, dt);
        sp.vel.y -= dt * 3.0;
        sp.mesh.scale.setScalar(Math.max(0.1, sp.life * 1.5));
      }

      // Selection ring & Turn-1 recommended beacon
      if (selRef.current) {
        const p = gridToWorld(selRef.current.x, selRef.current.y);
        ctx3.selectionRing.position.set(p.x, 0.07, p.z);
        ctx3.selectionRing.visible = true;
      } else {
        ctx3.selectionRing.visible = false;
      }

      const rec = recRef.current;
      if (rec && !st.grid[rec.y]?.[rec.x]?.building) {
        const p = gridToWorld(rec.x, rec.y);
        ctx3.beaconGroup.position.set(p.x, 0, p.z);
        ctx3.beaconGroup.visible = true;
        const pulse = 1 + Math.sin(elapsed * 4.2) * 0.1;
        ctx3.beaconGroup.scale.set(pulse, 1, pulse);
      } else {
        ctx3.beaconGroup.visible = false;
      }

      // Hover ghost 3D preview + glowing emerald Hover Adjacency Synergy Arcs!
      const hTile = ctx3.hoverTile;
      const wantsGhost = Boolean(hTile && !st.grid[hTile.y]?.[hTile.x]?.building);
      const nextGhostKey = wantsGhost && hTile ? `${toolRef.current}_${hTile.x}_${hTile.y}` : '';
      if (nextGhostKey !== ctx3.ghostKey) {
        ctx3.ghostKey = nextGhostKey;
        disposeObject3D(ctx3.ghostGroup);
        ctx3.ghostGroup.clear();
        if (wantsGhost && hTile) {
          const dummyRig: AnimatedRig = { fans: [], lasers: [], crystals: [], dishes: [], wafers: [], halos: [] };
          const gMesh = createBuildingMesh3D(toolRef.current, 1, 'optimal', dummyRig, 0, true);
          const pos = gridToWorld(hTile.x, hTile.y);
          gMesh.position.copy(pos);
          ctx3.ghostGroup.add(gMesh);

          // Draw bright emerald synergy arcs to orthogonal neighbors granting adjacency bonus
          const synergies = new Set(BUILDINGS[toolRef.current].adjacencySynergies);
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const nx = hTile.x + (dx ?? 0);
            const ny = hTile.y + (dy ?? 0);
            const nb = st.grid[ny]?.[nx]?.building;
            if (nb && synergies.has(nb.type)) {
              const nbPos = gridToWorld(nx, ny);
              const arc = new THREE.QuadraticBezierCurve3(
                new THREE.Vector3(pos.x, 0.9, pos.z),
                new THREE.Vector3((pos.x + nbPos.x) / 2, 1.9, (pos.z + nbPos.z) / 2),
                new THREE.Vector3(nbPos.x, 0.9, nbPos.z),
              );
              const line = new THREE.Line(
                new THREE.BufferGeometry().setFromPoints(arc.getPoints(16)),
                new THREE.LineBasicMaterial({ color: 0x34d399 }),
              );
              ctx3.ghostGroup.add(line);
            }
          }
        }
      }

      if (ctx3.composer && !reducedRef.current && qualityRef.current === 'high') {
        ctx3.composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // Report smoothed frame-time ms once every ~0.5s for Dev Perf HUD
      if (Math.floor(elapsed * 2) !== Math.floor((elapsed - dt * motionScale) * 2)) {
        frameCbRef.current?.(Number((dt * 1000).toFixed(1)));
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('wafer:gamepad-cam', onGamepadCam);
      disposeObject3D(scene);
      bloomPass?.dispose();
      composer?.dispose();
      renderer.dispose();
      threeRef.current = null;
    };
  }, []);

  // Apply dynamic 3D Quality Preset (Low / Balanced / High) without recreating WebGL context
  useEffect(() => {
    const ctx3 = threeRef.current;
    if (!ctx3) return;
    const dprCap = qualityPreset === 'low' ? 1.0 : qualityPreset === 'balanced' ? 1.5 : 2.0;
    ctx3.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    ctx3.sunLight.castShadow = qualityPreset !== 'low';
  }, [qualityPreset]);

  // One-click Photo Mode PNG Snapshot capture
  useEffect(() => {
    if (captureTrigger === 0 || !threeRef.current) return;
    try {
      const dataUrl = threeRef.current.renderer.domElement.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `wafer-state-campus-Q${stateRef.current.quarter}.png`;
      a.click();
    } catch {
      // Safe fallback
    }
  }, [captureTrigger]);

  // Sync buildings, 3D conduit tubes, freight arc, thermal overlay, earthquake trigger, and floating popups
  useEffect(() => {
    const ctx3 = threeRef.current;
    if (!ctx3) return;

    const theme = getRegionLightingTheme(state.regionId);
    const inSpaceEra =
      state.unlockedTechs.includes('space_leo_sat') || state.regionId === 'lunar-ridge';
    ctx3.scene.background = new THREE.Color(inSpaceEra ? 0x040712 : theme.bg);
    ctx3.scene.fog = new THREE.FogExp2(inSpaceEra ? 0x050918 : theme.fog, 0.015);
    ctx3.sunLight.color.setHex(theme.sunColor);
    ctx3.hemiLight.color.setHex(theme.hemiSky);
    ctx3.hemiLight.groundColor.setHex(theme.hemiGround);
    ctx3.rimLight.color.setHex(inSpaceEra ? 0x38bdf8 : theme.rimColor);
    (ctx3.deckMesh.material as THREE.MeshStandardMaterial).color.setHex(theme.deckColor);
    (ctx3.apronMesh.material as THREE.MeshStandardMaterial).color.setHex(theme.apronColor);
    (ctx3.surroundMesh.material as THREE.MeshStandardMaterial).color.setHex(theme.surroundColor);
    (ctx3.borderLine.material as THREE.LineBasicMaterial).color.set(accentColorHex || '#38bdf8');

    // Diegetic Milestone 9 Reward Cues (cleanroom light sweep, contract halo pulse, silicon-wafer shimmer)
    const cue = state.lastRewardCue;
    if (cue && cue.seq !== ctx3.lastCueSeq) {
      ctx3.lastCueSeq = cue.seq;
      if (!reducedRef.current) {
        if (cue.kind === 'clean_batch') {
          const sweepBar = new THREE.Mesh(
            new THREE.PlaneGeometry(1.4, GRID_ROWS * TILE_PITCH + 1.2),
            new THREE.MeshBasicMaterial({
              color: 0x34d399,
              transparent: true,
              opacity: 0.32,
              side: THREE.DoubleSide,
            }),
          );
          sweepBar.rotation.x = -Math.PI / 2;
          sweepBar.position.set(-8.5, 0.085, 0);
          ctx3.shockwavesGroup.add(sweepBar);
          ctx3.cleanSweeps.push({ mesh: sweepBar, age: 0 });
        } else if (cue.kind === 'contract_complete') {
          const halo = new THREE.Mesh(
            new THREE.RingGeometry(1.4, 1.85, 36),
            new THREE.MeshBasicMaterial({
              color: 0xfbbf24,
              transparent: true,
              opacity: 0.65,
              side: THREE.DoubleSide,
            }),
          );
          halo.rotation.x = -Math.PI / 2;
          halo.position.set(0, 0.1, 0);
          ctx3.shockwavesGroup.add(halo);
          ctx3.shockwaves.push({ mesh: halo, age: 0 });
        } else if (cue.kind === 'node_breakthrough') {
          // Confetti-free concentric silicon-wafer optical diffraction shimmer
          for (const [idx, hex] of [
            [0, 0x22d3ee],
            [1, 0xa78bfa],
          ] as const) {
            const waferRing = new THREE.Mesh(
              new THREE.RingGeometry(1.1 + idx * 0.65, 1.38 + idx * 0.65, 48),
              new THREE.MeshBasicMaterial({
                color: hex,
                transparent: true,
                opacity: 0.68,
                side: THREE.DoubleSide,
              }),
            );
            waferRing.rotation.x = -Math.PI / 2;
            waferRing.position.set(0, 0.11 + idx * 0.01, 0);
            ctx3.shockwavesGroup.add(waferRing);
            ctx3.shockwaves.push({ mesh: waferRing, age: idx * 0.08 });
          }
        }
      }
    }

    if (state.activeWeather === 'quake') {
      ctx3.quakeIntensity = 0.65;
    }

    // Sync distinct regional 3D horizon landmarks (Lunar Earthrise, Alpine peaks, Desert mesas, Aurora, Harbor)
    if (ctx3.landmarksRegionId !== state.regionId) {
      disposeObject3D(ctx3.landmarksGroup);
      ctx3.landmarksGroup.clear();
      ctx3.landmarksGroup.add(createRegionLandmarks3D(state.regionId));
      ctx3.landmarksRegionId = state.regionId;
    }

    disposeObject3D(ctx3.buildingsGroup);
    disposeObject3D(ctx3.conduitsGroup);
    disposeObject3D(ctx3.flowGroup);
    disposeObject3D(ctx3.freightGroup);
    ctx3.buildingsGroup.clear();
    ctx3.conduitsGroup.clear();
    ctx3.flowGroup.clear();
    ctx3.freightGroup.clear();
    ctx3.flowInstanced = null;
    ctx3.flowParticles = [];
    ctx3.chillerPositions = [];
    ctx3.popIns = [];
    ctx3.rig.fans = [];
    ctx3.rig.lasers = [];
    ctx3.rig.crystals = [];
    ctx3.rig.dishes = [];
    ctx3.rig.wafers = [];
    ctx3.rig.halos = [];

    const isInitialLoad = ctx3.knownBuildingKeys.size === 0;
    const nextKnownKeys = new Set<string>();
    const bList: { x: number; y: number; type: BuildingType }[] = [];
    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const b = state.grid[y]?.[x]?.building;
        if (!b) continue;
        bList.push({ x, y, type: b.type });
        const bKey = `${x}_${y}_${b.type}_${b.level}`;
        nextKnownKeys.add(bKey);
        const mesh = createBuildingMesh3D(b.type, b.level, b.health, ctx3.rig, x * 1.3 + y * 0.9);
        if (thermalOverlay) {
          applyThermalOverlayToBuilding(mesh, b.type, b.health);
        }
        const pos = gridToWorld(x, y);
        mesh.position.copy(pos);
        ctx3.buildingsGroup.add(mesh);
        if (!isInitialLoad && !ctx3.knownBuildingKeys.has(bKey) && !reducedRef.current) {
          mesh.scale.set(1, 0.35, 1);
          ctx3.popIns.push({ mesh, age: 0 });
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.65, 0.85, 28),
            new THREE.MeshBasicMaterial({
              color: b.level > 1 ? 0x38bdf8 : 0x34d399,
              transparent: true,
              opacity: 0.72,
              side: THREE.DoubleSide,
            }),
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(pos.x, 0.09, pos.z);
          ctx3.shockwavesGroup.add(ring);
          ctx3.shockwaves.push({ mesh: ring, age: 0 });
        }
        if (b.type === 'cooling_tower') ctx3.chillerPositions.push(pos.clone());
      }
    }
    ctx3.knownBuildingKeys = nextKnownKeys;

    // Build real 3D tubular conduits + traveling pulses
    const pipes: ConduitPipe[] = [];
    const powerSrc = bList.filter((b) => b.type === 'power_substation');
    const waterSrc = bList.filter((b) => b.type === 'upw_plant');
    const lithos = bList.filter((b) => b.type === 'litho_bay');
    const waferTargets = bList.filter(
      (b) => b.type === 'packaging_fab' || b.type === 'metrology_lab' || b.type === 'rd_lab',
    );

    const pushPipe = (
      a: { x: number; y: number },
      b: { x: number; y: number },
      kind: ConduitPipe['kind'],
      yHeight: number,
      offset: number,
    ) => {
      const p0 = gridToWorld(a.x, a.y);
      const p2 = gridToWorld(b.x, b.y);
      p0.y = yHeight;
      p2.y = yHeight;
      p0.x += offset;
      p2.x += offset;
      const p1 = new THREE.Vector3(p2.x, yHeight, p0.z);
      pipes.push({ kind, points: [p0, p1, p2] });
    };

    for (const src of powerSrc) {
      for (const dst of bList) {
        if (dst.type !== 'power_substation' && Math.abs(src.x - dst.x) + Math.abs(src.y - dst.y) <= 3) {
          pushPipe(src, dst, 'power', 0.14, -0.18);
        }
      }
    }
    for (const src of waterSrc) {
      for (const dst of bList) {
        if (dst.type === 'litho_bay' || dst.type === 'cooling_tower' || dst.type === 'packaging_fab') {
          pushPipe(src, dst, 'water', 0.22, 0.18);
        }
      }
    }
    for (const src of lithos) {
      for (const dst of waferTargets) {
        pushPipe(src, dst, 'wafer', 1.4, 0);
      }
    }

    // Batch all conduit flow beads / FOUP shuttles into a single InstancedMesh draw call!
    for (let i = 0; i < pipes.length; i++) {
      const pipe = pipes[i]!;
      const col = pipe.kind === 'power' ? 0xfbbf24 : pipe.kind === 'water' ? 0x22d3ee : 0xc084fc;
      const tube = createConduitTubeMesh(pipe.points, pipe.kind === 'wafer' ? 0.032 : 0.042, col, 0.45);
      ctx3.conduitsGroup.add(tube);
    }

    if (pipes.length > 0) {
      const instGeom = new THREE.OctahedronGeometry(0.12, 1);
      const instMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const instMesh = new THREE.InstancedMesh(instGeom, instMat, pipes.length);
      const tmpColor = new THREE.Color();
      for (let i = 0; i < pipes.length; i++) {
        const pipe = pipes[i]!;
        tmpColor.setHex(
          pipe.kind === 'power' ? 0xfde047 : pipe.kind === 'water' ? 0x67e8f9 : 0xf3e8ff,
        );
        instMesh.setColorAt(i, tmpColor);
        ctx3.flowParticles.push({
          pipe,
          t: (i * 0.29) % 1,
          speed: pipe.kind === 'power' ? 0.56 : pipe.kind === 'water' ? 0.36 : 0.28,
          scale: pipe.kind === 'wafer' ? 1.25 : 0.9,
        });
      }
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
      ctx3.flowGroup.add(instMesh);
      ctx3.flowInstanced = instMesh;
    }

    // Animated external freight logistics arc on campus edge (Air / Ocean / Secure Rail)
    const lane = state.logistics?.activeLane ?? 'secure_rail';
    const arcColor =
      lane === 'air_freight' ? 0x38bdf8 : lane === 'ocean_container' ? 0x2563eb : 0xf59e0b;
    const arcHeight = lane === 'air_freight' ? 5.2 : lane === 'ocean_container' ? 0.4 : 1.1;
    const freightCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-10.5, 0.3, 8.2),
      new THREE.Vector3(0, arcHeight, 9.6),
      new THREE.Vector3(10.5, 0.3, 8.2),
    );
    const arcLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(freightCurve.getPoints(32)),
      new THREE.LineBasicMaterial({ color: arcColor, transparent: true, opacity: 0.5 }),
    );
    ctx3.freightGroup.add(arcLine);

    const shuttle = new THREE.Mesh(
      lane === 'air_freight'
        ? new THREE.ConeGeometry(0.18, 0.52, 6)
        : new THREE.BoxGeometry(0.45, 0.22, 0.24),
      new THREE.MeshBasicMaterial({ color: arcColor }),
    );
    if (lane === 'air_freight') shuttle.rotation.z = -Math.PI / 2;
    ctx3.freightGroup.add(shuttle);
    ctx3.freightPulse = { mesh: shuttle, curve: freightCurve, t: 0 };

    // Project diegetic Mindustry-inspired starved-input roof badges over strained/critical 3D buildings
    if (containerRef.current) {
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      ctx3.camera.updateMatrixWorld();
      const r = state.resources;
      const nextBadges: RoofBadge[] = [];
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const b = state.grid[y]?.[x]?.building;
          if (!b || b.health === 'optimal') continue;
          if (nextBadges.length >= 4) break;
          let glyph = '🔥';
          let label = 'HOT';
          let fixType: BuildingType = 'cooling_tower';
          if (r.powerSupplyMW < r.powerDemandMW) {
            glyph = '⚡';
            label = 'NO PWR';
            fixType = 'power_substation';
          } else if (r.upwSupplyML < r.upwDemandML) {
            glyph = '💧';
            label = 'DRY UPW';
            fixType = 'upw_plant';
          } else if (r.coolingCapacity < r.thermalLoad) {
            glyph = '🔥';
            label = 'TOO HOT';
            fixType = 'cooling_tower';
          } else if (b.type === 'packaging_fab' && r.packagingDemand > r.packagingCapacity) {
            glyph = '📦';
            label = 'PACK FULL';
            fixType = 'packaging_fab';
          } else {
            glyph = '💨';
            label = 'DUSTY';
            fixType = 'cleanroom_hepa';
          }
          const pos = gridToWorld(x, y);
          pos.y = 1.65;
          pos.project(ctx3.camera);
          nextBadges.push({
            key: `rb_${x}_${y}_${label}`,
            left: Math.max(44, Math.min(w - 44, ((pos.x + 1) / 2) * w)),
            top: Math.max(30, Math.min(h - 36, ((-pos.y + 1) / 2) * h)),
            glyph,
            label,
            fixType,
            tone: b.health === 'critical' ? 'danger' : 'warn',
          });
        }
      }
      setRoofBadges(nextBadges);
    }

    // Floating 3D-projected feedback popups
    if (state.visualCues.length > 0 && containerRef.current) {
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      ctx3.camera.updateMatrixWorld();
      const nextPopups: ProjectedPopup[] = state.visualCues.map((cue, idx) => {
        const pos = gridToWorld(cue.x, cue.y);
        pos.y = 1.9 + idx * 0.36;
        pos.project(ctx3.camera);
        return {
          id: cue.id,
          text: cue.text,
          tone: cue.tone,
          left: Math.max(56, Math.min(w - 56, ((pos.x + 1) / 2) * w)),
          top: Math.max(40, Math.min(h - 40, ((-pos.y + 1) / 2) * h)),
        };
      });
      setPopups(nextPopups);
      const timer = setTimeout(() => setPopups([]), 2200);
      return () => clearTimeout(timer);
    }
  }, [state, thermalOverlay]);

  if (webglFailed) {
    return (
      <Campus2D
        state={state}
        selectedTool={selectedTool}
        selectedTile={selectedTile}
        recommendedBuild={recommendedBuild}
        reducedMotion={reducedMotion}
        accentColorHex={accentColorHex}
        onTileClick={onTileClick}
      />
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      <div ref={containerRef} className="h-full w-full cursor-pointer" />

      {/* WebGL Context-Loss Recovery Banner (safe GPU fallback for older Android / suspended tabs) */}
      {contextLost && (
        <div
          role="alert"
          className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md"
        >
          <div className="max-w-sm rounded-2xl border border-amber-400/50 bg-[#0b1322] p-5 text-center shadow-2xl space-y-3">
            <h3 className="text-sm font-extrabold text-amber-200">
              3D GPU Context Interrupted
            </h3>
            <p className="text-xs text-slate-300">
              Your device paused WebGL graphics (common after tab sleep or GPU reset). Switch to
              2D Tactical Blueprint Mode seamlessly or retry 3D.
            </p>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setWebglFailed(true);
                  onFallbackTo2D?.();
                }}
                className="rounded-lg bg-cyan-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-cyan-500"
              >
                Switch to 2D Mode
              </button>
              <button
                type="button"
                onClick={() => setContextLost(false)}
                className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 hover:border-cyan-400"
              >
                Wait / Retry 3D
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Supply bottleneck / Weather alert badge overlay */}
      {!photoMode && (state.supplyBottlenecks.length > 0 || state.activeWeather !== 'clear') && (
        <div className="pointer-events-none absolute left-3 bottom-11 z-20 flex flex-wrap gap-1.5">
          {state.activeWeather !== 'clear' && (
            <span className="rounded-full border border-amber-400/60 bg-amber-950/85 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-amber-200 backdrop-blur-md">
              Weather: {state.activeWeather}
            </span>
          )}
          {state.supplyBottlenecks.map((b) => (
            <span
              key={b}
              className="rounded-full border border-rose-400/60 bg-rose-950/85 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-200 backdrop-blur-md"
            >
              Stalled: Waiting on {b}
            </span>
          ))}
        </div>
      )}

      {/* Clickable Diegetic Starved-Input Roof Badges (Mindustry-inspired bottleneck visibility) */}
      {!photoMode &&
        roofBadges.map((rb) => (
          <button
            key={rb.key}
            type="button"
            onClick={() => onEquipFix?.(rb.fixType)}
            title={`Click to equip ${BUILDINGS[rb.fixType].nickname} to fix ${rb.label}`}
            className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-md border px-1.5 py-0.5 font-mono text-[9.5px] font-extrabold shadow-lg backdrop-blur-sm transition hover:scale-105 ${
              rb.tone === 'danger'
                ? 'border-rose-400/80 bg-rose-950/90 text-rose-100 animate-pulse'
                : 'border-amber-400/80 bg-amber-950/90 text-amber-100'
            }`}
            style={{ left: rb.left, top: rb.top }}
          >
            {rb.glyph} {rb.label}
          </button>
        ))}

      {hoverLabel && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-lg border border-cyan-400/40 bg-slate-950/90 px-2.5 py-1 text-[11px] font-semibold text-slate-100 shadow-lg backdrop-blur-md whitespace-nowrap"
          style={{ left: hoverLabel.left, top: hoverLabel.top }}
        >
          {hoverLabel.text}
        </div>
      )}

      {popups.map((p) => (
        <div
          key={p.id}
          className={`pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 rounded-full border px-2.5 py-0.5 text-xs font-bold shadow-lg backdrop-blur-sm animate-bounce ${
            p.tone === 'positive'
              ? 'border-emerald-400/60 bg-emerald-950/90 text-emerald-200'
              : p.tone === 'danger'
                ? 'border-rose-400/70 bg-rose-950/90 text-rose-200'
                : p.tone === 'warning'
                  ? 'border-amber-400/60 bg-amber-950/90 text-amber-200'
                  : 'border-cyan-400/60 bg-slate-900/90 text-cyan-200'
          }`}
          style={{ left: p.left, top: p.top }}
        >
          {p.text}
        </div>
      ))}

      {!photoMode && (
        <div className="pointer-events-none absolute bottom-2.5 left-3 hidden items-center gap-3 rounded-lg border border-slate-700/60 bg-slate-950/75 px-2.5 py-1 text-[10px] text-slate-300 backdrop-blur-md md:flex">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rotate-45 bg-amber-300" /> Power
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-cyan-300" /> UPW Water
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-sm bg-violet-300" /> Wafer FOUPs
        </span>
        <span className="text-slate-500">|</span>
        <span className="text-slate-400">Right-Drag Orbit · Middle/Alt-Drag Pan · Scroll/Pinch Zoom</span>
      </div>
      )}
    </div>
  );
};
