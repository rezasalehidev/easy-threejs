import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { disposeObject3D, ResourceTracker } from '../src/core/disposer.js';

describe('ResourceTracker & disposeObject3D', () => {
  it('disposes shared geometry and material only once across sibling meshes', () => {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const texture = new THREE.Texture();
    const material = new THREE.MeshStandardMaterial({ map: texture });

    const geoSpy = vi.spyOn(geometry, 'dispose');
    const matSpy = vi.spyOn(material, 'dispose');
    const texSpy = vi.spyOn(texture, 'dispose');

    const group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, material));
    group.add(new THREE.Mesh(geometry, material));

    disposeObject3D(group);

    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
    expect(texSpy).toHaveBeenCalledTimes(1);
  });

  it('tracks and disposes mixed resources then clears registry', () => {
    const tracker = new ResourceTracker();
    const geometry = tracker.track(new THREE.SphereGeometry(1));
    const material = tracker.track(new THREE.MeshBasicMaterial());

    const geoSpy = vi.spyOn(geometry, 'dispose');
    const matSpy = vi.spyOn(material, 'dispose');

    expect(tracker.size).toBe(2);
    tracker.disposeAll();

    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
    expect(tracker.size).toBe(0);
  });
});
