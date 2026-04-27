import { VisionOutput } from "../vision/vision-types";
import { applyExponentialSmoothing, SmoothingState } from "./smoothing";

export interface GazeEstimate {
  x: number;
  y: number;
  confidence: number;
}

export interface TrackingConfig {
  smoothingAlpha: number;
  minConfidence: number;
}

export class GazeTracker {
  private lastSmoothed?: SmoothingState;

  constructor(private readonly config: TrackingConfig) {}

  /** Convert vision output into normalized screen coordinates in [0, 1]. */
  update(vision: VisionOutput): GazeEstimate | null {
    if (!vision.faceDetected || vision.qualityScore < this.config.minConfidence) {
      return null;
    }

    const rawX = vision.irisCenter?.x ?? 0.5;
    const rawY = vision.irisCenter?.y ?? 0.5;
    const raw = {
      x: clamp(rawX, 0, 1),
      y: clamp(rawY, 0, 1)
    };

    const smoothed = this.lastSmoothed
      ? applyExponentialSmoothing(this.lastSmoothed, raw, this.config.smoothingAlpha)
      : raw;

    this.lastSmoothed = smoothed;

    // TODO: replace iris center fallback with calibrated gaze mapping.
    return {
      x: smoothed.x,
      y: smoothed.y,
      confidence: vision.qualityScore
    };
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
