import * as THREE from 'three';
import type {
  OrbitControllerHandle,
  OrbitControlsOptions,
  Vec3Tuple,
} from './types.js';

const POLAR_EPSILON = 0.001;
const MIN_SCALE_FACTOR = 0.01;
const REFERENCE_DRAG_PIXELS = 420;
const AUTO_ROTATE_RADIANS_PER_SECOND = (2 * Math.PI) / 60;
const DEFAULT_FIT_PADDING = 1.35;

const DEFAULT_OPTIONS: Required<OrbitControlsOptions> = {
  enabled: true,
  enableRotate: true,
  enableZoom: true,
  enablePan: true,
  damping: true,
  dampingFactor: 0.12,
  autoRotate: false,
  autoRotateSpeed: 2.0,
  minDistance: 0.2,
  maxDistance: 200,
  minPolarAngle: POLAR_EPSILON,
  maxPolarAngle: Math.PI - POLAR_EPSILON,
  rotateSpeed: 1.0,
  zoomSpeed: 1.0,
  panSpeed: 1.0,
};

/**
 * Pure Three.js spherical orbit controller without DOM dependencies.
 * Works identically with React.js mouse/pointer events and React Native touch gestures.
 */
export class OrbitController implements OrbitControllerHandle {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly target = new THREE.Vector3();
  private readonly initialPosition: THREE.Vector3;
  private readonly initialTarget: THREE.Vector3;
  private readonly spherical = new THREE.Spherical();
  private readonly sphericalDelta = new THREE.Spherical();
  private readonly panOffset = new THREE.Vector3();
  private readonly scratchOffset = new THREE.Vector3();
  private readonly scratchPan = new THREE.Vector3();

  private options: Required<OrbitControlsOptions>;
  private pendingScale = 1;

  constructor(
    camera: THREE.PerspectiveCamera,
    initialTarget: Vec3Tuple = [0, 0, 0],
    options: OrbitControlsOptions = {}
  ) {
    this.camera = camera;
    this.target.set(...initialTarget);
    this.initialPosition = camera.position.clone();
    this.initialTarget = this.target.clone();
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.syncCamera();
  }

  /** Merges new controller options into the active configuration. */
  configure(options: OrbitControlsOptions): void {
    this.options = { ...this.options, ...options };
  }

  /** Applies incremental rotation in logical screen pixels. */
  rotateBy(deltaX: number, deltaY: number): void {
    if (!this.options.enabled || !this.options.enableRotate) {
      return;
    }

    const angleFactor = (2 * Math.PI) / REFERENCE_DRAG_PIXELS;
    this.sphericalDelta.theta -= deltaX * angleFactor * this.options.rotateSpeed;
    this.sphericalDelta.phi -= deltaY * angleFactor * this.options.rotateSpeed;
  }

  /** Applies incremental screen-space panning in logical screen pixels. */
  panBy(deltaX: number, deltaY: number): void {
    if (!this.options.enabled || !this.options.enablePan) {
      return;
    }

    const distance = this.camera.position.distanceTo(this.target);
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const targetHeight = 2 * Math.tan(fovRad / 2) * Math.max(distance, 0.1);
    const scale = targetHeight / REFERENCE_DRAG_PIXELS;

    this.camera.updateMatrix();
    this.scratchPan.setFromMatrixColumn(this.camera.matrix, 0);
    this.scratchPan.multiplyScalar(-deltaX * scale * this.options.panSpeed);
    this.panOffset.add(this.scratchPan);

    this.scratchPan.setFromMatrixColumn(this.camera.matrix, 1);
    this.scratchPan.multiplyScalar(deltaY * scale * this.options.panSpeed);
    this.panOffset.add(this.scratchPan);
  }

  /**
   * Adjusts zoom by a multiplicative scale factor.
   * Values > 1 zoom in (closer); values < 1 zoom out (farther).
   */
  zoomBy(scaleFactor: number): void {
    if (!this.options.enabled || !this.options.enableZoom) {
      return;
    }

    const safeFactor = Math.max(scaleFactor, MIN_SCALE_FACTOR);
    const weighted = Math.pow(safeFactor, this.options.zoomSpeed);
    this.pendingScale /= weighted;
  }

