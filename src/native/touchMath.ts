const TAP_MAX_DISTANCE_PX = 8;
const TAP_MAX_DURATION_MS = 300;

export interface TouchPoint {
  pageX: number;
  pageY: number;
  locationX?: number;
  locationY?: number;
}

export interface TouchMetrics {
  count: number;
  centerX: number;
  centerY: number;
  distance: number;
}

/** Computes center and distance metrics for 1 or 2 active touches. */
export function calculateTouchMetrics(
  touches: readonly TouchPoint[]
): TouchMetrics {
  if (touches.length === 0) {
    return { count: 0, centerX: 0, centerY: 0, distance: 0 };
  }

  const first = touches[0];
  if (!first) {
    return { count: 0, centerX: 0, centerY: 0, distance: 0 };
  }

  if (touches.length === 1) {
    return {
      count: 1,
      centerX: first.pageX,
      centerY: first.pageY,
      distance: 0,
    };
  }

  const second = touches[1] ?? first;
  const dx = second.pageX - first.pageX;
  const dy = second.pageY - first.pageY;

  return {
    count: 2,
    centerX: (first.pageX + second.pageX) / 2,
    centerY: (first.pageY + second.pageY) / 2,
    distance: Math.hypot(dx, dy),
  };
}

/** Determines whether a completed single-finger touch counts as a tap. */
export function isTapGesture(params: {
  movedDistance: number;
  durationMs: number;
}): boolean {
  return (
    params.movedDistance <= TAP_MAX_DISTANCE_PX &&
    params.durationMs <= TAP_MAX_DURATION_MS
  );
}
