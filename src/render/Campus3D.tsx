import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { BUILDINGS } from '../sim/buildings';
import { getEffectiveBuildCostM } from '../sim/engine';
import type { BuildingType, GameState } from '../sim/types';
import { GRID_COLS, GRID_ROWS } from '../sim/types';
import {
  type AnimatedRig,
  TILE_PITCH,
  TILE_SIZE,
  createBuildingMesh3D,
  getPadBonusColor,
  getRegionLightingTheme,
  gridToWorld,
} from './fabScene3D';
import { Campus2D } from './Campus2D';

export type CameraPreset = 'iso' | 'cinematic' | 'top';

interface Campus3DProps {
  state: GameState;
  selectedTool: BuildingType;
  selectedTile: { x: number; y: number } | null;
  recommendedBuild?: { type: BuildingType; x: number; y: number };
  reducedMotion: boolean;
  cameraPreset: CameraPreset;
  onTileClick: (x: number, y: number) => void;
  onTileHover?: (tile: { x: number; y: number } | null) => void;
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
  reducedMotion,
  cameraPreset,
  onTileClick,
  onTileHover,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [popups, setPopups] = useState<ProjectedPopup[]>([]);
  const [hoverLabel, setHoverLabel] = useState<{
    x: number;
    y: number;
    left: number;
    top: number;
    text: string;
  } | null>(null);

  // Refs synced from latest props for the rAF loop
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
  const clickCbRef = useRef(onTileClick);
  clickCbRef.current = onTileClick;
  const hoverCbRef = useRef(onTileHover);
  hoverCbRef.current = onTileHover;

  // Camera spherical orbit targets
  const camTargetRef = useRef({
    yaw: Math.PI * 0.23,
    pitch: 0.72,
    distance: 21.5,
    panX: 0,
    panZ: 0,
  });
  const camCurrentRef = useRef({ ...camTargetRef.current });

  // Apply camera presets smoothly
  useEffect(() => {
    if (cameraPreset === 'iso') {
      camTargetRef.current = { yaw: Math.PI * 0.23, pitch: 0.72, distance: 21.5, panX: 0, panZ: 0 };
    } else if (cameraPreset === 'cinematic') {
      camTargetRef.current = { yaw: Math.PI * 0.16, pitch: 0.44, distance: 17.5, panX: 0, panZ: 0.6 };
    } else if (cameraPreset === 'top') {
      camTargetRef.current = { yaw: 0.001, pitch: 1.42, distance: 20.5, panX: 0, panZ: 0 };
    }
  }, [cameraPreset]);

