import { GazeEstimate } from "../tracking/gaze-tracker";
import { QuantizedCommand } from "./command-set";

export interface QuantizationConfig {
  deadzone: number;
  scrollThreshold: number;
  navThreshold: number;
  dwellMs: number;
}

export class Quantizer {
  constructor(private readonly config: QuantizationConfig) {}

  /** Convert a gaze estimate into a discrete command. */
  quantize(gaze: GazeEstimate | null): QuantizedCommand {
    if (!gaze) {
      return { type: "idle" };
    }

    const centeredX = gaze.x - 0.5;
    const centeredY = gaze.y - 0.5;

    if (Math.abs(centeredX) < this.config.deadzone && Math.abs(centeredY) < this.config.deadzone) {
      return { type: "idle" };
    }

    if (Math.abs(centeredY) >= this.config.scrollThreshold) {
      const direction = centeredY < 0 ? "up" : "down";
      const intensity = normalizeIntensity(Math.abs(centeredY), this.config.scrollThreshold);
      return { type: "scroll", direction, intensity };
    }

    if (Math.abs(centeredX) >= this.config.navThreshold) {
      const direction = centeredX < 0 ? "left" : "right";
      const intensity = normalizeIntensity(Math.abs(centeredX), this.config.navThreshold);
      return { type: "navigate", direction, intensity };
    }

    // TODO: integrate dwell detection for click or focus actions.
    return { type: "idle" };
  }
}

function normalizeIntensity(value: number, threshold: number): number {
  const clamped = Math.min(Math.max(value, threshold), 0.5);
  return (clamped - threshold) / Math.max(0.5 - threshold, 0.0001);
}
