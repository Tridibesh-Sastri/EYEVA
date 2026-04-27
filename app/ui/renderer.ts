import type { EyevaCommand } from "../electron/ipc";

const statusEl = document.querySelector<HTMLSpanElement>("#status");
const modeEl = document.querySelector<HTMLSpanElement>("#mode");
const cameraStatusEl = document.querySelector<HTMLSpanElement>("#camera-status");
const logEl = document.querySelector<HTMLDivElement>("#log");

const videoEl = document.querySelector<HTMLVideoElement>("#camera");
const canvasEl = document.querySelector<HTMLCanvasElement>("#overlay");
const cameraSelectEl = document.querySelector<HTMLSelectElement>("#camera-select");
const cameraErrorEl = document.querySelector<HTMLParagraphElement>("#camera-error");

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

function resizeCanvasToVideo(video: HTMLVideoElement, canvas: HTMLCanvasElement): void {
  const width = video.videoWidth || 1280;
  const height = video.videoHeight || 720;
  canvas.width = width;
  canvas.height = height;
}
type CameraState = {
  devices: MediaDeviceInfo[];
  selectedDeviceId: string | null;
  activeDeviceId: string | null;
  stream: MediaStream | null;
};

const cameraState: CameraState = {
  devices: [],
  selectedDeviceId: null,
  activeDeviceId: null,
  stream: null
};

function setError(message: string | null): void {
  if (!cameraErrorEl) {
    return;
  }

  if (!message) {
    cameraErrorEl.textContent = "";
    cameraErrorEl.classList.add("hidden");
    return;
  }

  cameraErrorEl.textContent = message;
  cameraErrorEl.classList.remove("hidden");
}

function setCameraStatus(message: string): void {
  setText(cameraStatusEl, message);
}

function stopActiveStream(): void {
  cameraState.stream?.getTracks().forEach((track) => track.stop());
  cameraState.stream = null;
}

function logDevices(devices: MediaDeviceInfo[]): void {
  console.info("Media devices:", devices);
  const videoInputs = devices.filter((device) => device.kind === "videoinput");
  console.info(
    "Video input devices:",
    videoInputs.map((device) => ({ deviceId: device.deviceId, label: device.label, groupId: device.groupId }))
  );
}

function updateCameraOptions(devices: MediaDeviceInfo[]): void {
  if (!cameraSelectEl) {
    return;
  }

  cameraSelectEl.innerHTML = "";
  if (devices.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "No cameras found";
    cameraSelectEl.appendChild(option);
    cameraSelectEl.disabled = true;
    return;
  }

  cameraSelectEl.disabled = false;
  devices.forEach((device, index) => {
    const option = document.createElement("option");
    option.value = device.deviceId;
    option.textContent = device.label || `Camera ${index + 1}`;
    cameraSelectEl.appendChild(option);
  });

  if (cameraState.selectedDeviceId) {
    cameraSelectEl.value = cameraState.selectedDeviceId;
  }
}

function resolveDeviceLabel(deviceId: string | null): string | null {
  if (!deviceId) {
    return null;
  }

  return cameraState.devices.find((device) => device.deviceId === deviceId)?.label ?? null;
}

function describeMediaError(error: unknown): string {
  if (error instanceof DOMException) {
    switch (error.name) {
      case "NotAllowedError":
        return "Camera permission denied. Check OS and Electron permissions.";
      case "NotFoundError":
        return "No camera device found.";
      case "NotReadableError":
        return "Camera is already in use by another application.";
      case "OverconstrainedError":
        return "Selected camera does not meet constraints.";
      default:
        return `Camera error: ${error.message}`;
    }
  }

  return "Unexpected camera error.";
}

