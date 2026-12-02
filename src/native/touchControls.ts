import {
  PanResponder,
  type GestureResponderEvent,
  type PanResponderInstance,
} from 'react-native';
import type { OrbitControllerHandle } from '../core/types.js';
import {
  calculateTouchMetrics,
  isTapGesture,
  type TouchMetrics,
  type TouchPoint,
} from './touchMath.js';

export { calculateTouchMetrics, isTapGesture };
export type { TouchMetrics, TouchPoint };

export interface CreateNativeTouchResponderParams {
  getControls: () => OrbitControllerHandle | null;
  onTap?: (localX: number, localY: number) => void;
}

/**
 * Creates a React Native `PanResponder` supporting:
 * - 1-finger drag: orbit rotate
 * - 2-finger pinch: zoom
 * - 2-finger drag: pan
 * - quick 1-finger tap: raycast object press
 */
export function createNativeTouchResponder(
  params: CreateNativeTouchResponderParams
): PanResponderInstance {
  const { getControls, onTap } = params;

  let prevTouchCount = 0;
  let prevCenterX = 0;
  let prevCenterY = 0;
  let prevPinchDistance = 0;
  let startTimeMs = 0;
  let startX = 0;
  let startY = 0;
  let maxMoveDistance = 0;
  let hadMultiTouch = false;

  const syncFromEvent = (event: GestureResponderEvent): TouchMetrics => {
    const touches = event.nativeEvent.touches as unknown as TouchPoint[];
    return calculateTouchMetrics(touches);
  };

  const resetAnchor = (metrics: TouchMetrics): void => {
    prevTouchCount = metrics.count;
    prevCenterX = metrics.centerX;
    prevCenterY = metrics.centerY;
    prevPinchDistance = metrics.distance;
  };

  return PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,

    onPanResponderGrant: (event) => {
      const metrics = syncFromEvent(event);
      resetAnchor(metrics);
      startTimeMs = Date.now();
      startX = metrics.centerX;
      startY = metrics.centerY;
      maxMoveDistance = 0;
      hadMultiTouch = metrics.count > 1;
    },

    onPanResponderMove: (event) => {
      const controls = getControls();
      const metrics = syncFromEvent(event);
      if (!controls || metrics.count === 0) {
        return;
      }

      if (metrics.count > 1) {
        hadMultiTouch = true;
      }

      if (metrics.count !== prevTouchCount) {
        resetAnchor(metrics);
        return;
      }

      const dx = metrics.centerX - prevCenterX;
      const dy = metrics.centerY - prevCenterY;

      if (metrics.count === 1) {
        const travel = Math.hypot(
          metrics.centerX - startX,
          metrics.centerY - startY
        );
        maxMoveDistance = Math.max(maxMoveDistance, travel);
        controls.rotateBy(dx, dy);
      } else if (metrics.count === 2) {
        if (prevPinchDistance > 0 && metrics.distance > 0) {
          controls.zoomBy(metrics.distance / prevPinchDistance);
        }
        controls.panBy(dx, dy);
      }

      resetAnchor(metrics);
    },

    onPanResponderRelease: (event) => {
      const durationMs = Date.now() - startTimeMs;
      if (
        !hadMultiTouch &&
        onTap &&
        isTapGesture({ movedDistance: maxMoveDistance, durationMs })
      ) {
        const { locationX, locationY } = event.nativeEvent;
        onTap(locationX, locationY);
      }
      prevTouchCount = 0;
      prevPinchDistance = 0;
    },

    onPanResponderTerminate: () => {
      prevTouchCount = 0;
      prevPinchDistance = 0;
    },
  });
}
