export * from '../render/fabScene3D';
import * as THREE from 'three';
import { BUILDINGS } from '../sim/buildings';
import type { BuildingType, TileHealth } from '../sim/types';

/**
 * Applies a live diagnostic Thermal Overlay tint (cool cyan -> warm amber -> hot crimson)
 * across a building's meshes when the player enables Thermal View in the 3D viewport.
 */
export function applyThermalOverlayToBuilding(
  group: THREE.Object3D,
  type: BuildingType,
  health: TileHealth,
): void {
  const def = BUILDINGS[type];
  const isCooler = def.thermal > 0 || type === 'upw_plant';
  const heatHex =
    health === 'critical'
      ? 0xff2a55
      : health === 'strained'
        ? 0xf59e0b
        : isCooler
          ? 0x06b6d4
          : def.thermal <= -15
            ? 0xf97316
            : 0x3b82f6;

  group.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
      child.material.color.setHex(0x111827);
      child.material.emissive.setHex(heatHex);
      child.material.emissiveIntensity = health === 'critical' ? 1.55 : isCooler ? 0.75 : 1.05;
    }
  });
}

/**
 * Creates a real 3D tubular conduit pipe along a 3-point Manhattan route.
 */
export function createConduitTubeMesh(
  points: THREE.Vector3[],
  radius: number,
  colorHex: number,
  opacity = 0.55,
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.12);
  const geom = new THREE.TubeGeometry(curve, 18, radius, 6, false);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.7,
    metalness: 0.4,
    roughness: 0.25,
    transparent: true,
    opacity,
  });
  return new THREE.Mesh(geom, mat);
}
