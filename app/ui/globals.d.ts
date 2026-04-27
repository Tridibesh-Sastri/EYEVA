import type { EyevaCommand, EyevaStatus } from "../electron/ipc";

declare global {
  interface Window {
    eyeva: {
      sendCommand: (command: EyevaCommand) => void;
      onStatus: (handler: (status: EyevaStatus) => void) => () => void;
    };
  }
}

export {};
