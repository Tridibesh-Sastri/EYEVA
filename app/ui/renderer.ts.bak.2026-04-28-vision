import type { EyevaCommand } from "../electron/ipc";

const statusEl = document.querySelector<HTMLSpanElement>("#status");
const modeEl = document.querySelector<HTMLSpanElement>("#mode");
const logEl = document.querySelector<HTMLDivElement>("#log");

const calibrateButton = document.querySelector<HTMLButtonElement>("#calibrate");
const pauseButton = document.querySelector<HTMLButtonElement>("#pause");
const resumeButton = document.querySelector<HTMLButtonElement>("#resume");
const scrollButton = document.querySelector<HTMLButtonElement>("#mode-scroll");
const navigateButton = document.querySelector<HTMLButtonElement>("#mode-navigate");

function setText(element: HTMLElement | null, value: string): void {
  if (element) {
    element.textContent = value;
  }
}

function appendLog(message: string): void {
  if (!logEl) {
    return;
  }

  const item = document.createElement("div");
  item.textContent = message;
  logEl.prepend(item);
}

function sendCommand(command: EyevaCommand): void {
  window.eyeva.sendCommand(command);
}

window.eyeva.onStatus((status) => {
  setText(statusEl, status.state);
  appendLog(status.message);
});

calibrateButton?.addEventListener("click", () => {
  sendCommand({ type: "calibrate" });
});

pauseButton?.addEventListener("click", () => {
  sendCommand({ type: "pause" });
});

resumeButton?.addEventListener("click", () => {
  sendCommand({ type: "resume" });
});

scrollButton?.addEventListener("click", () => {
  setText(modeEl, "Scroll");
  sendCommand({ type: "set-mode", payload: { mode: "scroll" } });
});

navigateButton?.addEventListener("click", () => {
  setText(modeEl, "Navigate");
  sendCommand({ type: "set-mode", payload: { mode: "navigate" } });
});

// TODO: add UI for calibration progress and gaze visualization.
