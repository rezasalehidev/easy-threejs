import * as THREE from 'three';
import {
  disposeObject3D,
  disposeRenderer,
  ResourceTracker,
} from './disposer.js';
import { FrameLoopManager } from './frameLoop.js';
import { applyLightingPreset, LIGHTING_RIG_TAG } from './lighting.js';
import { OrbitController } from './orbitController.js';
import { pickSceneObject } from './raycaster.js';
import type {
  BackgroundOption,
  CameraOptions,
  DisposableResource,
  FitCameraOptions,
  FrameCallback,
  LightingPreset,
  ObjectPressEvent,
  OrbitControlsOptions,
  ThreeContext,
} from './types.js';

const DEFAULT_FOV = 45;
const DEFAULT_NEAR = 0.1;
const DEFAULT_FAR = 1000;
const DEFAULT_CAMERA_POSITION: [number, number, number] = [0, 1.8, 4.5];
const DEFAULT_BACKGROUND: BackgroundOption = '#0b1020';

export interface CreateThreeContextOptions {
  renderer: THREE.WebGLRenderer;
  width: number;
  height: number;
  pixelRatio?: number;
  maxPixelRatio?: number;
  background?: BackgroundOption;
  lighting?: LightingPreset;
  camera?: CameraOptions;
  controls?: OrbitControlsOptions | boolean;
  shadows?: boolean;
  maxFps?: number;
  paused?: boolean;
  onAfterRender?: () => void;
}

function configureRendererDefaults(
  renderer: THREE.WebGLRenderer,
  shadows: boolean
): void {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}

function applyBackground(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  background: BackgroundOption
): void {
  if (background === 'transparent') {
    scene.background = null;
    renderer.setClearColor(0x000000, 0);
    return;
  }

  const color = new THREE.Color(background);
  scene.background = color;
  renderer.setClearColor(color, 1);
}

function resolveControlsOptions(
  controls?: OrbitControlsOptions | boolean
): OrbitControlsOptions {
  if (controls === false) {
    return { enabled: false };
  }
  if (controls === true || controls === undefined) {
    return { enabled: true };
  }
  return controls;
}

/** Creates a unified, auto-disposing Three.js engine context for Web or React Native. */
export function createThreeContext(
  options: CreateThreeContextOptions
): ThreeContext {
  const {
    renderer,
    maxPixelRatio = 2,
    background = DEFAULT_BACKGROUND,
    lighting = 'studio',
    camera: cameraOpts = {},
    controls: controlsOpts,
    shadows = true,
    maxFps,
    paused = false,
    onAfterRender,
  } = options;

  let viewportWidth = Math.max(options.width, 1);
  let viewportHeight = Math.max(options.height, 1);
  let disposed = false;

  configureRendererDefaults(renderer, shadows);

  const scene = new THREE.Scene();
  applyBackground(scene, renderer, background);
  applyLightingPreset(scene, lighting);

  const camera = new THREE.PerspectiveCamera(
    cameraOpts.fov ?? DEFAULT_FOV,
    viewportWidth / viewportHeight,
    cameraOpts.near ?? DEFAULT_NEAR,
    cameraOpts.far ?? DEFAULT_FAR
  );
  camera.position.set(...(cameraOpts.position ?? DEFAULT_CAMERA_POSITION));

  const controls = new OrbitController(
    camera,
    cameraOpts.target ?? [0, 0, 0],
    resolveControlsOptions(controlsOpts)
  );

  const tracker = new ResourceTracker();
  const mixers = new Set<THREE.AnimationMixer>();
  const raycaster = new THREE.Raycaster();

  const applyResize = (
    width: number,
    height: number,
    pixelRatio?: number
  ): void => {
    if (disposed || width <= 0 || height <= 0) {
      return;
    }

    viewportWidth = width;
    viewportHeight = height;

    if (pixelRatio !== undefined) {
      renderer.setPixelRatio(Math.min(pixelRatio, maxPixelRatio));
    }
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  applyResize(viewportWidth, viewportHeight, options.pixelRatio ?? 1);

  const frameLoop = new FrameLoopManager({
    maxFps,
    onTick: (delta, elapsed, fps) => {
      if (disposed) {
        return;
      }

      for (const mixer of mixers) {
        mixer.update(delta);
      }

      controls.update(delta);
      frameLoop.emitFrame({ delta, elapsed, fps, context });
      renderer.render(scene, camera);
    },
    onAfterRender,
  });

  const context: ThreeContext = {
    scene,
    camera,
    renderer,
    controls,
    get width() {
      return viewportWidth;
    },
    get height() {
      return viewportHeight;
    },
    track<T extends DisposableResource>(resource: T): T {
      return tracker.track(resource);
    },
    add(...objects: THREE.Object3D[]): void {
      for (const object of objects) {
        tracker.track(object);
        scene.add(object);
      }
    },
    remove(...objects: THREE.Object3D[]): void {
      for (const object of objects) {
        scene.remove(object);
        tracker.untrack(object);
        disposeObject3D(object);
      }
    },
    clear(): void {
      const removable = scene.children.filter(
        (child) => child.name !== LIGHTING_RIG_TAG
      );
      for (const child of removable) {
        scene.remove(child);
        tracker.untrack(child);
        disposeObject3D(child);
      }
    },
    setBackground(nextBackground: BackgroundOption): void {
      applyBackground(scene, renderer, nextBackground);
    },
    setLighting(preset: LightingPreset): void {
      applyLightingPreset(scene, preset);
    },
    fitCamera(target: THREE.Object3D, fitOptions?: FitCameraOptions): void {
      target.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(target);
      controls.fitToBox(box, fitOptions?.padding);
    },
    pick(screenX: number, screenY: number): ObjectPressEvent | null {
      return pickSceneObject({
        raycaster,
        camera,
        scene,
        screenX,
        screenY,
        width: viewportWidth,
        height: viewportHeight,
      });
    },
    registerMixer(mixer: THREE.AnimationMixer): () => void {
      mixers.add(mixer);
      return () => {
        mixers.delete(mixer);
      };
    },
    subscribeFrame(callback: FrameCallback): () => void {
      return frameLoop.subscribe(callback);
    },
    resize: applyResize,
    pause(): void {
      frameLoop.pause();
    },
    resume(): void {
      frameLoop.resume();
    },
    dispose(): void {
      if (disposed) {
        return;
      }
      disposed = true;
      frameLoop.dispose();
      mixers.clear();
      tracker.disposeAll();
      disposeObject3D(scene);
      scene.clear();
      disposeRenderer(renderer);
    },
  };

  if (paused) {
    frameLoop.pause();
  }
  frameLoop.start();

  return context;
}
