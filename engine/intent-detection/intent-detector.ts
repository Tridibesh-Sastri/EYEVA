import { QuantizedCommand } from "../../core/quantization/command-set";

export type Intent =
  | { type: "scroll"; direction: "up" | "down"; intensity: number }
  | { type: "navigate"; direction: "left" | "right"; intensity: number }
  | { type: "dwell"; durationMs: number };

export class IntentDetector {
  /** Convert quantized commands into intents. */
  detect(command: QuantizedCommand): Intent | null {
    switch (command.type) {
      case "scroll":
        return { type: "scroll", direction: command.direction, intensity: command.intensity };
      case "navigate":
        return { type: "navigate", direction: command.direction, intensity: command.intensity };
      case "dwell":
        return { type: "dwell", durationMs: command.durationMs };
      default:
        return null;
    }
  }
}
