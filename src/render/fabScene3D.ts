import * as THREE from 'three';
import { BUILDINGS } from '../sim/buildings';
import type { BuildingType, GridTile, RegionId, TileHealth } from '../sim/types';
import { GRID_COLS, GRID_ROWS } from '../sim/types';

export const TILE_SIZE = 2.15;
export const TILE_GAP = 0.16;
export const TILE_PITCH = TILE_SIZE + TILE_GAP;

export function gridToWorld(x: number, y: number): THREE.Vector3 {
  const halfW = ((GRID_COLS - 1) * TILE_PITCH) / 2;
  const halfH = ((GRID_ROWS - 1) * TILE_PITCH) / 2;
  return new THREE.Vector3(x * TILE_PITCH - halfW, 0, y * TILE_PITCH - halfH);
}

export interface AnimatedRig {
  fans: THREE.Object3D[];
  lasers: { mesh: THREE.Object3D; phase: number }[];
  crystals: { mesh: THREE.Object3D; baseY: number; phase: number }[];
  dishes: THREE.Object3D[];
  wafers: THREE.Object3D[];
  halos: { mesh: THREE.Mesh; health: TileHealth; phase: number }[];
}

export function getRegionLightingTheme(regionId: RegionId) {
  switch (regionId) {
    case 'desert-subsidy':
      return {
        bg: 0x16110d,
        fog: 0x1c140e,
        sunColor: 0xffd7a1,
        sunIntensity: 2.8,
        hemiSky: 0xffe4c4,
        hemiGround: 0x3b2616,
        rimColor: 0xf59e0b,
        deckColor: 0x261d17,
        apronColor: 0x3b2c20,
        surroundColor: 0x453121,
      };
    case 'northern-hydro':
      return {
        bg: 0x091321,
        fog: 0x0b1829,
        sunColor: 0xdbeafe,
        sunIntensity: 2.5,
        hemiSky: 0x93c5fd,
        hemiGround: 0x102238,
        rimColor: 0x38bdf8,
        deckColor: 0x111f33,
        apronColor: 0x1a304d,
        surroundColor: 0x0f253d,
      };
    case 'atlantic-corridor':
      return {
        bg: 0x0b0f1e,
        fog: 0x0e1326,
        sunColor: 0xe0e7ff,
        sunIntensity: 2.45,
        hemiSky: 0xa5b4fc,
        hemiGround: 0x171d36,
        rimColor: 0x818cf8,
        deckColor: 0x141b30,
        apronColor: 0x1e2947,
        surroundColor: 0x151e36,
      };
    case 'alpine-quantum':
      return {
        bg: 0x071422,
        fog: 0x0b1c2e,
        sunColor: 0xe0f2fe,
        sunIntensity: 2.65,
        hemiSky: 0x7dd3fc,
        hemiGround: 0x0c2438,
        rimColor: 0x0ea5e9,
        deckColor: 0x112438,
        apronColor: 0x1c3a57,
        surroundColor: 0x0e2a44,
      };
    case 'lunar-ridge':
      return {
        bg: 0x04060d,
        fog: 0x060914,
        sunColor: 0xf8fafc,
        sunIntensity: 2.9,
        hemiSky: 0xc4b5fd,
        hemiGround: 0x111827,
        rimColor: 0xa855f7,
        deckColor: 0x171c28,
        apronColor: 0x252d3f,
        surroundColor: 0x1e2433,
      };
    case 'pacific-island':
    default:
      return {
        bg: 0x07131c,
        fog: 0x091924,
        sunColor: 0xe0f7fa,
        sunIntensity: 2.55,
        hemiSky: 0x67e8f9,
        hemiGround: 0x0e222e,
        rimColor: 0x22d3ee,
        deckColor: 0x10202e,
        apronColor: 0x173142,
        surroundColor: 0x0a2533,
      };
  }
}

function makeMat(
  color: number | string,
  opts?: {
    metalness?: number;
    roughness?: number;
    emissive?: number | string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
  },
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: opts?.metalness ?? 0.42,
    roughness: opts?.roughness ?? 0.36,
    emissive: opts?.emissive ?? 0x000000,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
  });
}

/**
 * Constructs a rich multi-part procedural 3D architectural model for any campus building.
 * Visibly scales and adds extra cleanroom modules for Tier 2 and Tier 3 upgrades.
 */
