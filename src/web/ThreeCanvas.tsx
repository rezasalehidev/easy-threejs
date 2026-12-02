import * as React from 'react';
import * as THREE from 'three';
import { createThreeContext } from '../core/engine.js';
import { ThreeReactContext } from '../core/reactContext.js';
import type {
  OrbitControlsOptions,
  ThreeCanvasProps,
  ThreeContext,
} from '../core/types.js';
import { createWebAssetResolver } from './assetResolver.js';
import { attachWebPointerControls } from './pointerControls.js';

const CONTAINER_DEFAULT_STYLE: React.CSSProperties = {
  position: 'relative',
  width: '100%',
  height: '100%',
  overflow: 'hidden',
};

const CANVAS_STYLE: React.CSSProperties = {
  display: 'block',
  width: '100%',
  height: '100%',
  touchAction: 'none',
};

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

/**
 * React.js (Web) Three.js canvas with automatic resize handling, studio lighting,
 * mouse/touch orbit controls, frame hooks, and automatic GPU disposal.
 */
export function ThreeCanvas(
  props: ThreeCanvasProps<React.CSSProperties>
): React.ReactElement {
  const {
    style,
    className,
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

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [context, setContext] = React.useState<ThreeContext | null>(null);
  const [initError, setInitError] = React.useState<Error | null>(null);

  const assetResolver = React.useMemo(() => createWebAssetResolver(), []);
  const callbacksRef = React.useRef({
    onReady,
    onFrame,
    onObjectPress,
    onError,
  });
  callbacksRef.current = { onReady, onFrame, onObjectPress, onError };

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) {
      return;
    }

    let createdContext: ThreeContext | null = null;
    let detachPointer: (() => void) | null = null;
    let readyCleanup: void | (() => void);
    let resizeObserver: ResizeObserver | null = null;

    try {
      const rect = container.getBoundingClientRect();
      const width = Math.max(Math.round(rect.width), 1);
      const height = Math.max(Math.round(rect.height), 1);
      const pixelRatio =
        typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias,
        alpha: background === 'transparent',
        powerPreference: 'high-performance',
      });

      createdContext = createThreeContext({
        renderer,
        width,
        height,
        pixelRatio,
        maxPixelRatio,
        background,
        lighting,
        camera,
        controls,
        shadows,
        maxFps,
        paused,
      });

      detachPointer = attachWebPointerControls({
        canvas,
        controls: createdContext.controls,
        onTap: (x, y) => {
          const hit = createdContext?.pick(x, y);
          if (hit) {
            callbacksRef.current.onObjectPress?.(hit);
          }
        },
      });

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (!entry || !createdContext) {
            return;
          }
          const nextWidth = Math.max(Math.round(entry.contentRect.width), 1);
          const nextHeight = Math.max(Math.round(entry.contentRect.height), 1);
          const dpr =
            typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
          createdContext.resize(nextWidth, nextHeight, dpr);
        });
        resizeObserver.observe(container);
      }

      setContext(createdContext);
      readyCleanup = callbacksRef.current.onReady?.(createdContext);
    } catch (err: unknown) {
      const normalized = err instanceof Error ? err : new Error(String(err));
      setInitError(normalized);
      callbacksRef.current.onError?.(normalized);
    }

    return () => {
      resizeObserver?.disconnect();
      detachPointer?.();
      if (typeof readyCleanup === 'function') {
        readyCleanup();
      }
      createdContext?.dispose();
      setContext(null);
    };
    // Initialize WebGLRenderer once per mount; dynamic props sync via effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    return context.subscribeFrame((state) => {
      callbacksRef.current.onFrame?.(state);
    });
  }, [context]);

  const contextValue = React.useMemo(
    () => ({ context, assetResolver }),
    [context, assetResolver]
  );

  if (initError) {
    return (
      <div style={{ ...CONTAINER_DEFAULT_STYLE, ...style }} className={className}>
        {fallback}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{ ...CONTAINER_DEFAULT_STYLE, ...style }}
      className={className}
    >
      <canvas ref={canvasRef} style={CANVAS_STYLE} />
      <ThreeReactContext.Provider value={contextValue}>
        {context ? children : null}
      </ThreeReactContext.Provider>
    </div>
  );
}
