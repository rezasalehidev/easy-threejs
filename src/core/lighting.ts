import * as THREE from 'three';
import { disposeObject3D } from './disposer.js';
import type { LightingPreset } from './types.js';

export const LIGHTING_RIG_TAG = '__easy_threejs_lighting_rig__';

interface LightSpec {
  create: () => THREE.Light;
}

const PRESET_RIGS: Record<Exclude<LightingPreset, 'none'>, LightSpec[]> = {
  studio: [
    {
      create: () => new THREE.HemisphereLight(0xffffff, 0x3a3f4b, 1.1),
    },
    {
      create: () => {
        const key = new THREE.DirectionalLight(0xfff8f0, 2.0);
        key.position.set(5, 8, 6);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        return key;
      },
    },
    {
      create: () => {
        const fill = new THREE.DirectionalLight(0xcbe0ff, 0.75);
        fill.position.set(-6, 3, 4);
        return fill;
      },
    },
    {
      create: () => {
        const rim = new THREE.DirectionalLight(0xffffff, 0.9);
        rim.position.set(0, 5, -7);
        return rim;
      },
    },
  ],
  outdoor: [
    {
      create: () => new THREE.HemisphereLight(0x9fd8ff, 0x4b5d3f, 1.35),
    },
    {
      create: () => {
        const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
        sun.position.set(8, 14, 7);
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        return sun;
      },
    },
  ],
  dramatic: [
    {
      create: () => new THREE.AmbientLight(0x222838, 0.45),
    },
    {
      create: () => {
        const key = new THREE.DirectionalLight(0xffdcb8, 2.8);
        key.position.set(6, 7, 4);
        key.castShadow = true;
        return key;
      },
    },
    {
      create: () => {
        const rim = new THREE.DirectionalLight(0x4b8bff, 1.4);
        rim.position.set(-6, 4, -6);
        return rim;
      },
    },
  ],
  soft: [
    {
      create: () => new THREE.AmbientLight(0xffffff, 0.8),
    },
    {
      create: () => new THREE.HemisphereLight(0xf6f9ff, 0x9aa4b2, 1.0),
    },
    {
      create: () => {
        const key = new THREE.DirectionalLight(0xffffff, 0.9);
        key.position.set(3, 6, 5);
        return key;
      },
    },
  ],
};

/** Removes and disposes any lighting rig previously added by `applyLightingPreset`. */
export function clearLightingPreset(scene: THREE.Scene): void {
  const existing = scene.getObjectByName(LIGHTING_RIG_TAG);
  if (!existing) {
    return;
  }
  scene.remove(existing);
  disposeObject3D(existing);
}

/** Replaces the active preset lighting rig on a scene. */
export function applyLightingPreset(
  scene: THREE.Scene,
  preset: LightingPreset
): THREE.Group | null {
  clearLightingPreset(scene);
  if (preset === 'none') {
    return null;
  }

  const rig = new THREE.Group();
  rig.name = LIGHTING_RIG_TAG;
  rig.userData.pickable = false;

  for (const spec of PRESET_RIGS[preset]) {
    const light = spec.create();
    light.userData.pickable = false;
    rig.add(light);
  }

  scene.add(rig);
  return rig;
}
