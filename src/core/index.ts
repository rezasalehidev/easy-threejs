export { loadModel } from './assetLoader.js';
export { createModelViewer } from './components/ModelViewer.js';
export {
  disposeObject3D,
  disposeRenderer,
  ResourceTracker,
} from './disposer.js';
export { createThreeContext } from './engine.js';
export type { CreateThreeContextOptions } from './engine.js';
export { FrameLoopManager } from './frameLoop.js';
export type { FrameLoopConfig } from './frameLoop.js';
export {
  applyLightingPreset,
  clearLightingPreset,
  LIGHTING_RIG_TAG,
} from './lighting.js';
export { OrbitController } from './orbitController.js';
export {
  centerObject,
  createBox,
  createGridFloor,
  createSphere,
  createTorus,
  normalizeObjectSize,
} from './primitives.js';
export type {
  BoxOptions,
  GridFloorOptions,
  PrimitiveMeshOptions,
  SphereOptions,
  TorusOptions,
} from './primitives.js';
export { pickSceneObject, screenToNdc } from './raycaster.js';
export {
  ThreeReactContext,
  useCameraControls,
  useFrame,
  useModel,
  useOptionalThree,
  useThree,
} from './reactContext.js';
export type {
  ThreeReactContextValue,
  UseModelHookOptions,
} from './reactContext.js';
export type {
  AssetResolver,
  BackgroundOption,
  CameraOptions,
  DisposableResource,
  FitCameraOptions,
  FrameCallback,
  FrameState,
  LightingPreset,
  LoadedModel,
  LoadModelOptions,
  ModelSource,
  ModelViewerProps,
  ObjectPressEvent,
  OrbitControllerHandle,
  OrbitControlsOptions,
  ThreeCanvasProps,
  ThreeContext,
  UseModelResult,
  Vec3Tuple,
} from './types.js';
