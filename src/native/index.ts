import type { StyleProp, ViewStyle } from 'react-native';
import { createModelViewer } from '../core/components/ModelViewer.js';
import { ThreeCanvas } from './ThreeCanvas.js';

export * from '../core/index.js';
export { createNativeAssetResolver } from './assetResolver.js';
export {
  createNativeCanvasShim,
  ensureThreeNativeGlobals,
  patchExpoGlContext,
} from './glPolyfills.js';
export type { ExpoWebGLContext } from './glPolyfills.js';
export { ThreeCanvas } from './ThreeCanvas.js';
export {
  calculateTouchMetrics,
  createNativeTouchResponder,
  isTapGesture,
} from './touchControls.js';

/** Zero-boilerplate GLTF/GLB model viewer for React Native. */
export const ModelViewer =
  createModelViewer<StyleProp<ViewStyle>>(ThreeCanvas);
