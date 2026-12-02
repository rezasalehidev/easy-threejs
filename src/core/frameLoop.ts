import type { FrameCallback, FrameState } from './types.js';

const MAX_DELTA_SECONDS = 0.1;
const MS_PER_SECOND = 1000;
const FPS_SMOOTHING = 0.1;

export interface FrameLoopConfig {
  maxFps?: number;
  onTick: (deltaSeconds: number, elapsedSeconds: number, fps: number) => void;
  onAfterRender?: () => void;
}

/** Manages `requestAnimationFrame` scheduling, delta clamping, FPS capping, and subscribers. */
export class FrameLoopManager {
  private readonly callbacks = new Set<FrameCallback>();
  private readonly onTick: FrameLoopConfig['onTick'];
  private readonly onAfterRender?: () => void;

  private rafId: number | null = null;
  private running = false;
  private paused = false;
  private lastTimestampMs: number | null = null;
  private elapsedSeconds = 0;
  private smoothedFps = 60;
  private minFrameIntervalMs = 0;

  constructor(config: FrameLoopConfig) {
    this.onTick = config.onTick;
    this.onAfterRender = config.onAfterRender;
    this.setMaxFps(config.maxFps);
  }

  /** Sets an optional FPS cap (`undefined` or `<= 0` disables throttling). */
  setMaxFps(maxFps?: number): void {
    this.minFrameIntervalMs =
      maxFps && maxFps > 0 ? MS_PER_SECOND / maxFps : 0;
  }

  /** Registers a per-frame callback and returns an unsubscribe function. */
  subscribe(callback: FrameCallback): () => void {
    this.callbacks.add(callback);
    return () => {
      this.callbacks.delete(callback);
    };
  }

  /** Starts the animation loop if not already active. */
  start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.lastTimestampMs = null;
    this.scheduleNextFrame();
  }

  /** Pauses frame emission while keeping subscribers intact. */
  pause(): void {
    this.paused = true;
  }

  /** Resumes frame emission after a pause. */
  resume(): void {
    if (!this.paused) {
      return;
    }
    this.paused = false;
    this.lastTimestampMs = null;
  }

  /** Stops the animation loop and clears all subscribers. */
  dispose(): void {
    this.running = false;
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = null;
    this.callbacks.clear();
  }

  /** Emits the current frame state to all registered subscribers. */
  emitFrame(state: FrameState): void {
    for (const callback of this.callbacks) {
      callback(state);
    }
  }

  private scheduleNextFrame(): void {
    if (!this.running || typeof requestAnimationFrame !== 'function') {
      return;
    }
    this.rafId = requestAnimationFrame(this.handleAnimationFrame);
  }

  private readonly handleAnimationFrame = (timestampMs: number): void => {
    if (!this.running) {
      return;
    }

    this.scheduleNextFrame();

    if (this.paused) {
      return;
    }

    if (this.lastTimestampMs === null) {
      this.lastTimestampMs = timestampMs;
      return;
    }

    const rawDeltaMs = timestampMs - this.lastTimestampMs;
    if (this.minFrameIntervalMs > 0 && rawDeltaMs < this.minFrameIntervalMs) {
      return;
    }

    this.lastTimestampMs = timestampMs;
    const rawDeltaSeconds = Math.max(rawDeltaMs / MS_PER_SECOND, 0.0001);
    const deltaSeconds = Math.min(rawDeltaSeconds, MAX_DELTA_SECONDS);
    this.elapsedSeconds += deltaSeconds;

    const instantFps = 1 / rawDeltaSeconds;
    this.smoothedFps =
      this.smoothedFps * (1 - FPS_SMOOTHING) + instantFps * FPS_SMOOTHING;

    this.onTick(deltaSeconds, this.elapsedSeconds, Math.round(this.smoothedFps));
    this.onAfterRender?.();
  };
}
