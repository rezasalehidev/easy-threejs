import type * as React from 'react';
import type * as THREE from 'three';

/** Three-element numeric tuple representing X, Y, Z coordinates. */
export type Vec3Tuple = [number, number, number];

/** Supported built-in studio lighting presets. */
export type LightingPreset = 'studio' | 'outdoor' | 'dramatic' | 'soft' | 'none';

/** Canvas background option: CSS/hex color string, numeric hex, or transparent. */
export type BackgroundOption = string | number | 'transparent';

/** Supported model sources across Web and React Native. */
export type ModelSource = string | number | ArrayBuffer | { uri: string };

/** Camera initialization options. */
export interface CameraOptions {
  fov?: number;
  near?: number;
  far?: number;
  position?: Vec3Tuple;
  target?: Vec3Tuple;
}

/** Cross-platform orbit, zoom, and pan controller options. */
export interface OrbitControlsOptions {
  enabled?: boolean;
  enableRotate?: boolean;
  enableZoom?: boolean;
  enablePan?: boolean;
  damping?: boolean;
  dampingFactor?: number;
  autoRotate?: boolean;
  autoRotateSpeed?: number;
  minDistance?: number;
  maxDistance?: number;
  minPolarAngle?: number;
  maxPolarAngle?: number;
  rotateSpeed?: number;
  zoomSpeed?: number;
  panSpeed?: number;
}

/** Interface implemented by the cross-platform orbit camera controller. */
export interface OrbitControllerHandle {
  update(deltaSeconds: number): void;
  rotateBy(deltaX: number, deltaY: number): void;
  panBy(deltaX: number, deltaY: number): void;
  zoomBy(scaleFactor: number): void;
  setTarget(position: Vec3Tuple): void;
  setPosition(position: Vec3Tuple): void;
  getTarget(): THREE.Vector3;
  fitToBox(box: THREE.Box3, padding?: number): void;
  reset(): void;
  configure(options: OrbitControlsOptions): void;
}

/** Frame tick payload delivered to `useFrame` and `onFrame` callbacks. */
export interface FrameState {
  delta: number;
  elapsed: number;
  fps: number;
  context: ThreeContext;
}

/** Callback invoked once per animation frame. */
export type FrameCallback = (state: FrameState) => void;

/** Event payload emitted when a user taps or clicks a 3D object. */
export interface ObjectPressEvent {
  object: THREE.Object3D;
  point: THREE.Vector3;
  distance: number;
  screenX: number;
  screenY: number;
}

/** Loaded GLTF/GLB model wrapper with animation helpers and disposal. */
export interface LoadedModel {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  mixer: THREE.AnimationMixer | null;
  playAnimation(nameOrIndex?: string | number): THREE.AnimationAction | null;
  stopAnimations(): void;
  dispose(): void;
}

/** Options accepted by `fitCamera`. */
export interface FitCameraOptions {
  padding?: number;
}

/** Unified imperative Three.js engine handle exposed on both Web and React Native. */
export interface ThreeContext {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly controls: OrbitControllerHandle;
  readonly width: number;
  readonly height: number;
  track<T extends DisposableResource>(resource: T): T;
  add(...objects: THREE.Object3D[]): void;
  remove(...objects: THREE.Object3D[]): void;
  clear(): void;
  setBackground(background: BackgroundOption): void;
  setLighting(preset: LightingPreset): void;
  fitCamera(target: THREE.Object3D, options?: FitCameraOptions): void;
  pick(screenX: number, screenY: number): ObjectPressEvent | null;
  registerMixer(mixer: THREE.AnimationMixer): () => void;
  subscribeFrame(callback: FrameCallback): () => void;
  resize(width: number, height: number, pixelRatio?: number): void;
  pause(): void;
  resume(): void;
  dispose(): void;
}

/** Union of Three.js resources managed by the auto-disposal tracker. */
export type DisposableResource =
  | THREE.Object3D
  | THREE.BufferGeometry
  | THREE.Material
  | THREE.Texture
  | THREE.AnimationMixer;

/** Platform-specific asset resolver interface used by `loadModel` and `useModel`. */
export interface AssetResolver {
  resolveModelData(source: ModelSource): Promise<{ buffer?: ArrayBuffer; url?: string }>;
}

/** Options for loading a 3D model via `useModel` or `loadModel`. */
export interface LoadModelOptions {
  autoPlayAnimation?: boolean | string | number;
  center?: boolean;
  targetSize?: number;
}

/** Return state of the `useModel` hook. */
export interface UseModelResult {
  model: LoadedModel | null;
  loading: boolean;
  error: Error | null;
}

/** Shared props for `<ThreeCanvas>` across React.js and React Native. */
export interface ThreeCanvasProps<TStyle = unknown> {
  style?: TStyle;
  className?: string;
  background?: BackgroundOption;
  lighting?: LightingPreset;
  camera?: CameraOptions;
  controls?: OrbitControlsOptions | boolean;
  shadows?: boolean;
  antialias?: boolean;
  maxPixelRatio?: number;
  maxFps?: number;
  paused?: boolean;
  fallback?: React.ReactNode;
  children?: React.ReactNode;
  onReady?: (context: ThreeContext) => void | (() => void);
  onFrame?: FrameCallback;
  onObjectPress?: (event: ObjectPressEvent) => void;
  onError?: (error: Error) => void;
}

/** Props for the zero-boilerplate `<ModelViewer>` component. */
export interface ModelViewerProps<TStyle = unknown>
  extends Omit<ThreeCanvasProps<TStyle>, 'children'> {
  source: ModelSource | null | undefined;
  autoRotate?: boolean;
  autoFit?: boolean;
  centerModel?: boolean;
  normalizeSize?: number;
  autoPlayAnimation?: boolean | string | number;
  loadingFallback?: React.ReactNode;
  onModelLoad?: (model: LoadedModel) => void;
  onModelError?: (error: Error) => void;
}