async function refreshDeviceList(): Promise<void> {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    logDevices(devices);

    const videoInputs = devices.filter((device) => device.kind === "videoinput");
    cameraState.devices = videoInputs;
    updateCameraOptions(videoInputs);

    if (!cameraState.selectedDeviceId && videoInputs.length > 0) {
      cameraState.selectedDeviceId = videoInputs[0].deviceId;
      if (cameraSelectEl) {
        cameraSelectEl.value = cameraState.selectedDeviceId;
      }
    }
  } catch (error) {
    const message = describeMediaError(error);
    console.error("Failed to enumerate devices", error);
    appendLog(`Device enumeration failed: ${message}`);
    setError(message);
  }
}

async function requestCameraStream(deviceId?: string | null): Promise<MediaStream> {
  const constraints = deviceId
    ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
    : { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" };

  console.info("Requesting camera stream", { deviceId: deviceId ?? "default" });

  return navigator.mediaDevices.getUserMedia({
    video: constraints,
    audio: false
  });
}

async function applyStream(stream: MediaStream, requestedDeviceId?: string | null): Promise<void> {
  if (!videoEl) {
    return;
  }

  stopActiveStream();
  cameraState.stream = stream;
  videoEl.srcObject = stream;

  try {
    await videoEl.play();
  } catch (error) {
    console.error("Failed to play camera stream", error);
  }

  const track = stream.getVideoTracks()[0];
  const settings = track?.getSettings() ?? {};
  cameraState.activeDeviceId = settings.deviceId ?? requestedDeviceId ?? null;
  cameraState.selectedDeviceId = cameraState.activeDeviceId;

  const label = resolveDeviceLabel(cameraState.activeDeviceId);
  setCameraStatus(label ? `Active: ${label}` : "Active");
  console.info("Camera stream active", { deviceId: cameraState.activeDeviceId ?? "default" });
  appendLog(label ? `Camera active: ${label}` : "Camera stream active.");

  if (cameraSelectEl && cameraState.activeDeviceId) {
    cameraSelectEl.value = cameraState.activeDeviceId;
  }

  if (canvasEl) {
    resizeCanvasToVideo(videoEl, canvasEl);
  }
}

async function startCameraWithFallback(deviceId?: string | null): Promise<void> {
  if (!videoEl) {
    appendLog("Camera UI elements are missing.");
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    setError("MediaStream is not available in this environment.");
    appendLog("MediaStream API not available.");
    return;
  }

  setError(null);
  setCameraStatus("Starting");

  try {
    const stream = await requestCameraStream(deviceId);
    await applyStream(stream, deviceId);
    return;
  } catch (error) {
    const message = describeMediaError(error);
    console.error("Selected camera failed", { deviceId, error });
    appendLog(`Selected camera failed: ${message}`);
    if (deviceId) {
      setError("Selected camera failed. Falling back to default camera.");
    } else {
      setError(message);
    }
  }

  if (deviceId) {
    try {
      const fallbackStream = await requestCameraStream(null);
      await applyStream(fallbackStream, null);
      appendLog("Fallback to default camera succeeded.");
      return;
    } catch (fallbackError) {
      const fallbackMessage = describeMediaError(fallbackError);
      console.error("Fallback camera failed", fallbackError);
      appendLog(`Fallback camera failed: ${fallbackMessage}`);
      setError(fallbackMessage);
    }
  }
}

async function initializeCameraPipeline(): Promise<void> {
  if (!videoEl || !cameraSelectEl) {
    appendLog("Camera controls not available.");
    return;
  }

  await refreshDeviceList();
  await startCameraWithFallback(cameraState.selectedDeviceId);
  await refreshDeviceList();

  videoEl.addEventListener("loadedmetadata", () => {
    if (canvasEl) {
      resizeCanvasToVideo(videoEl, canvasEl);
    }
  });

  cameraSelectEl.addEventListener("change", () => {
    const selectedId = cameraSelectEl.value;
    cameraState.selectedDeviceId = selectedId || null;
    void startCameraWithFallback(cameraState.selectedDeviceId);
  });

  navigator.mediaDevices.addEventListener("devicechange", () => {
    void refreshDeviceList();
  });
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

void initializeCameraPipeline();

// TODO: add UI for calibration progress and gaze visualization.