  // Persistent Three.js handles
  const threeRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    buildingsGroup: THREE.Group;
    conduitsGroup: THREE.Group;
    flowGroup: THREE.Group;
    sparksGroup: THREE.Group;
    ghostGroup: THREE.Group;
    beaconGroup: THREE.Group;
    selectionRing: THREE.Mesh;
    tileHitMeshes: THREE.Mesh[];
    deckMesh: THREE.Mesh;
    apronMesh: THREE.Mesh;
    surroundMesh: THREE.Mesh;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    rimLight: THREE.PointLight;
    rig: AnimatedRig;
    flowParticles: {
      mesh: THREE.Mesh;
      pipe: ConduitPipe;
      t: number;
      speed: number;
    }[];
    sparks: {
      mesh: THREE.Mesh;
      vel: THREE.Vector3;
      life: number;
    }[];
    hoverTile: { x: number; y: number } | null;
    ghostKey: string;
  } | null>(null);

  // Initialize WebGL Scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const theme = getRegionLightingTheme(stateRef.current.regionId);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(theme.bg);
    scene.fog = new THREE.FogExp2(theme.fog, 0.017);

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(240, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 160);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';

    // 3-point + hemisphere Unreal-style lighting rig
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

    const rimLight = new THREE.PointLight(theme.rimColor, 18, 42, 1.6);
    rimLight.position.set(-12, 8, -10);
    scene.add(rimLight);

    // Regional surround plane + floating megafab plateau
    const surroundMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(32, 36, 1.6, 48),
      new THREE.MeshStandardMaterial({
        color: theme.surroundColor,
        roughness: 0.85,
        metalness: 0.15,
      }),
    );
    surroundMesh.position.y = -1.55;
    surroundMesh.receiveShadow = true;
    scene.add(surroundMesh);

    const campusW = GRID_COLS * TILE_PITCH + 1.8;
    const campusD = GRID_ROWS * TILE_PITCH + 1.8;

    const apronMesh = new THREE.Mesh(
      new THREE.BoxGeometry(campusW + 1.0, 0.72, campusD + 1.0),
      new THREE.MeshStandardMaterial({
        color: theme.apronColor,
        roughness: 0.45,
        metalness: 0.55,
      }),
    );
    apronMesh.position.y = -0.46;
    apronMesh.receiveShadow = true;
    scene.add(apronMesh);

    const deckMesh = new THREE.Mesh(
      new THREE.BoxGeometry(campusW, 0.24, campusD),
      new THREE.MeshStandardMaterial({
        color: theme.deckColor,
        roughness: 0.38,
        metalness: 0.48,
      }),
    );
    deckMesh.position.y = -0.14;
    deckMesh.receiveShadow = true;
    scene.add(deckMesh);

    // Subtle glowing perimeter frame around the cleanroom megafab deck
    const borderEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(campusW + 0.08, 0.26, campusD + 0.08));
    const borderLine = new THREE.LineSegments(
      borderEdges,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 }),
    );
    borderLine.position.y = -0.12;
    scene.add(borderLine);

    // Interactive 8x6 build pads
    const tileHitMeshes: THREE.Mesh[] = [];
    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const pos = gridToWorld(x, y);
        const padMat = new THREE.MeshStandardMaterial({
          color: (x + y) % 2 === 0 ? 0x16243a : 0x121e31,
          roughness: 0.42,
          metalness: 0.45,
        });
        const pad = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 0.08, TILE_SIZE), padMat);
        pad.position.set(pos.x, -0.01, pos.z);
        pad.receiveShadow = true;
        pad.userData = { gx: x, gy: y };
        scene.add(pad);
        tileHitMeshes.push(pad);

        // Subtle pad bonus marker ring
        const tile = stateRef.current.grid[y]?.[x];
        const bonusCol = tile ? getPadBonusColor(tile.padBonus) : null;
        if (bonusCol !== null) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(TILE_SIZE * 0.28, TILE_SIZE * 0.36, 20),
            new THREE.MeshBasicMaterial({
              color: bonusCol,
              transparent: true,
              opacity: 0.48,
              side: THREE.DoubleSide,
            }),
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(pos.x, 0.045, pos.z);
          scene.add(ring);
        }
      }
    }

    // Selection ring highlight
    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(TILE_SIZE * 0.48, TILE_SIZE * 0.56, 4),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
      }),
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.rotation.z = Math.PI / 4;
    selectionRing.position.y = 0.06;
    selectionRing.visible = false;
    scene.add(selectionRing);

    // Turn-1 / Advisor recommended tile holographic beacon
    const beaconGroup = new THREE.Group();
    const beaconRing = new THREE.Mesh(
      new THREE.RingGeometry(TILE_SIZE * 0.34, TILE_SIZE * 0.46, 24),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    beaconRing.rotation.x = -Math.PI / 2;
    beaconRing.position.y = 0.08;
    beaconGroup.add(beaconRing);

    const beaconBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.55, 2.4, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      }),
    );
    beaconBeam.position.y = 1.25;
    beaconGroup.add(beaconBeam);
    beaconGroup.visible = false;
    scene.add(beaconGroup);

    const buildingsGroup = new THREE.Group();
    const conduitsGroup = new THREE.Group();
    const flowGroup = new THREE.Group();
    const sparksGroup = new THREE.Group();
    const ghostGroup = new THREE.Group();
    scene.add(conduitsGroup, buildingsGroup, flowGroup, sparksGroup, ghostGroup);

    const rig: AnimatedRig = {
      fans: [],
      lasers: [],
      crystals: [],
      dishes: [],
      wafers: [],
      halos: [],
    };

    threeRef.current = {
      scene,
      camera,
      renderer,
      buildingsGroup,
      conduitsGroup,
      flowGroup,
      sparksGroup,
      ghostGroup,
      beaconGroup,
      selectionRing,
      tileHitMeshes,
      deckMesh,
      apronMesh,
      surroundMesh,
      sunLight,
      hemiLight,
      rimLight,
      rig,
      flowParticles: [],
      sparks: [],
      hoverTile: null,
      ghostKey: '',
    };

    // Pointer interaction (left click = select/build, right drag or shift-drag = orbit, wheel = zoom)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isOrbiting = false;
    let pointerDownPos = { x: 0, y: 0 };
    let lastDrag = { x: 0, y: 0 };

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
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lastDrag = { x: e.clientX, y: e.clientY };
      if (e.button === 2 || e.button === 1 || e.shiftKey) {
        isOrbiting = true;
        renderer.domElement.setPointerCapture(e.pointerId);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isOrbiting) {
        const dx = e.clientX - lastDrag.x;
        const dy = e.clientY - lastDrag.y;
        lastDrag = { x: e.clientX, y: e.clientY };
        camTargetRef.current.yaw -= dx * 0.0075;
        camTargetRef.current.pitch = Math.max(
          0.32,
          Math.min(1.45, camTargetRef.current.pitch + dy * 0.0065),
        );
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
            x: hit.x,
            y: hit.y,
            left: e.clientX - rect.left,
            top: e.clientY - rect.top - 16,
            text: `${def.nickname} · T${t.building.level} (${def.name})`,
          });
        } else {
          const def = BUILDINGS[toolRef.current];
          const cost = getEffectiveBuildCostM(stateRef.current, toolRef.current);
          const padText =
            t && t.padBonus !== 'none'
              ? ` · Site Bonus: ${t.padBonus.replace('_', ' ')}`
              : '';
          setHoverLabel({
            x: hit.x,
            y: hit.y,
            left: e.clientX - rect.left,
            top: e.clientY - rect.top - 16,
            text: `Build ${def.nickname} ($${cost}M)${padText}`,
          });
        }
      } else {
        setHoverLabel(null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isOrbiting) {
        isOrbiting = false;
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
      camTargetRef.current.distance = Math.max(
        11.5,
        Math.min(34, camTargetRef.current.distance + e.deltaY * 0.012),
      );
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
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    const resizeObs = new ResizeObserver(() => {
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObs.observe(container);

    // Main 60fps animation loop
    let rafId = 0;
    let prevTs = performance.now();
    let elapsed = 0;

    const animate = (ts: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (ts - prevTs) / 1000);
      prevTs = ts;
      const motionScale = reducedRef.current ? 0.15 : 1.0;
      elapsed += dt * motionScale;

      const ctx3 = threeRef.current;
      if (!ctx3) return;

      // Smooth spring-damped camera orbit
      const lerpFactor = Math.min(1, dt * 8.5);
      const cur = camCurrentRef.current;
      const tgt = camTargetRef.current;
      cur.yaw += (tgt.yaw - cur.yaw) * lerpFactor;
      cur.pitch += (tgt.pitch - cur.pitch) * lerpFactor;
      cur.distance += (tgt.distance - cur.distance) * lerpFactor;
      cur.panX += (tgt.panX - cur.panX) * lerpFactor;
      cur.panZ += (tgt.panZ - cur.panZ) * lerpFactor;

      const horiz = Math.cos(cur.pitch) * cur.distance;
      camera.position.set(
        cur.panX + Math.sin(cur.yaw) * horiz,
        Math.sin(cur.pitch) * cur.distance,
        cur.panZ + Math.cos(cur.yaw) * horiz,
      );
      camera.lookAt(cur.panX, 0.35, cur.panZ);

      // Animate building rigs (chiller fans, EUV lasers, R&D crystals, wafers, dishes, status halos)
      for (const fan of ctx3.rig.fans) fan.rotation.y += dt * 4.5 * motionScale;
      for (const wafer of ctx3.rig.wafers) wafer.rotation.y += dt * 1.4 * motionScale;
      for (const dish of ctx3.rig.dishes) dish.rotation.y += dt * 0.55 * motionScale;
      for (const l of ctx3.rig.lasers) {
        l.mesh.position.x = Math.sin(elapsed * 2.8 + l.phase) * 0.24;
      }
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

      // Animate colorblind-safe conduit flow particles (amber bolt prisms, cyan water spheres, hexagonal wafer pods)
      for (const fp of ctx3.flowParticles) {
        fp.t = (fp.t + dt * fp.speed * motionScale) % 1;
        const pts = fp.pipe.points;
        if (pts.length === 3) {
          const [p0, p1, p2] = pts;
          if (fp.t < 0.5 && p0 && p1) {
            fp.mesh.position.lerpVectors(p0, p1, fp.t * 2);
          } else if (p1 && p2) {
            fp.mesh.position.lerpVectors(p1, p2, (fp.t - 0.5) * 2);
          }
        }
        fp.mesh.rotation.y += dt * 2.4 * motionScale;
      }

      // Defect sparks on critical tiles
      if (!reducedRef.current) {
        for (let y = 0; y < GRID_ROWS; y++) {
          for (let x = 0; x < GRID_COLS; x++) {
            const b = stateRef.current.grid[y]?.[x]?.building;
            if (b && b.health === 'critical' && Math.random() < dt * 3.2 && ctx3.sparks.length < 36) {
              const wpos = gridToWorld(x, y);
              const spark = new THREE.Mesh(
                new THREE.BoxGeometry(0.09, 0.09, 0.09),
                new THREE.MeshBasicMaterial({ color: 0xfb7185 }),
              );
              spark.position.set(
                wpos.x + (Math.random() - 0.5) * 1.1,
                0.9,
                wpos.z + (Math.random() - 0.5) * 1.1,
              );
              ctx3.sparksGroup.add(spark);
              ctx3.sparks.push({
                mesh: spark,
                vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, 1.8 + Math.random() * 1.4, (Math.random() - 0.5) * 1.4),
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
        sp.vel.y -= dt * 2.8;
        sp.mesh.scale.setScalar(Math.max(0.1, sp.life * 1.5));
      }

      // Selection ring
      if (selRef.current) {
        const p = gridToWorld(selRef.current.x, selRef.current.y);
        ctx3.selectionRing.position.set(p.x, 0.07, p.z);
        ctx3.selectionRing.visible = true;
      } else {
        ctx3.selectionRing.visible = false;
      }

      // Recommended Turn-1 / Advisor build beacon
      const rec = recRef.current;
      if (rec && !stateRef.current.grid[rec.y]?.[rec.x]?.building) {
        const p = gridToWorld(rec.x, rec.y);
        ctx3.beaconGroup.position.set(p.x, 0, p.z);
        ctx3.beaconGroup.visible = true;
        const pulse = 1 + Math.sin(elapsed * 4.2) * 0.1;
        ctx3.beaconGroup.scale.set(pulse, 1, pulse);
      } else {
        ctx3.beaconGroup.visible = false;
      }

      // Hover ghost 3D preview on empty tiles
      const hTile = ctx3.hoverTile;
      const wantsGhost = Boolean(
        hTile && !stateRef.current.grid[hTile.y]?.[hTile.x]?.building,
      );
      const nextGhostKey = wantsGhost && hTile ? `${toolRef.current}_${hTile.x}_${hTile.y}` : '';
      if (nextGhostKey !== ctx3.ghostKey) {
        ctx3.ghostKey = nextGhostKey;
        ctx3.ghostGroup.clear();
        if (wantsGhost && hTile) {
          const dummyRig: AnimatedRig = {
            fans: [],
            lasers: [],
            crystals: [],
            dishes: [],
            wafers: [],
            halos: [],
          };
          const gMesh = createBuildingMesh3D(toolRef.current, 1, 'optimal', dummyRig, 0, true);
          const pos = gridToWorld(hTile.x, hTile.y);
          gMesh.position.copy(pos);
          ctx3.ghostGroup.add(gMesh);
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.dispose();
      threeRef.current = null;
    };
  }, []);

  // Sync buildings, regional lighting theme, conduits, and floating cues whenever state changes
  useEffect(() => {
    const ctx3 = threeRef.current;
    if (!ctx3) return;

    // Update regional lighting mood
    const theme = getRegionLightingTheme(state.regionId);
    ctx3.scene.background = new THREE.Color(theme.bg);
    ctx3.scene.fog = new THREE.FogExp2(theme.fog, 0.017);
    ctx3.sunLight.color.setHex(theme.sunColor);
    ctx3.sunLight.intensity = theme.sunIntensity;
    ctx3.hemiLight.color.setHex(theme.hemiSky);
    ctx3.hemiLight.groundColor.setHex(theme.hemiGround);
    ctx3.rimLight.color.setHex(theme.rimColor);
    (ctx3.deckMesh.material as THREE.MeshStandardMaterial).color.setHex(theme.deckColor);
    (ctx3.apronMesh.material as THREE.MeshStandardMaterial).color.setHex(theme.apronColor);
    (ctx3.surroundMesh.material as THREE.MeshStandardMaterial).color.setHex(theme.surroundColor);

    // Rebuild 3D buildings & animation rigs cleanly
    ctx3.buildingsGroup.clear();
    ctx3.conduitsGroup.clear();
    ctx3.flowGroup.clear();
    ctx3.flowParticles = [];
    ctx3.rig.fans = [];
    ctx3.rig.lasers = [];
    ctx3.rig.crystals = [];
    ctx3.rig.dishes = [];
    ctx3.rig.wafers = [];
    ctx3.rig.halos = [];

    const bList: { x: number; y: number; type: BuildingType }[] = [];
    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const b = state.grid[y]?.[x]?.building;
        if (!b) continue;
        bList.push({ x, y, type: b.type });
        const mesh = createBuildingMesh3D(b.type, b.level, b.health, ctx3.rig, x * 1.3 + y * 0.9);
        const pos = gridToWorld(x, y);
        mesh.position.copy(pos);
        ctx3.buildingsGroup.add(mesh);
      }
    }

    // Build colorblind-safe 3D conduits (distinct elevation, color & particle geometry)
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
        if (dst.type === 'power_substation') continue;
        if (Math.abs(src.x - dst.x) + Math.abs(src.y - dst.y) <= 3) {
          pushPipe(src, dst, 'power', 0.12, -0.18);
        }
      }
    }
    for (const src of waterSrc) {
      for (const dst of bList) {
        if (dst.type === 'litho_bay' || dst.type === 'cooling_tower' || dst.type === 'packaging_fab') {
          pushPipe(src, dst, 'water', 0.2, 0.18);
        }
      }
    }
    for (const src of lithos) {
      for (const dst of waferTargets) {
        pushPipe(src, dst, 'wafer', 1.38, 0);
      }
    }

    const powerLineMat = new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.42 });
    const waterLineMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.48 });
    const waferLineMat = new THREE.LineBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.44 });

    for (let i = 0; i < pipes.length; i++) {
      const pipe = pipes[i]!;
      const geom = new THREE.BufferGeometry().setFromPoints(pipe.points);
      const line = new THREE.Line(
        geom,
        pipe.kind === 'power'
          ? powerLineMat
          : pipe.kind === 'water'
            ? waterLineMat
            : waferLineMat,
      );
      ctx3.conduitsGroup.add(line);

      // Distinct colorblind-safe particle shape per conduit type!
      // Power = diamond prism, Water = sphere droplet, Wafer = glowing hexagonal FOUP pod
      const pGeom =
        pipe.kind === 'power'
          ? new THREE.OctahedronGeometry(0.11, 0)
          : pipe.kind === 'water'
            ? new THREE.SphereGeometry(0.095, 10, 10)
            : new THREE.CylinderGeometry(0.15, 0.15, 0.1, 6);
      const pMat = new THREE.MeshBasicMaterial({
        color:
          pipe.kind === 'power' ? 0xfde047 : pipe.kind === 'water' ? 0x67e8f9 : 0xe9d5ff,
      });
      const particle = new THREE.Mesh(pGeom, pMat);
      ctx3.flowGroup.add(particle);
      ctx3.flowParticles.push({
        mesh: particle,
        pipe,
        t: (i * 0.29) % 1,
        speed: pipe.kind === 'power' ? 0.55 : pipe.kind === 'water' ? 0.36 : 0.28,
      });
    }

    // Project visual feedback cues into screen-space floating pills
    if (state.visualCues.length > 0 && containerRef.current) {
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      ctx3.camera.updateMatrixWorld();
      const nextPopups: ProjectedPopup[] = state.visualCues.map((cue, idx) => {
        const pos = gridToWorld(cue.x, cue.y);
        pos.y = 1.85 + idx * 0.35;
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
      const timer = setTimeout(() => setPopups([]), 2000);
      return () => clearTimeout(timer);
    }
  }, [state]);

  if (webglFailed) {
    return (
      <Campus2D
        state={state}
        selectedTool={selectedTool}
        selectedTile={selectedTile}
        recommendedBuild={recommendedBuild}
        reducedMotion={reducedMotion}
        onTileClick={onTileClick}
      />
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      <div ref={containerRef} className="h-full w-full cursor-pointer" />

      {/* Subtle hover blueprint pill */}
      {hoverLabel && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-lg border border-cyan-400/40 bg-slate-950/90 px-2.5 py-1 text-[11px] font-semibold text-slate-100 shadow-lg backdrop-blur-md whitespace-nowrap"
          style={{ left: hoverLabel.left, top: hoverLabel.top }}
        >
          {hoverLabel.text}
        </div>
      )}

      {/* Floating 3D-projected feedback popups */}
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

      {/* Subtle camera hint & legend */}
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
        <span className="text-slate-400">Right-Drag Orbit · Scroll Zoom · Click Tile</span>
      </div>
    </div>
  );
};
