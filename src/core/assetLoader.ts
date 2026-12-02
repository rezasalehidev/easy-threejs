import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disposeObject3D } from './disposer.js';
import { centerObject, normalizeObjectSize } from './primitives.js';
import type {
  AssetResolver,
  LoadedModel,
  LoadModelOptions,
  ModelSource,
} from './types.js';

function createLoadedModel(gltf: GLTF): LoadedModel {
  const animations = gltf.animations ?? [];
  const mixer =
    animations.length > 0 ? new THREE.AnimationMixer(gltf.scene) : null;

  const findClip = (nameOrIndex?: string | number): THREE.AnimationClip | null => {
    if (animations.length === 0) {
      return null;
    }
    if (typeof nameOrIndex === 'number') {
      return animations[nameOrIndex] ?? null;
    }
    if (typeof nameOrIndex === 'string') {
      return THREE.AnimationClip.findByName(animations, nameOrIndex) ?? null;
    }
    return animations[0] ?? null;
  };

  return {
    scene: gltf.scene,
    animations,
    mixer,
    playAnimation(nameOrIndex?: string | number): THREE.AnimationAction | null {
      if (!mixer) {
        return null;
      }
      const clip = findClip(nameOrIndex);
      if (!clip) {
        return null;
      }
      mixer.stopAllAction();
      const action = mixer.clipAction(clip);
      action.reset().play();
      return action;
    },
    stopAnimations(): void {
      mixer?.stopAllAction();
    },
    dispose(): void {
      mixer?.stopAllAction();
      disposeObject3D(gltf.scene);
    },
  };
}

function applyModelTransforms(
  scene: THREE.Group,
  options: LoadModelOptions
): void {
  if (typeof options.targetSize === 'number' && options.targetSize > 0) {
    normalizeObjectSize(scene, options.targetSize);
  }
  if (options.center) {
    centerObject(scene);
  }
}

function applyAutoPlay(
  model: LoadedModel,
  autoPlay?: boolean | string | number
): void {
  if (autoPlay === undefined || autoPlay === false) {
    return;
  }
  const target = autoPlay === true ? 0 : autoPlay;
  model.playAnimation(target);
}

/** Loads and wraps a GLTF/GLB model using a platform-provided `AssetResolver`. */
export async function loadModel(params: {
  source: ModelSource;
  resolver: AssetResolver;
  options?: LoadModelOptions;
}): Promise<LoadedModel> {
  const { source, resolver, options = {} } = params;
  const loader = new GLTFLoader();
  const resolved = await resolver.resolveModelData(source);

  let gltf: GLTF;
  if (resolved.buffer) {
    gltf = await loader.parseAsync(resolved.buffer, resolved.url ?? '');
  } else if (resolved.url) {
    gltf = await loader.loadAsync(resolved.url);
  } else {
    throw new Error('easy-threejs: Unable to resolve model source.');
  }

  applyModelTransforms(gltf.scene, options);
  const model = createLoadedModel(gltf);
  applyAutoPlay(model, options.autoPlayAnimation);
  return model;
}
