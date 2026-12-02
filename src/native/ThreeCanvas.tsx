import * as React from 'react';
import {
  AppState,
  PixelRatio,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as THREE from 'three';
import { createThreeContext } from '../core/engine.js';
import { ThreeReactContext } from '../core/reactContext.js';
import type {
  OrbitControlsOptions,
  ThreeCanvasProps,
  ThreeContext,
} from '../core/types.js';
import { createNativeAssetResolver } from './assetResolver.js';
import {
  createNativeCanvasShim,
  ensureThreeNativeGlobals,
  patchExpoGlContext,
  type ExpoWebGLContext,
} from './glPolyfills.js';
import { createNativeTouchResponder } from './touchControls.js';

interface GLViewComponentProps {
  style?: StyleProp<ViewStyle>;
  msaaSamples?: number;
  onContextCreate: (gl: ExpoWebGLContext) => void;
}

type GLViewComponent = React.ComponentType<GLViewComponentProps>;

function resolveExpoGLView(): GLViewComponent | null {
  try {
    const mod = require('expo-gl') as { GLView?: GLViewComponent };
    return mod.GLView ?? null;
  } catch {
    return null;
  }
}

function normalizeControlsOptions(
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  glView: {
    flex: 1,
  },
});

/**
 * React Native Three.js canvas powered by `expo-gl` with built-in WebGL shims,
 * multi-touch orbit/pinch/pan controls, AppState auto-pause, and GPU disposal.
 */
export function ThreeCanvas(
  props: ThreeCanvasProps<StyleProp<ViewStyle>>
): React.ReactElement {
  const {
    style,
    background = '#0b1020',
    lighting = 'studio',
    camera,
    controls,
    shadows = true,
    antialias = true,
    maxPixelRatio = 2,
    maxFps,
    paused = false,
    fallback = null,
    children,
    onReady,
    onFrame,
    onObjectPress,
    onError,
  } = props;

  ensureThreeNativeGlobals();

  const GLView = React.useMemo(() => resolveExpoGLView(), []);
  const [context, setContext] = React.useState<ThreeContext | null>(null);
  const [initError, setInitError] = React.useState<Error | null>(null);

  const contextRef = React.useRef<ThreeContext | null>(null);
  const readyCleanupRef = React.useRef<void | (() => void)>(undefined);
  const layoutRef = React.useRef<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  const assetResolver = React.useMemo(() => createNativeAssetResolver(), []);
  const callbacksRef = React.useRef({
    onReady,
    onFrame,
    onObjectPress,
    onError,
  });
  callbacksRef.current = { onReady, onFrame, onObjectPress, onError };

  const touchResponder = React.useMemo(
    () =>
      createNativeTouchResponder({
        getControls: () => contextRef.current?.controls ?? null,
        onTap: (x, y) => {
          const hit = contextRef.current?.pick(x, y);
          if (hit) {
            callbacksRef.current.onObjectPress?.(hit);
          }
        },
      }),
    []
  );

  React.useEffect(() => {
    if (!GLView) {
      const missingError = new Error(
        'easy-threejs: "expo-gl" is required for React Native rendering. Install it with: pnpm add expo-gl'
      );
      setInitError(missingError);
      callbacksRef.current.onError?.(missingError);
    }
  }, [GLView]);

  const handleLayout = React.useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width <= 0 || height <= 0) {
      return;
    }
    layoutRef.current = { width, height };
    contextRef.current?.resize(width, height, PixelRatio.get());
  }, []);

  const handleContextCreate = React.useCallback(
    (rawGl: ExpoWebGLContext) => {
      try {
        const gl = patchExpoGlContext(rawGl);
        const dpr = PixelRatio.get() || 1;
        const logicalWidth =
          layoutRef.current.width > 0
            ? layoutRef.current.width
            : Math.max(gl.drawingBufferWidth / dpr, 1);
        const logicalHeight =
          layoutRef.current.height > 0
            ? layoutRef.current.height
            : Math.max(gl.drawingBufferHeight / dpr, 1);

        const effectiveDpr =
          logicalWidth > 0 && gl.drawingBufferWidth > 0
            ? gl.drawingBufferWidth / logicalWidth
            : dpr;

        const canvasShim = createNativeCanvasShim(
          gl,
          gl.drawingBufferWidth,
          gl.drawingBufferHeight
        );

        const renderer = new THREE.WebGLRenderer({
          canvas: canvasShim,
          context: gl,
          antialias,
          alpha: background === 'transparent',
        });

        const created = createThreeContext({
          renderer,
          width: logicalWidth,
          height: logicalHeight,
          pixelRatio: effectiveDpr,
          maxPixelRatio: Math.max(maxPixelRatio, effectiveDpr),
          background,
          lighting,
          camera,
          controls,
          shadows,
          maxFps,
          paused,
          onAfterRender: () => {
            gl.endFrameEXP();
          },
        });

        contextRef.current = created;
        setContext(created);
        readyCleanupRef.current = callbacksRef.current.onReady?.(created);
      } catch (err: unknown) {
        const normalized = err instanceof Error ? err : new Error(String(err));
        setInitError(normalized);
        callbacksRef.current.onError?.(normalized);
      }
    },
    // Created once per GLView mount; prop updates sync in effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  React.useEffect(() => {
    return () => {
      if (typeof readyCleanupRef.current === 'function') {
        readyCleanupRef.current();
      }
      contextRef.current?.dispose();
      contextRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    context?.setBackground(background);
  }, [context, background]);

  React.useEffect(() => {
    context?.setLighting(lighting);
  }, [context, lighting]);

  React.useEffect(() => {
    context?.controls.configure(normalizeControlsOptions(controls));
  }, [context, controls]);

  React.useEffect(() => {
    if (!context) {
      return;
    }
    if (paused) {
      context.pause();
    } else {
      context.resume();
    }
  }, [context, paused]);

  React.useEffect(() => {
    if (!context) {
      return;
    }
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && !paused) {
        context.resume();
      } else {
        context.pause();
      }
    });
    return () => {
      subscription.remove();
    };
  }, [context, paused]);

  React.useEffect(() => {
    if (!context) {
      return;
    }
    return context.subscribeFrame((state) => {
      callbacksRef.current.onFrame?.(state);
    });
  }, [context]);

  const contextValue = React.useMemo(
    () => ({ context, assetResolver }),
    [context, assetResolver]
  );

  if (initError || !GLView) {
    return <View style={[styles.container, style]}>{fallback}</View>;
  }

  return (
    <View
      style={[styles.container, style]}
      onLayout={handleLayout}
      {...touchResponder.panHandlers}
    >
      <GLView
        style={styles.glView}
        msaaSamples={antialias ? 4 : 0}
        onContextCreate={handleContextCreate}
      />
      <ThreeReactContext.Provider value={contextValue}>
        {context ? children : null}
      </ThreeReactContext.Provider>
    </View>
  );
}
