export const IPC_CHANNELS = {
  command: "eyeva:command",
  status: "eyeva:status"
} as const;

export type EyevaCommand =
  | { type: "calibrate" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "set-mode"; payload: { mode: "scroll" | "navigate" } };

export type EyevaStatus = {
  state: "idle" | "calibrating" | "tracking" | "paused";
  message: string;
};
