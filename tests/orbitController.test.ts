import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { OrbitController } from '../src/core/orbitController.js';

describe('OrbitController', () => {
  it('zooms within configured minDistance and maxDistance bounds', () => {
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 5);

    const controller = new OrbitController(camera, [0, 0, 0], {
      damping: false,
      minDistance: 2,
      maxDistance: 10,
    });

    controller.zoomBy(100);
    controller.update(0.016);
    expect(camera.position.length()).toBeCloseTo(2, 4);

    controller.zoomBy(0.001);
    controller.update(0.016);
    expect(camera.position.length()).toBeCloseTo(10, 4);
  });

  it('rotates and resets back to initial position and target', () => {
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 2, 6);

    const controller = new OrbitController(camera, [0, 0, 0], {
      damping: false,
    });

    controller.rotateBy(120, -40);
    controller.update(0.016);
    expect(camera.position.x).not.toBeCloseTo(0, 2);

    controller.reset();
    expect(camera.position.x).toBeCloseTo(0, 4);
    expect(camera.position.y).toBeCloseTo(2, 4);
    expect(camera.position.z).toBeCloseTo(6, 4);
  });

  it('frames a bounding box cleanly with fitToBox', () => {
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 10);

    const controller = new OrbitController(camera, [0, 0, 0], {
      minDistance: 1,
      maxDistance: 50,
    });

    const box = new THREE.Box3(
      new THREE.Vector3(9, 1, -1),
      new THREE.Vector3(11, 3, 1)
    );
    controller.fitToBox(box, 1.5);

    const target = controller.getTarget();
    expect(target.x).toBeCloseTo(10, 4);
    expect(target.y).toBeCloseTo(2, 4);
    expect(target.z).toBeCloseTo(0, 4);
  });
});
