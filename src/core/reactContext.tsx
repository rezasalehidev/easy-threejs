import * as React from 'react';
import { loadModel } from './assetLoader.js';
import type {
  AssetResolver,
  FrameCallback,
  LoadedModel,
  LoadModelOptions,
  ModelSource,
  OrbitControllerHandle,
  ThreeContext,
  UseModelResult,
} from './types.js';

export interface ThreeReactContextValue {
  context: ThreeContext | null;
  assetResolver: AssetResolver | null;
}

export const ThreeReactContext = React.createContext<ThreeReactContextValue>({
  context: null,
  assetResolver: null,
});

/** Returns the active `ThreeContext`, or `null` if the canvas is not ready yet. */
export function useOptionalThree(): ThreeContext | null {
  return React.useContext(ThreeReactContext).context;
}

/** Returns the active `ThreeContext`. Throws if used outside `<ThreeCanvas>`. */
export function useThree(): ThreeContext {
  const { context } = React.useContext(ThreeReactContext);
  if (!context) {
    throw new Error(
      'easy-threejs: useThree() must be used inside a mounted <ThreeCanvas>.'
    );
  }
  return context;
}

/** Returns the cross-platform `OrbitControllerHandle`, or `null` before mount. */
export function useCameraControls(): OrbitControllerHandle | null {
  const context = useOptionalThree();
  return context?.controls ?? null;
}

/**
 * Registers a callback to run on every animation frame while mounted.
 * Uses a ref internally so inline callbacks do not resubscribe on re-renders.
 */
export function useFrame(callback: FrameCallback): void {
  const context = useOptionalThree();
  const callbackRef = React.useRef<FrameCallback>(callback);
  callbackRef.current = callback;

  React.useEffect(() => {
    if (!context) {
      return;
    }

    return context.subscribeFrame((state) => {
      callbackRef.current(state);
    });
  }, [context]);
}

export interface UseModelHookOptions extends LoadModelOptions {
  resolver?: AssetResolver;
  addToScene?: boolean;
  fitCamera?: boolean;
  onLoad?: (model: LoadedModel) => void;
  onError?: (error: Error) => void;
}

/**
 * Loads a GLTF/GLB model across Web and React Native, optionally adds it to the
 * active scene, registers animations, and disposes resources automatically.
 */
export function useModel(
  source: ModelSource | null | undefined,
  options: UseModelHookOptions = {}
): UseModelResult {
  const { context, assetResolver } = React.useContext(ThreeReactContext);
  const resolver = options.resolver ?? assetResolver;

  const [model, setModel] = React.useState<LoadedModel | null>(null);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<Error | null>(null);

  const callbacksRef = React.useRef({
    onLoad: options.onLoad,
    onError: options.onError,
  });
  callbacksRef.current = {
    onLoad: options.onLoad,
    onError: options.onError,
  };

  const {
    autoPlayAnimation,
    center,
    targetSize,
    addToScene = true,
    fitCamera = false,
  } = options;

  React.useEffect(() => {
    if (source === null || source === undefined || !resolver) {
      setModel(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    let loadedInstance: LoadedModel | null = null;
    let unregisterMixer: (() => void) | null = null;

    setLoading(true);
    setError(null);

    loadModel({
      source,
      resolver,
      options: { autoPlayAnimation, center, targetSize },
    })
      .then((loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }

        loadedInstance = loaded;
        if (context) {
          if (addToScene) {
            context.scene.add(loaded.scene);
          }
          if (fitCamera) {
            context.fitCamera(loaded.scene);
          }
          if (loaded.mixer) {
            unregisterMixer = context.registerMixer(loaded.mixer);
          }
        }

        setModel(loaded);
        setLoading(false);
        callbacksRef.current.onLoad?.(loaded);
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        const normalized = err instanceof Error ? err : new Error(String(err));
        setError(normalized);
        setLoading(false);
        callbacksRef.current.onError?.(normalized);
      });

    return () => {
      cancelled = true;
      unregisterMixer?.();
      if (loadedInstance) {
        context?.scene.remove(loadedInstance.scene);
        loadedInstance.dispose();
      }
    };
  }, [
    source,
    resolver,
    context,
    autoPlayAnimation,
    center,
    targetSize,
    addToScene,
    fitCamera,
  ]);

  return { model, loading, error };
}
