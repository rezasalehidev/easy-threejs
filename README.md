# easy-threejs

[![npm version](https://img.shields.io/npm/v/easy-threejs.svg)](https://www.npmjs.com/package/easy-threejs)
[![license](https://img.shields.io/npm/l/easy-threejs.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6.svg)](https://www.typescriptlang.org/)
[![Platforms](https://img.shields.io/badge/Platforms-React%20Native%20%7C%20Expo%20%7C%20React.js-0ea5e9.svg)](#how-it-works)

**Simple yet full-powered Three.js for React Native, Expo, and React.js.**  
Render 3D scenes and GLTF/GLB models with one unified API across mobile and web — featuring studio lighting presets, built-in touch & mouse orbit controls, raycast tap picking, React hooks, and automatic GPU memory disposal.

> **No `expo-three` required.** Includes lightweight `expo-gl` WebGL shims, multi-touch gesture handling, and automatic `AppState` pause/resume out of the box.

---

## Table of Contents

- [Why easy-threejs?](#why-easy-threejs)
- [How It Works](#how-it-works)
- [Requirements](#requirements)
- [Installation](#installation)
  - [React Native / Expo](#react-native--expo)
  - [React.js (Web / Vite / Next.js)](#reactjs-web--vite--nextjs)
- [Quick Start](#quick-start)
  - [1. Zero-Boilerplate Model Viewer](#1-zero-boilerplate-model-viewer)
  - [2. Declarative Scene with Hooks (`useFrame` & `useThree`)](#2-declarative-scene-with-hooks-useframe--usethree)
  - [3. Imperative Pro Mode (`onReady`)](#3-imperative-pro-mode-onready)
- [Feature Guides](#feature-guides)
  - [Lighting Presets](#lighting-presets)
  - [Cross-Platform Camera & Orbit Controls](#cross-platform-camera--orbit-controls)
  - [3D Object Tap / Click Picking (`onObjectPress`)](#3d-object-tap--click-picking-onobjectpress)
  - [Loading Models & Animations (`useModel`)](#loading-models--animations-usemodel)
  - [Primitive & Layout Helpers](#primitive--layout-helpers)
  - [Automatic GPU Resource Disposal](#automatic-gpu-resource-disposal)
- [API Reference](#api-reference)
  - [`<ThreeCanvas>` Props](#threecanvas-props)
  - [`<ModelViewer>` Props](#modelviewer-props)
  - [`ThreeContext` Methods & Properties](#threecontext-methods--properties)
  - [React Hooks](#react-hooks)
  - [Subpath Exports](#subpath-exports)
- [Troubleshooting](#troubleshooting)
- [Development & Publishing](#development--publishing)
- [License](#license)

---

## Why easy-threejs?

| Pain Point in Raw RN + Three.js | How `easy-threejs` Solves It |
| :--- | :--- |
| `OrbitControls` breaks without a browser DOM | Custom spherical `OrbitController` driven by pure deltas — works with mouse/wheel/touch on Web and `PanResponder` on React Native. |
| `expo-three` version conflicts & pixel-store warnings | Built-in `expo-gl` canvas shim & `pixelStorei` guard directly against official `three`. |
| GPU memory leaks on screen navigation | `ctx.add(...)`, `ctx.track(...)`, and `useModel(...)` automatically dispose geometries, materials, textures, and renderers on unmount. |
| Repetitive camera, lighting, and resize boilerplate | One-prop `lighting="studio"`, `fitCamera(obj)`, `ResizeObserver` (Web), and `onLayout` + DPR scaling (RN). |
| Battery drain when mobile app is backgrounded | Automatically pauses and resumes the animation loop via React Native `AppState`. |

---

## How It Works

`easy-threejs` uses conditional package `exports` (`"react-native"` vs `"import"` / `"require"`) so your components import from `'easy-threejs'` everywhere while bundlers pick the optimal platform renderer:

```text
                        import { ThreeCanvas, ModelViewer, useFrame } from 'easy-threejs'
                                                      │
                       ┌──────────────────────────────┴──────────────────────────────┐
                       ▼                                                             ▼
      React Native / Expo ("react-native")                           React.js / Web (default)
      ┌──────────────────────────────────┐                           ┌──────────────────────────────────┐
      │ expo-gl <GLView> + Canvas Shim   │                           │ HTML5 <canvas> + ResizeObserver  │
      │ PanResponder (Orbit/Pinch/Pan)   │                           │ Pointer + Wheel Controls         │
      │ expo-asset / FileSystem Loader   │                           │ Fetch ArrayBuffer Loader         │
      │ AppState Auto-Pause / Resume     │                           │ DPR Clamping & High-Perf Context │
      └────────────────┬─────────────────┘                           └─────────────────┬────────────────┘
                       └──────────────────────────────┬────────────────────────────────┘
                                                      ▼
                                     Shared Core Engine (src/core)
                       • Scene, PerspectiveCamera, WebGLRenderer (ACESFilmic + sRGB)
                       • Spherical OrbitController  • Studio Lighting Presets
                       • FrameLoopManager (delta clamp + maxFps)  • Raycaster Picking
                       • ResourceTracker & Recursive GPU Disposer  • GLTFLoader + Animations
```

---

## Requirements

- **React** `>= 18.0.0`
- **Three.js** `>= 0.160.0`
- **React Native** `>= 0.72.0` *(only when targeting React Native / Expo)*
- **Node.js** `>= 18.18.0` *(for building / tooling)*

---

## Installation

### React Native / Expo

```bash
# pnpm (recommended)
pnpm add easy-threejs three expo-gl expo-asset

# npm
npm install easy-threejs three expo-gl expo-asset

# yarn
yarn add easy-threejs three expo-gl expo-asset
```

*(Optional: install `expo-file-system` if you load local `file://` models on older React Native runtimes.)*

### React.js (Web / Vite / Next.js)

```bash
# pnpm (recommended)
pnpm add easy-threejs three
pnpm add -D @types/three

# npm
npm install easy-threejs three
npm install -D @types/three
```

---

## Quick Start

### 1. Zero-Boilerplate Model Viewer

Display any `.glb` or `.gltf` model with automatic centering, size normalization, camera framing, studio lighting, and orbit controls:

```tsx
import { ModelViewer } from 'easy-threejs';

export function ProductShowcase() {
  return (
    <ModelViewer
      style={{ flex: 1, height: 420 }}
      source="https://modelviewer.dev/shared-assets/models/Astronaut.glb"
      lighting="studio"
      autoRotate
      autoFit
    />
  );
}
```

In React Native / Expo, you can also pass a bundled asset directly via `require(...)`:

```tsx
<ModelViewer
  style={{ flex: 1 }}
  source={require('./assets/helmet.glb')}
  lighting="dramatic"
  autoRotate
  onModelLoad={(model) => {
    console.log('Animations:', model.animations.map((a) => a.name));
  }}
/>
```

> [!TIP]
> For Metro bundler to resolve `.glb` / `.gltf` files with `require()`, ensure `'glb'` and `'gltf'` are included in `resolver.assetExts` inside `metro.config.js`.

### 2. Declarative Scene with Hooks (`useFrame` & `useThree`)

Build custom interactive 3D scenes using React hooks — identical code on Web and React Native:

```tsx
import { useEffect, useRef } from 'react';
import type * as THREE from 'three';
import {
  ThreeCanvas,
  createBox,
  createGridFloor,
  useFrame,
  useThree,
} from 'easy-threejs';

function SpinningCube() {
  const ctx = useThree();
  const cubeRef = useRef<THREE.Mesh | null>(null);

  useEffect(() => {
    const cube = createBox({
      color: '#4f8cff',
      position: [0, 0.8, 0],
      name: 'hero-cube',
    });
    const floor = createGridFloor();
    cubeRef.current = cube;

    ctx.add(cube, floor);
    return () => {
      ctx.remove(cube, floor);
    };
  }, [ctx]);

  useFrame(({ delta }) => {
    if (cubeRef.current) {
      cubeRef.current.rotation.y += delta * 1.2;
      cubeRef.current.rotation.x += delta * 0.5;
    }
  });

  return null;
}

export function SceneScreen() {
  return (
    <ThreeCanvas
      style={{ flex: 1, height: 480 }}
      lighting="studio"
      background="#0b1020"
      onObjectPress={({ object }) => {
        console.log('Pressed 3D object:', object.name);
      }}
    >
      <SpinningCube />
    </ThreeCanvas>
  );
}
```

### 3. Imperative Pro Mode (`onReady`)

Need full Three.js control (custom shaders, procedural meshes, post-setup hooks, or external state)? Use `onReady(ctx)`:

```tsx
import * as THREE from 'three';
import { ThreeCanvas } from 'easy-threejs';

export function ProScene() {
  return (
    <ThreeCanvas
      style={{ flex: 1, height: 480 }}
      lighting="outdoor"
      camera={{ fov: 45, position: [0, 2, 5] }}
      onReady={(ctx) => {
        const knot = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.75, 0.24, 128, 32),
          new THREE.MeshStandardMaterial({
            color: '#f59e0b',
            metalness: 0.75,
            roughness: 0.2,
          })
        );
        knot.castShadow = true;
        ctx.add(knot);

        const unsubscribe = ctx.subscribeFrame(({ delta }) => {
          knot.rotation.y += delta * 0.8;
        });

        return () => {
          unsubscribe();
        };
      }}
    />
  );
}
```

---

## Feature Guides

### Lighting Presets

Switch lighting rigs with a single prop (`lighting`) or dynamically via `ctx.setLighting(preset)`:

| Preset | Description |
| :--- | :--- |
| `'studio'` *(default)* | Balanced 3-point rig (hemisphere + shadow-casting key + cool fill + rim). Ideal for products & characters. |
| `'outdoor'` | Bright sky/ground hemisphere light paired with a warm overhead directional sun. |
| `'dramatic'` | High-contrast warm key light with a cool blue rim light for moody renders. |
| `'soft'` | Even, low-contrast ambient + hemisphere illumination. |
| `'none'` | Removes the preset rig completely so you can manage custom lights yourself. |

### Cross-Platform Camera & Orbit Controls

The built-in `OrbitController` uses the same spherical math across mobile and desktop:

| Gesture / Input | React Native | React.js (Web) |
| :--- | :--- | :--- |
| **Orbit / Rotate** | 1-finger drag | Left mouse drag / 1-finger touch |
| **Zoom** | 2-finger pinch | Mouse wheel / 2-finger pinch |
| **Pan** | 2-finger drag | Right-click drag / `Shift` + drag / 2-finger drag |
| **Pick Object** | Quick 1-finger tap | Click / quick tap |

Programmatic control via `useCameraControls()` or `ctx.controls`:

```tsx
const controls = useCameraControls();

controls?.setTarget([0, 1, 0]);
controls?.setPosition([3, 2, 4]);
controls?.reset();
```

### 3D Object Tap / Click Picking (`onObjectPress`)

Pass `onObjectPress` to `<ThreeCanvas>` or `<ModelViewer>` to raycast taps/clicks automatically:

```tsx
<ThreeCanvas
  onObjectPress={({ object, point, distance }) => {
    console.log(object.name, point.toArray(), distance);
  }}
/>
```

To exclude helper meshes or backgrounds from raycasting, set `object.userData.pickable = false` (already set automatically on `createGridFloor()` and preset lighting rigs).

### Loading Models & Animations (`useModel`)

Use `useModel` directly when you want custom loading UI or multiple models inside one scene:

```tsx
import { useModel } from 'easy-threejs';

function Character({ url }: { url: string }) {
  const { model, loading, error } = useModel(url, {
    center: true,
    targetSize: 2.2,
    autoPlayAnimation: 'Walk',
    fitCamera: true,
  });

  if (loading || error || !model) {
    return null;
  }

  return null;
}
```

Returned `LoadedModel` gives you:
- `model.scene` (`THREE.Group`)
- `model.animations` (`THREE.AnimationClip[]`)
- `model.mixer` (`THREE.AnimationMixer | null`, registered automatically with the frame loop)
- `model.playAnimation(nameOrIndex?)` and `model.stopAnimations()`

### Primitive & Layout Helpers

```ts
import {
  createBox,
  createSphere,
  createTorus,
  createGridFloor,
  centerObject,
  normalizeObjectSize,
} from 'easy-threejs';
```

### Automatic GPU Resource Disposal

- `ctx.add(...objects)` adds objects to `scene` **and** registers them in `ResourceTracker`.
- `ctx.remove(...objects)` removes and immediately disposes geometries, materials, and textures.
- `ctx.clear()` clears and disposes all user objects while keeping the active lighting rig intact.
- Unmounting `<ThreeCanvas>` cancels the animation loop, cleans up listeners, and disposes the scene and `WebGLRenderer`.

---

## API Reference

### `<ThreeCanvas>` Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `style` | `CSSProperties` (Web) / `StyleProp<ViewStyle>` (RN) | — | Container style. |
| `className` | `string` | — | CSS class name (Web only). |
| `background` | `string \| number \| 'transparent'` | `'#0b1020'` | Scene clear color or `'transparent'`. |
| `lighting` | `LightingPreset` | `'studio'` | Built-in lighting rig preset. |
| `camera` | `CameraOptions` | `{ fov: 45, near: 0.1, far: 1000, position: [0, 1.8, 4.5] }` | Initial perspective camera configuration. |
| `controls` | `OrbitControlsOptions \| boolean` | `true` | Configure or disable orbit/pan/zoom controls. |
| `shadows` | `boolean` | `true` | Enables `PCFSoftShadowMap` shadows. |
| `antialias` | `boolean` | `true` | Enables WebGL antialiasing / MSAA (`4` samples on `GLView`). |
| `maxPixelRatio` | `number` | `2` | Upper cap for device pixel ratio to preserve battery & FPS. |
| `maxFps` | `number` | — | Optional frame rate cap (e.g. `30` for low-power mode). |
| `paused` | `boolean` | `false` | Pauses/resumes the render loop. |
| `fallback` | `ReactNode` | `null` | Rendered if WebGL / `expo-gl` initialization fails. |
| `onReady` | `(ctx: ThreeContext) => void \| (() => void)` | — | Called once the renderer & scene are ready; optional cleanup return. |
| `onFrame` | `(state: FrameState) => void` | — | Per-frame callback (`{ delta, elapsed, fps, context }`). |
| `onObjectPress` | `(event: ObjectPressEvent) => void` | — | Emitted when a pickable 3D object is tapped/clicked. |
| `onError` | `(error: Error) => void` | — | Initialization error callback. |

### `<ModelViewer>` Props

Accepts all `<ThreeCanvas>` props (except `children`) plus:

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `source` | `string \| number \| ArrayBuffer \| { uri: string } \| null` | — | GLTF/GLB URL, `require(...)` asset ID (RN), `{ uri }`, or `ArrayBuffer`. |
| `autoRotate` | `boolean` | `false` | Enables smooth turntable rotation. |
| `autoFit` | `boolean` | `true` | Frames the camera automatically around the loaded model. |
| `centerModel` | `boolean` | `true` | Centers the model around `[0, 0, 0]`. |
| `normalizeSize` | `number` | `2.4` | Scales the model's largest dimension to this size. |
| `autoPlayAnimation` | `boolean \| string \| number` | `true` | Auto-plays clip `0`, a named clip, or disables auto-play (`false`). |
| `loadingFallback` | `ReactNode` | `null` | Element rendered while the model is loading. |
| `onModelLoad` | `(model: LoadedModel) => void` | — | Called when the model finishes loading. |
| `onModelError` | `(error: Error) => void` | — | Called if model loading fails. |

### `ThreeContext` Methods & Properties

- **Properties**: `scene`, `camera`, `renderer`, `controls`, `width`, `height`
- **Scene & Disposal**: `add(...objects)`, `remove(...objects)`, `clear()`, `track(resource)`, `dispose()`
- **Environment & Framing**: `setBackground(bg)`, `setLighting(preset)`, `fitCamera(target, { padding })`, `resize(w, h, dpr)`
- **Loop & Interaction**: `subscribeFrame(cb)`, `registerMixer(mixer)`, `pick(x, y)`, `pause()`, `resume()`

### React Hooks

- `useThree()` — Returns `ThreeContext` (throws if called outside a mounted `<ThreeCanvas>`).
- `useOptionalThree()` — Returns `ThreeContext | null` safely.
- `useFrame(callback)` — Subscribes to per-frame `{ delta, elapsed, fps, context }` updates.
- `useCameraControls()` — Returns `OrbitControllerHandle | null`.
- `useModel(source, options)` — Loads a GLTF/GLB model and returns `{ model, loading, error }`.

### Subpath Exports

- `easy-threejs` — Auto-resolves to Native on React Native and Web on React.js.
- `easy-threejs/native` — Explicit React Native entrypoint (`expo-gl`).
- `easy-threejs/web` — Explicit React.js browser entrypoint.
- `easy-threejs/core` — Platform-agnostic engine, `OrbitController`, lighting presets, raycaster, and disposer utilities.

---

## Troubleshooting

### `"expo-gl" is required for React Native rendering`
Install `expo-gl` (and rebuild your Expo Dev Client or native binary if not using Expo Go):
```bash
pnpm add expo-gl expo-asset
```

### `require('./model.glb')` fails in Metro bundler
Add `glb` and `gltf` to `resolver.assetExts` in your project's `metro.config.js`:
```js
const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('glb', 'gltf');
module.exports = config;
```

### Next.js App Router (`'use client'`)
`<ThreeCanvas>` and `<ModelViewer>` use browser APIs and React hooks. Add `'use client';` at the top of components rendering them in Next.js App Router.

---

## Development & Publishing

```bash
pnpm install
pnpm run typecheck
pnpm test
pnpm run build
```

Publishing to npm runs `clean`, `typecheck`, `test`, and `build` automatically via `prepublishOnly`:

```bash
pnpm publish --access public
```

---

## License

[MIT](./LICENSE) © rezasalehidev
