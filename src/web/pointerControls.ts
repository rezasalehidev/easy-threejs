import type { OrbitControllerHandle } from '../core/types.js';

const TAP_THRESHOLD_PX = 6;
const WHEEL_ZOOM_BASE = 0.95;
const WHEEL_DELTA_STEP = 100;
const SECONDARY_MOUSE_BUTTON = 2;
const AUXILIARY_MOUSE_BUTTON = 1;

interface ActivePointer {
  x: number;
  y: number;
}

export interface AttachWebPointerControlsParams {
  canvas: HTMLCanvasElement;
  controls: OrbitControllerHandle;
  onTap?: (localX: number, localY: number) => void;
}

function getTwoPointerMetrics(pointers: Map<number, ActivePointer>): {
  centerX: number;
  centerY: number;
  distance: number;
} {
  const [first, second] = Array.from(pointers.values());
  if (!first || !second) {
    return { centerX: 0, centerY: 0, distance: 0 };
  }
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  return {
    centerX: (first.x + second.x) / 2,
    centerY: (first.y + second.y) / 2,
    distance: Math.hypot(dx, dy),
  };
}

/** Attaches mouse, wheel, and multi-touch pointer controls to a `<canvas>` element. */
export function attachWebPointerControls(
  params: AttachWebPointerControlsParams
): () => void {
  const { canvas, controls, onTap } = params;
  const pointers = new Map<number, ActivePointer>();

  let dragMode: 'rotate' | 'pan' | 'pinch' | null = null;
  let downX = 0;
  let downY = 0;
  let movedDistance = 0;
  let prevPinchDistance = 0;
  let prevCenterX = 0;
  let prevCenterY = 0;

  const toLocalCoords = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const handlePointerDown = (event: PointerEvent): void => {
    canvas.setPointerCapture?.(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.size === 1) {
      const isPanGesture =
        event.button === SECONDARY_MOUSE_BUTTON ||
        event.button === AUXILIARY_MOUSE_BUTTON ||
        event.shiftKey;
      dragMode = isPanGesture ? 'pan' : 'rotate';
      downX = event.clientX;
      downY = event.clientY;
      movedDistance = 0;
      return;
    }

    if (pointers.size === 2) {
      dragMode = 'pinch';
      const metrics = getTwoPointerMetrics(pointers);
      prevPinchDistance = metrics.distance;
      prevCenterX = metrics.centerX;
      prevCenterY = metrics.centerY;
    }
  };

  const handlePointerMove = (event: PointerEvent): void => {
    const previous = pointers.get(event.pointerId);
    if (!previous) {
      return;
    }

    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointers.size === 1) {
      movedDistance = Math.hypot(event.clientX - downX, event.clientY - downY);
      if (dragMode === 'pan') {
        controls.panBy(dx, dy);
      } else if (dragMode === 'rotate') {
        controls.rotateBy(dx, dy);
      }
      return;
    }

    if (pointers.size === 2 && dragMode === 'pinch') {
      const metrics = getTwoPointerMetrics(pointers);
      if (prevPinchDistance > 0 && metrics.distance > 0) {
        controls.zoomBy(metrics.distance / prevPinchDistance);
      }
      controls.panBy(
        metrics.centerX - prevCenterX,
        metrics.centerY - prevCenterY
      );
      prevPinchDistance = metrics.distance;
      prevCenterX = metrics.centerX;
      prevCenterY = metrics.centerY;
    }
  };

  const handlePointerUp = (event: PointerEvent): void => {
    const wasSingleRotate = pointers.size === 1 && dragMode === 'rotate';
    pointers.delete(event.pointerId);
    canvas.releasePointerCapture?.(event.pointerId);

    if (wasSingleRotate && movedDistance <= TAP_THRESHOLD_PX && onTap) {
      const { x, y } = toLocalCoords(event.clientX, event.clientY);
      onTap(x, y);
    }

    if (pointers.size === 0) {
      dragMode = null;
      prevPinchDistance = 0;
    }
  };

  const handleWheel = (event: WheelEvent): void => {
    event.preventDefault();
    const scaleFactor = Math.pow(
      WHEEL_ZOOM_BASE,
      event.deltaY / WHEEL_DELTA_STEP
    );
    controls.zoomBy(scaleFactor);
  };

  const handleContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
  };

  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerup', handlePointerUp);
  canvas.addEventListener('pointercancel', handlePointerUp);
  canvas.addEventListener('wheel', handleWheel, { passive: false });
  canvas.addEventListener('contextmenu', handleContextMenu);

  return () => {
    canvas.removeEventListener('pointerdown', handlePointerDown);
    canvas.removeEventListener('pointermove', handlePointerMove);
    canvas.removeEventListener('pointerup', handlePointerUp);
    canvas.removeEventListener('pointercancel', handlePointerUp);
    canvas.removeEventListener('wheel', handleWheel);
    canvas.removeEventListener('contextmenu', handleContextMenu);
  };
}