export function createBuildingMesh3D(
  type: BuildingType,
  level: 1 | 2 | 3,
  health: TileHealth,
  rig: AnimatedRig,
  phase: number,
  ghost = false,
): THREE.Group {
  const root = new THREE.Group();
  const def = BUILDINGS[type];
  const primaryHex = new THREE.Color(def.color).getHex();
  const accentHex = new THREE.Color(def.accentColor).getHex();
  const opacity = ghost ? 0.52 : 1;

  const chassisMat = makeMat(0x162235, {
    metalness: 0.65,
    roughness: 0.28,
    transparent: ghost,
    opacity,
  });
  const metalMat = makeMat(0x94a3b8, {
    metalness: 0.85,
    roughness: 0.22,
    transparent: ghost,
    opacity,
  });
  const darkMetalMat = makeMat(0x283850, {
    metalness: 0.72,
    roughness: 0.32,
    transparent: ghost,
    opacity,
  });
  const glassMat = makeMat(0x67e8f9, {
    metalness: 0.2,
    roughness: 0.1,
    emissive: primaryHex,
    emissiveIntensity: ghost ? 0.25 : 0.35,
    transparent: true,
    opacity: ghost ? 0.32 : 0.62,
  });
  const glowMat = makeMat(accentHex, {
    metalness: 0.15,
    roughness: 0.18,
    emissive: primaryHex,
    emissiveIntensity: ghost ? 0.6 : 1.35,
    transparent: ghost,
    opacity,
  });

  // Base cleanroom plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(TILE_SIZE * 0.88, 0.22, TILE_SIZE * 0.88),
    chassisMat,
  );
  plinth.position.y = 0.11;
  plinth.castShadow = !ghost;
  plinth.receiveShadow = !ghost;
  root.add(plinth);

  const tierHeightBonus = (level - 1) * 0.26;

  switch (type) {
    case 'litho_bay': {
      // Main EUV cleanroom bay + glass laser chamber + spinning wafer + sweeping beam
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.56, 0.7 + tierHeightBonus, 1.46),
        chassisMat,
      );
      body.position.y = 0.22 + (0.7 + tierHeightBonus) / 2;
      body.castShadow = !ghost;
      body.receiveShadow = !ghost;
      root.add(body);

      // Metallic gantry bridge over wafer bay
      const gantry = new THREE.Mesh(
        new THREE.BoxGeometry(1.66, 0.24, 0.56),
        metalMat,
      );
      gantry.position.y = 0.96 + tierHeightBonus;
      gantry.castShadow = !ghost;
      root.add(gantry);

      // Glass observation dome
      const dome = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.48, 0.3, 16),
        glassMat,
      );
      dome.position.y = 1.15 + tierHeightBonus;
      root.add(dome);

      // Spinning iridescent silicon wafer disc (MeshPhysicalMaterial rainbow diffraction sheen!)
      const waferTex = createIridescentWaferTexture();
      const wafer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.055, 28),
        new THREE.MeshPhysicalMaterial({
          color: 0xd8b4fe,
          ...(waferTex ? { map: waferTex } : {}),
          metalness: 0.92,
          roughness: 0.12,
          clearcoat: 0.85,
          clearcoatRoughness: 0.1,
          iridescence: 1.0,
          iridescenceIOR: 1.45,
          emissive: 0x6366f1,
          emissiveIntensity: 0.45,
          transparent: ghost,
          opacity,
        }),
      );
      wafer.position.y = 0.95 + tierHeightBonus;
      root.add(wafer);
      if (!ghost) rig.wafers.push(wafer);

      // Sweeping EUV violet-cyan laser beam + soft volumetric glow cone
      const laserGroup = new THREE.Group();
      const laser = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.085, 0.44, 10),
        makeMat(0x38bdf8, {
          emissive: 0xc084fc,
          emissiveIntensity: 2.4,
          transparent: true,
          opacity: 0.9,
        }),
      );
      const laserHalo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.22, 0.42, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xa855f7,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      laserGroup.add(laser, laserHalo);
      laserGroup.position.y = 1.16 + tierHeightBonus;
      root.add(laserGroup);
      if (!ghost) rig.lasers.push({ mesh: laserGroup, phase });

      // Side EUV collector pods
      for (const sx of [-0.66, 0.66]) {
        const pod = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.5, 0.9), darkMetalMat);
        pod.position.set(sx, 0.55 + tierHeightBonus * 0.5, 0);
        root.add(pod);
      }
      break;
    }

    case 'packaging_fab': {
      // Stacked 3D chiplet interposer tower
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.45, 1.54), chassisMat);
      base.position.y = 0.45;
      base.castShadow = !ghost;
      root.add(base);

      const stacks = level + 1;
      for (let i = 0; i < stacks; i++) {
        const shrink = 1 - i * 0.14;
        const layer = new THREE.Mesh(
          new THREE.BoxGeometry(1.22 * shrink, 0.18, 1.22 * shrink),
          i % 2 === 0 ? darkMetalMat : metalMat,
        );
        layer.position.y = 0.78 + i * 0.25;
        layer.castShadow = !ghost;
        root.add(layer);

        const glowTrim = new THREE.Mesh(
          new THREE.BoxGeometry(1.26 * shrink, 0.05, 1.26 * shrink),
          glowMat,
        );
        glowTrim.position.y = 0.78 + i * 0.25;
        root.add(glowTrim);
      }

      // 4 gold TSV corner pillars
      for (const cx of [-0.58, 0.58]) {
        for (const cz of [-0.58, 0.58]) {
          const pillar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 0.8 + tierHeightBonus, 8),
            makeMat(0xfbbf24, { metalness: 0.85, roughness: 0.2, transparent: ghost, opacity }),
          );
          pillar.position.set(cx, 0.62 + tierHeightBonus * 0.5, cz);
          root.add(pillar);
        }
      }
      break;
    }

    case 'upw_plant': {
      // Twin gleaming glass+chrome Ultra-Pure Water silos with glowing cyan fluid cores
      const h = 1.05 + tierHeightBonus;
      for (const sx of [-0.42, 0.42]) {
        const tankShell = new THREE.Mesh(
          new THREE.CylinderGeometry(0.38, 0.4, h, 18),
          glassMat,
        );
        tankShell.position.set(sx, 0.22 + h / 2, 0);
        tankShell.castShadow = !ghost;
        root.add(tankShell);

        const core = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, h * 0.82, 14),
          makeMat(0x22d3ee, {
            emissive: 0x06b6d4,
            emissiveIntensity: 1.5,
            transparent: ghost,
            opacity,
          }),
        );
        core.position.set(sx, 0.22 + h * 0.46, 0);
        root.add(core);

        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.41, 0.41, 0.1, 18),
          metalMat,
        );
        cap.position.set(sx, 0.22 + h + 0.05, 0);
        root.add(cap);
      }
      // Overhead pressure manifold bridge
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.92, 10), metalMat);
      bridge.rotation.z = Math.PI / 2;
      bridge.position.y = 0.32 + h;
      root.add(bridge);
      break;
    }

    case 'cooling_tower': {
      // Industrial Cryo-Chiller shroud + spinning 3D turbine blades
      const h = 0.88 + tierHeightBonus;
      const shroud = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.82, h, 12),
        darkMetalMat,
      );
      shroud.position.y = 0.22 + h / 2;
      shroud.castShadow = !ghost;
      root.add(shroud);

      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.64, 0.07, 10, 24),
        glowMat,
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.22 + h;
      root.add(collar);

      // Spinning fan hub + 4 angled turbine blades
      const fanGroup = new THREE.Group();
      fanGroup.position.y = 0.22 + h - 0.02;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 12), metalMat);
      fanGroup.add(hub);
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.16), metalMat);
        blade.position.set(Math.cos((i * Math.PI) / 2) * 0.3, 0, Math.sin((i * Math.PI) / 2) * 0.3);
        blade.rotation.y = -(i * Math.PI) / 2;
        blade.rotation.x = 0.35;
        fanGroup.add(blade);
      }
      root.add(fanGroup);
      if (!ghost) rig.fans.push(fanGroup);
      break;
    }

    case 'power_substation': {
      // Transformer core + amber BESS battery modules + high-voltage coils
      const core = new THREE.Mesh(
        new THREE.BoxGeometry(1.36, 0.65 + tierHeightBonus * 0.7, 1.1),
        darkMetalMat,
      );
      core.position.y = 0.22 + (0.65 + tierHeightBonus * 0.7) / 2;
      core.castShadow = !ghost;
      root.add(core);

      // Glowing amber BESS racks
      for (const sz of [-0.62, 0.62]) {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 0.14), glowMat);
        rack.position.set(0, 0.45, sz);
        root.add(rack);
      }

      // Twin insulator towers
      for (const sx of [-0.42, 0.42]) {
        const spire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.14, 0.9 + tierHeightBonus, 10),
          metalMat,
        );
        spire.position.set(sx, 0.8 + tierHeightBonus * 0.5, 0);
        spire.castShadow = !ghost;
        root.add(spire);

        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 16), glowMat);
        coil.rotation.x = Math.PI / 2;
        coil.position.set(sx, 1.12 + tierHeightBonus, 0);
        root.add(coil);
      }
      break;
    }

    case 'cleanroom_hepa': {
      // Octagonal ISO-1 HEPA dome with teal laminar glow rings
      const h = 0.82 + tierHeightBonus;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, h, 8), metalMat);
      base.position.y = 0.22 + h / 2;
      base.castShadow = !ghost;
      root.add(base);

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        glassMat,
      );
      cap.position.y = 0.22 + h;
      root.add(cap);

      for (let i = 0; i < level + 1; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.045, 8, 24), glowMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.42 + i * 0.26;
        root.add(ring);
      }
      break;
    }

    case 'metrology_lab': {
      // Sleek lab base + central chrome e-beam microscope column + scanning ring
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.52, 1.5), chassisMat);
      base.position.y = 0.48;
      base.castShadow = !ghost;
      root.add(base);

      const columnH = 1.0 + tierHeightBonus;
      const column = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.34, columnH, 16),
        metalMat,
      );
      column.position.y = 0.74 + columnH / 2;
      column.castShadow = !ghost;
      root.add(column);

      const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 8, 24), glowMat);
      lensRing.rotation.x = Math.PI / 2;
      lensRing.position.y = 1.05 + tierHeightBonus * 0.6;
      root.add(lensRing);
      if (!ghost) rig.crystals.push({ mesh: lensRing, baseY: lensRing.position.y, phase });
      break;
    }

    case 'rd_lab': {
      // Futuristic R&D glass pavilion + floating rotating holographic wafer crystal
      const atrium = new THREE.Mesh(
        new THREE.CylinderGeometry(0.74, 0.82, 0.62 + tierHeightBonus * 0.6, 6),
        darkMetalMat,
      );
      atrium.position.y = 0.22 + (0.62 + tierHeightBonus * 0.6) / 2;
      atrium.castShadow = !ghost;
      root.add(atrium);

      const glassCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.64, 0.72, 0.34, 6),
        glassMat,
      );
      glassCap.position.y = 0.92 + tierHeightBonus * 0.6;
      root.add(glassCap);

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32 + level * 0.04, 0),
        makeMat(0xa5b4fc, {
          emissive: 0x6366f1,
          emissiveIntensity: 1.8,
          metalness: 0.3,
          roughness: 0.1,
          transparent: ghost,
          opacity,
        }),
      );
      crystal.position.y = 1.48 + tierHeightBonus * 0.8;
      root.add(crystal);
      if (!ghost) rig.crystals.push({ mesh: crystal, baseY: crystal.position.y, phase });
      break;
    }

    case 'talent_campus': {
      // Warm architectural stepped campus pavilions + rooftop garden + lit windows
      const towerA = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 1.05 + tierHeightBonus, 1.28),
        makeMat(0x334155, { metalness: 0.35, roughness: 0.45, transparent: ghost, opacity }),
      );
      towerA.position.set(-0.38, 0.22 + (1.05 + tierHeightBonus) / 2, 0);
      towerA.castShadow = !ghost;
      root.add(towerA);

      const towerB = new THREE.Mesh(
        new THREE.BoxGeometry(0.64, 0.72 + tierHeightBonus * 0.7, 1.1),
        makeMat(0x475569, { metalness: 0.35, roughness: 0.45, transparent: ghost, opacity }),
      );
      towerB.position.set(0.4, 0.22 + (0.72 + tierHeightBonus * 0.7) / 2, 0.08);
      towerB.castShadow = !ghost;
      root.add(towerB);

      // Warm lit window ribbon
      const winBand = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.16, 1.15),
        makeMat(0xfdba74, { emissive: 0xf97316, emissiveIntensity: 1.35, transparent: ghost, opacity }),
      );
      winBand.position.set(-0.38, 0.85 + tierHeightBonus * 0.6, 0);
      root.add(winBand);

      // Rooftop greenery park
      const park = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.1, 0.98),
        makeMat(0x10b981, { roughness: 0.8, metalness: 0.05, transparent: ghost, opacity }),
      );
      park.position.set(0.4, 0.98 + tierHeightBonus * 0.7, 0.08);
      root.add(park);
      break;
    }

    case 'trade_embassy': {
      // Diplomatic glass pavilion + rotating orbital dish + glowing treaty beacon
      const hall = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.78, 0.64 + tierHeightBonus * 0.5, 12),
        chassisMat,
      );
      hall.position.y = 0.22 + (0.64 + tierHeightBonus * 0.5) / 2;
      hall.castShadow = !ghost;
      root.add(hall);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.14, 12), glowMat);
      band.position.y = 0.68 + tierHeightBonus * 0.3;
      root.add(band);

      const dishPivot = new THREE.Group();
      dishPivot.position.y = 1.06 + tierHeightBonus * 0.6;
      const dish = new THREE.Mesh(
        new THREE.SphereGeometry(0.44, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
        metalMat,
      );
      dish.rotation.x = Math.PI * 0.72;
      dishPivot.add(dish);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), glowMat);
      beacon.position.y = 0.28;
      dishPivot.add(beacon);
      root.add(dishPivot);
      if (!ghost) rig.dishes.push(dishPivot);
      break;
    }
  }

  // Tier pips glowing on front of plinth
  if (!ghost) {
    for (let i = 0; i < level; i++) {
      const pip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.08), glowMat);
      pip.position.set(-0.36 + i * 0.36, 0.25, TILE_SIZE * 0.45);
      root.add(pip);
    }

    // Perimeter health halo ring around plinth
    const haloColor =
      health === 'critical' ? 0xfb7185 : health === 'strained' ? 0xfbbf24 : 0x34d399;
    const haloMat = new THREE.MeshBasicMaterial({
      color: haloColor,
      transparent: true,
      opacity: health === 'optimal' ? 0.32 : 0.75,
      side: THREE.DoubleSide,
    });
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(TILE_SIZE * 0.45, TILE_SIZE * 0.52, 4),
      haloMat,
    );
    halo.rotation.x = -Math.PI / 2;
    halo.rotation.z = Math.PI / 4;
    halo.position.y = 0.04;
    root.add(halo);
    rig.halos.push({ mesh: halo, health, phase });
  }

  return root;
}

