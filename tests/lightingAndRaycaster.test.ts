import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  applyLightingPreset,
  LIGHTING_RIG_TAG,
} from '../src/core/lighting.js';
import { pickSceneObject, screenToNdc } from '../src/core/raycaster.js';

describe('lighting presets & raycaster', () => {
  it('replaces lighting rig cleanly and removes it on none', () => {
    const scene = new THREE.Scene();

    applyLightingPreset(scene, 'studio');
    expect(scene.getObjectByName(LIGHTING_RIG_TAG)).toBeDefined();

    applyLightingPreset(scene, 'dramatic');
    const rigs = scene.children.filter((c) => c.name === LIGHTING_RIG_TAG);
    expect(rigs).toHaveLength(1);

    applyLightingPreset(scene, 'none');
    expect(scene.getObjectByName(LIGHTING_RIG_TAG)).toBeUndefined();
  });

  it('converts screen coordinates to NDC accurately', () => {
    const center = screenToNdc(200, 100, { width: 400, height: 200 });
    expect(center.x).toBeCloseTo(0, 5);
    expect(center.y).toBeCloseTo(0, 5);

    const topLeft = screenToNdc(0, 0, { width: 400, height: 200 });
    expect(topLeft.x).toBeCloseTo(-1, 5);
    expect(topLeft.y).toBeCloseTo(1, 5);

    const zeroViewport = screenToNdc(50, 50, { width: 0, height: 0 });
    expect(zeroViewport.x).toBe(0);
    expect(zeroViewport.y).toBe(0);
  });

  it('ignores non-pickable meshes when raycasting', () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    const blocker = new THREE.Mesh(
      new THREE.BoxGeometry(2, 2, 0.2),
      new THREE.MeshBasicMaterial()
    );
    blocker.position.set(0, 0, 2);
    blocker.userData.pickable = false;
    blocker.updateMatrixWorld();

    const target = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial()
    );
    target.name = 'hero-cube';
    target.updateMatrixWorld();

    scene.add(blocker, target);

    const hit = pickSceneObject({
      raycaster: new THREE.Raycaster(),
      camera,
      scene,
      screenX: 100,
      screenY: 100,
      width: 200,
      height: 200,
    });

    expect(hit?.object.name).toBe('hero-cube');
  });
});
