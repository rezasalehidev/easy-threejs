export interface ExpoWebGLContext extends WebGLRenderingContext {
  endFrameEXP: () => void;
}

const UNPACK_FLIP_Y_WEB = 0x9240;
const UNPACK_PREMULTIPLY_ALPHA_WEB = 0x9241;
const UNPACK_COLORSPACE_CONVERSION_WEB = 0x9243;

const IGNORED_PIXEL_STORE_PARAMS = new Set<number>([
  UNPACK_FLIP_Y_WEB,
  UNPACK_PREMULTIPLY_ALPHA_WEB,
  UNPACK_COLORSPACE_CONVERSION_WEB,
]);

/** Ensures minimal browser-like globals required by Three.js exist in Hermes/RN. */
export function ensureThreeNativeGlobals(): void {
  const g = globalThis as Record<string, unknown>;
  if (g.self === undefined) {
    g.self = globalThis;
  }
}

/**
 * Wraps `expo-gl` context methods so web-only WebGL calls (such as `UNPACK_FLIP_Y_WEB`)
 * are safely ignored instead of triggering native GLES warnings.
 */
export function patchExpoGlContext(gl: ExpoWebGLContext): ExpoWebGLContext {
  const rawPixelStorei = gl.pixelStorei?.bind(gl);
  if (rawPixelStorei) {
    gl.pixelStorei = (pname: number, param: number | boolean): void => {
      if (IGNORED_PIXEL_STORE_PARAMS.has(pname)) {
        return;
      }
      rawPixelStorei(pname, param);
    };
  }
  return gl;
}

/** Creates a minimal DOM-canvas shim accepted by `THREE.WebGLRenderer`. */
export function createNativeCanvasShim(
  gl: ExpoWebGLContext,
  width: number,
  height: number
): HTMLCanvasElement {
  const noop = (): void => {};
  const shim = {
    width,
    height,
    clientWidth: width,
    clientHeight: height,
    style: { width: `${width}px`, height: `${height}px` },
    addEventListener: noop,
    removeEventListener: noop,
    getContext: () => gl,
  };
  return shim as unknown as HTMLCanvasElement;
}