  /** Moves the orbit target point immediately. */
  setTarget(position: Vec3Tuple): void {
    this.target.set(...position);
    this.syncCamera();
  }

  /** Moves the camera position immediately while preserving the current target. */
  setPosition(position: Vec3Tuple): void {
    this.camera.position.set(...position);
    this.syncCamera();
  }

  /** Returns a copy of the current orbit target vector. */
  getTarget(): THREE.Vector3 {
    return this.target.clone();
  }

  /** Frames the camera cleanly around a bounding box without changing viewing direction. */
  fitToBox(box: THREE.Box3, padding: number = DEFAULT_FIT_PADDING): void {
    if (box.isEmpty()) {
      return;
    }

    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const rawDistance = (maxDim / 2 / Math.tan(fovRad / 2)) * padding;
    const distance = THREE.MathUtils.clamp(
      rawDistance,
      this.options.minDistance,
      this.options.maxDistance
    );

    const direction = this.scratchOffset
      .copy(this.camera.position)
      .sub(this.target);
    if (direction.lengthSq() < 1e-6) {
      direction.set(0, 0.35, 1);
    }
    direction.normalize().multiplyScalar(distance);

    this.target.copy(center);
    this.camera.position.copy(center).add(direction);
    this.sphericalDelta.set(0, 0, 0);
    this.panOffset.set(0, 0, 0);
    this.pendingScale = 1;
    this.syncCamera();
  }

  /** Resets the camera and target back to their initial coordinates. */
  reset(): void {
    this.camera.position.copy(this.initialPosition);
    this.target.copy(this.initialTarget);
    this.sphericalDelta.set(0, 0, 0);
    this.panOffset.set(0, 0, 0);
    this.pendingScale = 1;
    this.syncCamera();
  }

  /** Advances damping, auto-rotation, and camera transforms for the current frame. */
  update(deltaSeconds: number): void {
    if (this.options.enabled && this.options.autoRotate) {
      this.sphericalDelta.theta -=
        AUTO_ROTATE_RADIANS_PER_SECOND *
        this.options.autoRotateSpeed *
        deltaSeconds;
    }

    this.scratchOffset.copy(this.camera.position).sub(this.target);
    this.spherical.setFromVector3(this.scratchOffset);

    const damping = this.options.damping
      ? THREE.MathUtils.clamp(this.options.dampingFactor, 0.01, 1)
      : 1;

    this.spherical.theta += this.sphericalDelta.theta * damping;
    this.spherical.phi += this.sphericalDelta.phi * damping;

    const minPhi = Math.max(POLAR_EPSILON, this.options.minPolarAngle);
    const maxPhi = Math.min(Math.PI - POLAR_EPSILON, this.options.maxPolarAngle);
    this.spherical.phi = THREE.MathUtils.clamp(this.spherical.phi, minPhi, maxPhi);

    this.spherical.radius = THREE.MathUtils.clamp(
      this.spherical.radius * this.pendingScale,
      this.options.minDistance,
      this.options.maxDistance
    );

    if (this.options.damping) {
      this.target.addScaledVector(this.panOffset, damping);
      this.sphericalDelta.theta *= 1 - damping;
      this.sphericalDelta.phi *= 1 - damping;
      this.panOffset.multiplyScalar(1 - damping);
    } else {
      this.target.add(this.panOffset);
      this.sphericalDelta.set(0, 0, 0);
      this.panOffset.set(0, 0, 0);
    }

    this.pendingScale = 1;
    this.spherical.makeSafe();
    this.scratchOffset.setFromSpherical(this.spherical);
    this.camera.position.copy(this.target).add(this.scratchOffset);
    this.camera.lookAt(this.target);
  }

  private syncCamera(): void {
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld();
  }
}
