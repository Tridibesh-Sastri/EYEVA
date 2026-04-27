export type QuantizedCommand =
  | { type: "idle" }
  | { type: "scroll"; direction: "up" | "down"; intensity: number }
  | { type: "navigate"; direction: "left" | "right"; intensity: number }
  | { type: "dwell"; durationMs: number };
