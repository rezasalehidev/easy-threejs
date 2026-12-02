import * as THREE from 'three';
import type { ObjectPressEvent } from './types.js';

/** Converts top-left screen coordinates into Three.js Normalized Device Coordinates (-1..1). */
export function screenToNdc(
  screenX: number,
  screenY: number,
  viewport: { width: number; height: number }
): THREE.Vector2 {
  if (viewport.width <= 0 || viewport.height <= 0) {
    return new THREE.Vector2(0, 0);
  }

  const x = (screenX / viewport.width) * 2 - 1;
  const y = -(screenY / viewport.height) * 2 + 1;
  return new THREE.Vector2(x, y);
}

function isObjectPickable(object: THREE.Object3D): boolean {
  let current: THREE.Object3D | null = object;
  while (current) {
    if (current.userData?.pickable === false) {
      return false;
    }
    current = current.parent;
  }
  return true;
}

/** Performs a raycast from screen coordinates and returns the closest pickable hit. */
export function pickSceneObject(params: {
  raycaster: THREE.Raycaster;
  camera: THREE.Camera;
  scene: THREE.Scene;
  screenX: number;
  screenY: number;
  width: number;
  height: number;
}): ObjectPressEvent | null {
  const { raycaster, camera, scene, screenX, screenY, width, height } = params;
  const ndc = screenToNdc(screenX, screenY, { width, height });
  raycaster.setFromCamera(ndc, camera);

  const hits = raycaster.intersectObjects(scene.children, true);
  for (const hit of hits) {
    if (!hit.object.visible || !isObjectPickable(hit.object)) {
      continue;
    }

    return {
      object: hit.object,
      point: hit.point.clone(),
      distance: hit.distance,
      screenX,
      screenY,
    };
  }

  return null;
}