export function getPadBonusColor(pad: GridTile['padBonus']): number | null {
  switch (pad) {
    case 'aquifer':
      return 0x22d3ee;
    case 'geothermal_cool':
      return 0x38bdf8;
    case 'grid_trunk':
      return 0xfbbf24;
    case 'clean_foundation':
      return 0x34d399;
    default:
      return null;
  }
}

/**
 * Generates an offline procedural PBR brushed cleanroom pad texture (zero external assets).
 * Safe no-op (returns null) in headless Node test environments.
 */
export function createCleanroomPadTexture(accentHex = '#22d3ee'): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Anodized cleanroom titanium base
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#182840');
  grad.addColorStop(0.5, '#132034');
  grad.addColorStop(1, '#0f1a2c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle HEPA micro-perforation sub-grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
  ctx.lineWidth = 1;
  for (let i = 32; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 12);
    ctx.lineTo(i, 244);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, i);
    ctx.lineTo(244, i);
    ctx.stroke();
  }

  // Outer bevel frame
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 240);

  // Corner mounting anchor bolts + glowing alignment ticks
  ctx.fillStyle = accentHex;
  for (const [cx, cy] of [
    [22, 22],
    [234, 22],
    [22, 234],
    [234, 234],
  ]) {
    ctx.globalAlpha = 0.48;
    ctx.beginPath();
    ctx.arc(cx!, cy!, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center reticle crosshair
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(114, 128);
  ctx.lineTo(142, 128);
  ctx.moveTo(128, 114);
  ctx.lineTo(128, 142);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an offline procedural micro-die silicon wafer surface texture for Litho Bays.
 */
export function createIridescentWaferTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#67e8f9');
  grad.addColorStop(0.5, '#a78bfa');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Etched wafer die reticle grid
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1.5;
  for (let i = 16; i < 128; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds distinct procedural 3D perimeter environment landmarks per Founding/Frontier Region
 * (Lunar Earthrise + Crater Rims, Alpine Snow Peaks, Desert Solar Mesas, Boreal Aurora, Harbor Pylons).
 */
export function createRegionLandmarks3D(regionId: RegionId): THREE.Group {
  const group = new THREE.Group();

  if (regionId === 'lunar-ridge') {
    // Crater rim arches + lunar solar ridge panels
    const rockMat = makeMat(0x2a3142, { roughness: 0.92, metalness: 0.12 });
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + 0.25;
      const dist = 21 + (i % 3) * 3.5;
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(2.6 + (i % 2) * 1.4, 0.55, 8, 18, Math.PI * 1.4),
        rockMat,
      );
      rim.rotation.x = Math.PI / 2;
      rim.rotation.z = ang;
      rim.position.set(Math.cos(ang) * dist, -0.7, Math.sin(ang) * dist);
      group.add(rim);
    }
    // Glowing Blue-Marble Earthrise sphere floating low on the cislunar horizon (fog: false!)
    const earthGroup = new THREE.Group();
    earthGroup.position.set(-18, 12.5, -34);
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(4.6, 28, 22),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, fog: false }),
    );
    const earthCloud = new THREE.Mesh(
      new THREE.SphereGeometry(4.78, 24, 18),
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.28,
        wireframe: true,
        fog: false,
      }),
    );
    const earthHalo = new THREE.Mesh(
      new THREE.RingGeometry(4.9, 6.4, 36),
      new THREE.MeshBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        fog: false,
      }),
    );
    earthHalo.lookAt(0, 0, 0);
    earthGroup.add(earth, earthCloud, earthHalo);
    group.add(earthGroup);
    return group;
  }

  if (regionId === 'alpine-quantum') {
    // Snow-capped faceted crystalline Alpine peaks ringing the backdrop
    const peakMat = makeMat(0x1e3a5f, { roughness: 0.72, metalness: 0.2 });
    const snowMat = makeMat(0xe0f2fe, { roughness: 0.4, metalness: 0.1, emissive: 0x38bdf8, emissiveIntensity: 0.16 });
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const dist = 23 + (i % 3) * 3.2;
      const h = 4.5 + (i % 4) * 1.9;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(3.2 + (i % 2), h, 5), peakMat);
      peak.position.set(Math.cos(ang) * dist, h / 2 - 1.5, Math.sin(ang) * dist);
      group.add(peak);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.3, h * 0.36, 5), snowMat);
      cap.position.set(Math.cos(ang) * dist, h * 0.82 - 1.5, Math.sin(ang) * dist);
      group.add(cap);
    }
    return group;
  }

  if (regionId === 'desert-subsidy') {
    // Sandstone mesas + perimeter solar farm banks
    const mesaMat = makeMat(0x6b4226, { roughness: 0.88, metalness: 0.08 });
    const solarMat = makeMat(0x1d4ed8, { roughness: 0.18, metalness: 0.8, emissive: 0x2563eb, emissiveIntensity: 0.32 });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.4;
      const dist = 22 + (i % 2) * 4;
      const mesa = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.2, 2.8 + (i % 3), 6), mesaMat);
      mesa.position.set(Math.cos(ang) * dist, 0.1, Math.sin(ang) * dist);
      group.add(mesa);
    }
    for (let i = -3; i <= 3; i++) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.1), solarMat);
      panel.rotation.x = 0.38;
      panel.position.set(i * 2.5, -0.35, -11.2);
      group.add(panel);
    }
    return group;
  }

  if (regionId === 'northern-hydro') {
    // Glacial aurora ribbon high on the northern backdrop
    const aurora = new THREE.Mesh(
      new THREE.TorusGeometry(28, 1.3, 8, 48, Math.PI * 0.85),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.22,
        fog: false,
      }),
    );
    aurora.position.set(0, 11.5, -12);
    aurora.rotation.x = Math.PI * 0.42;
    aurora.rotation.z = Math.PI * 0.6;
    group.add(aurora);
    return group;
  }

  // Pacific Island Hub & Atlantic Corridor: perimeter glowing harbor / transit beacons
  const beaconColor = regionId === 'atlantic-corridor' ? 0x818cf8 : 0x22d3ee;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(18.5, 19.2, 48),
    new THREE.MeshBasicMaterial({
      color: beaconColor,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.72;
  group.add(ring);
  return group;
}
