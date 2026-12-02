import { describe, expect, it } from 'vitest';
import { calculateTouchMetrics, isTapGesture } from '../src/native/touchMath.js';

describe('native touch math', () => {
  it('computes midpoint and distance for 2-finger gestures', () => {
    const metrics = calculateTouchMetrics([
      { pageX: 100, pageY: 100 },
      { pageX: 130, pageY: 140 },
    ]);

    expect(metrics.count).toBe(2);
    expect(metrics.centerX).toBe(115);
    expect(metrics.centerY).toBe(120);
    expect(metrics.distance).toBe(50);
  });

  it('handles empty and single-touch inputs safely', () => {
    expect(calculateTouchMetrics([])).toEqual({
      count: 0,
      centerX: 0,
      centerY: 0,
      distance: 0,
    });

    expect(calculateTouchMetrics([{ pageX: 42, pageY: 84 }])).toEqual({
      count: 1,
      centerX: 42,
      centerY: 84,
      distance: 0,
    });
  });

  it('validates tap gesture thresholds', () => {
    expect(isTapGesture({ movedDistance: 4, durationMs: 180 })).toBe(true);
    expect(isTapGesture({ movedDistance: 12, durationMs: 100 })).toBe(false);
    expect(isTapGesture({ movedDistance: 2, durationMs: 450 })).toBe(false);
  });
});
