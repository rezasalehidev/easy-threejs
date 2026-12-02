import * as THREE from 'three';
import type { Vec3Tuple } from './types.js';

/** Shared options for quick primitive mesh builders. */
export interface PrimitiveMeshOptions {
  color?: THREE.ColorRepresentation;
  position?: Vec3Tuple;
  rotation?: Vec3Tuple;
  wireframe?: boolean;
  metalness?: number;
  roughness?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  name?: string;
}

export interface BoxOptions extends PrimitiveMeshOptions {
  size?: number | Vec3Tuple;
}

export interface SphereOptions extends PrimitiveMeshOptions {
  radius?: number;
  segments?: number;
}

export interface TorusOptions extends PrimitiveMeshOptions {
  radius?: number;
  tube?: number;
}

export interface GridFloorOptions {
  size?: number;
  divisions?: number;
  colorCenterLine?: THREE.ColorRepresentation;
  colorGrid?: THREE.ColorRepresentation;
  y?: number;
}

function createStandardMesh(
  geometry: THREE.BufferGeometry,
  options: PrimitiveMeshOptions = {}
): THREE.Mesh {
  const material = new THREE.MeshStandardMaterial({
    color: options.color ?? 0x4f8cff,
    wireframe: options.wireframe ?? false,
    metalness: options.metalness ?? 0.25,
    roughness: options.roughness ?? 0.45,
  });

  const mesh = new THREE.Mesh(geometry, material);
  if (options.position) {
    mesh.position.set(...options.position);
  }
  if (options.rotation) {
    mesh.rotation.set(...options.rotation);
  }
  if (options.name) {
    mesh.name = options.name;
  }
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  return mesh;
}

/** Creates a PBR standard box mesh with sensible defaults. */
export function createBox(options: BoxOptions = {}): THREE.Mesh {
  const size = options.size ?? 1;
  const [w, h, d] = Array.isArray(size) ? size : [size, size, size];
  return createStandardMesh(new THREE.BoxGeometry(w, h, d), options);
}

/** Creates a PBR standard sphere mesh with sensible defaults. */
export function createSphere(options: SphereOptions = {}): THREE.Mesh {
  const radius = options.radius ?? 0.75;
  const segments = options.segments ?? 32;
  return createStandardMesh(
    new THREE.SphereGeometry(radius, segments, segments),
    options
  );
}

/** Creates a PBR standard torus mesh with sensible defaults. */
export function createTorus(options: TorusOptions = {}): THREE.Mesh {
  const radius = options.radius ?? 0.7;
  const tube = options.tube ?? 0.24;
  return createStandardMesh(
    new THREE.TorusGeometry(radius, tube, 24, 64),
    options
  );
}

/** Creates a non-pickable floor grid helper for spatial reference. */
export function createGridFloor(options: GridFloorOptions = {}): THREE.GridHelper {
  const grid = new THREE.GridHelper(
    options.size ?? 12,
    options.divisions ?? 12,
    options.colorCenterLine ?? 0x64748b,
    options.colorGrid ?? 0x334155
  );
  grid.position.y = options.y ?? 0;
  grid.userData.pickable = false;
  return grid;
}

/** Centers an Object3D around the world origin based on its bounding box. */
export function centerObject(object: THREE.Object3D): THREE.Box3 {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) {
    return box;
  }

  const center = box.getCenter(new THREE.Vector3());
  object.position.sub(center);
  object.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(object);
}

/** Uniformly scales an Object3D so its largest bounding dimension equals `targetSize`. */
export function normalizeObjectSize(
  object: THREE.Object3D,
  targetSize: number = 2
): THREE.Box3 {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty() || targetSize <= 0) {
    return box;
  }

  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);
  if (maxDim <= 0) {
    return box;
  }

  const scale = targetSize / maxDim;
  object.scale.multiplyScalar(scale);
  object.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(object);
}
