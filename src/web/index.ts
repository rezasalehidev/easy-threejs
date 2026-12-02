import type * as React from 'react';
import { createModelViewer } from '../core/components/ModelViewer.js';
import { ThreeCanvas } from './ThreeCanvas.js';

export * from '../core/index.js';
export { createWebAssetResolver } from './assetResolver.js';
export { attachWebPointerControls } from './pointerControls.js';
export { ThreeCanvas } from './ThreeCanvas.js';

/** Zero-boilerplate GLTF/GLB model viewer for React.js (Web). */
export const ModelViewer = createModelViewer<React.CSSProperties>(ThreeCanvas);
