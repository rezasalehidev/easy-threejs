import * as THREE from 'three';
import type { DisposableResource } from './types.js';

const TEXTURE_PROPERTY_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'alphaMap',
  'bumpMap',
  'displacementMap',
  'envMap',
  'lightMap',
  'specularMap',
  'gradientMap',
] as const;

function isTexture(value: unknown): value is THREE.Texture {
  return value instanceof THREE.Texture;
}

function isBufferGeometry(value: unknown): value is THREE.BufferGeometry {
  return value instanceof THREE.BufferGeometry;
}

function isMaterial(value: unknown): value is THREE.Material {
  return value instanceof THREE.Material;
}

function isAnimationMixer(value: unknown): value is THREE.AnimationMixer {
  return value instanceof THREE.AnimationMixer;
}

function disposeMaterial(
  material: THREE.Material,
  disposedSet: Set<unknown>
): void {
  if (disposedSet.has(material)) {
    return;
  }
  disposedSet.add(material);

  const record = material as unknown as Record<string, unknown>;
  for (const key of TEXTURE_PROPERTY_KEYS) {
    const candidate = record[key];
    if (isTexture(candidate) && !disposedSet.has(candidate)) {
      disposedSet.add(candidate);
      candidate.dispose();
    }
  }

  material.dispose();
}

/** Recursively disposes geometries, materials, and textures in an Object3D subtree. */
export function disposeObject3D(
  root: THREE.Object3D,
  disposedSet: Set<unknown> = new Set()
): void {
  root.traverse((node) => {
    const meshLike = node as THREE.Object3D & {
      geometry?: unknown;
      material?: unknown;
    };

    if (isBufferGeometry(meshLike.geometry) && !disposedSet.has(meshLike.geometry)) {
      disposedSet.add(meshLike.geometry);
      meshLike.geometry.dispose();
    }

    if (Array.isArray(meshLike.material)) {
      for (const mat of meshLike.material) {
        if (isMaterial(mat)) {
          disposeMaterial(mat, disposedSet);
        }
      }
      return;
    }

    if (isMaterial(meshLike.material)) {
      disposeMaterial(meshLike.material, disposedSet);
    }
  });
}

function disposeSingleResource(
  resource: DisposableResource,
  disposedSet: Set<unknown>
): void {
  if (disposedSet.has(resource)) {
    return;
  }

  if (resource instanceof THREE.Object3D) {
    disposeObject3D(resource, disposedSet);
    disposedSet.add(resource);
    return;
  }

  if (isAnimationMixer(resource)) {
    disposedSet.add(resource);
    resource.stopAllAction();
    return;
  }

  if (isMaterial(resource)) {
    disposeMaterial(resource, disposedSet);
    return;
  }

  disposedSet.add(resource);
  resource.dispose();
}

/** Tracks Three.js resources and disposes them cleanly on teardown. */
export class ResourceTracker {
  private readonly resources = new Set<DisposableResource>();

  /** Registers a resource for automatic disposal and returns it. */
  track<T extends DisposableResource>(resource: T): T {
    this.resources.add(resource);
    return resource;
  }

  /** Stops tracking a resource without disposing it. */
  untrack(resource: DisposableResource): void {
    this.resources.delete(resource);
  }

  /** Returns the current number of tracked resources. */
  get size(): number {
    return this.resources.size;
  }

  /** Disposes every tracked resource once and clears the registry. */
  disposeAll(): void {
    const disposedSet = new Set<unknown>();
    for (const resource of this.resources) {
      disposeSingleResource(resource, disposedSet);
    }
    this.resources.clear();
  }
}

/** Safely disposes a WebGLRenderer instance. */
export function disposeRenderer(renderer: THREE.WebGLRenderer): void {
  renderer.renderLists?.dispose();
  renderer.dispose();
}
