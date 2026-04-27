import type { EyevaCommand } from "../electron/ipc";

const statusEl = document.querySelector<HTMLSpanElement>("#status");
const modeEl = document.querySelector<HTMLSpanElement>("#mode");
const cameraStatusEl = document.querySelector<HTMLSpanElement>("#camera-status");
const logEl = document.querySelector<HTMLDivElement>("#log");

const videoEl = document.querySelector<HTMLVideoElement>("video") ?? document.querySelector<HTMLVideoElement>("#camera");
const canvasEl = document.querySelector<HTMLCanvasElement>("#overlay");
const cameraSelectEl = document.querySelector<HTMLSelectElement>("#camera-select");
const cameraErrorEl = document.querySelector<HTMLParagraphElement>("#camera-error");
const debugSelectedEl = document.querySelector<HTMLSpanElement>("#debug-selected");
const debugStreamEl = document.querySelector<HTMLSpanElement>("#debug-stream");
const debugErrorEl = document.querySelector<HTMLSpanElement>("#debug-error");

const calibrateButton = document.querySelector<HTMLButtonElement>("#calibrate");
const pauseButton = document.querySelector<HTMLButtonElement>("#pause");
const resumeButton = document.querySelector<HTMLButtonElement>("#resume");
const scrollButton = document.querySelector<HTMLButtonElement>("#mode-scroll");
const navigateButton = document.querySelector<HTMLButtonElement>("#mode-navigate");

type CameraState = {
  devices: MediaDeviceInfo[];
  selectedDeviceId: string | null;
  activeDeviceId: string | null;
  stream: MediaStream | null;
  permissionGranted: boolean;
};

const cameraState: CameraState = {
  devices: [],
  selectedDeviceId: null,
  activeDeviceId: null,
  stream: null,
  permissionGranted: false
};

let overlayContext: CanvasRenderingContext2D | null = canvasEl?.getContext("2d") ?? null;
let overlayActive = false;
let overlayFrameDrawn = false;
let lastOverlayTick = 0;
let videoEventsBound = false;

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

function setError(message: string | null): void {
  if (cameraErrorEl) {
    if (!message) {
      cameraErrorEl.textContent = "";
      cameraErrorEl.classList.add("hidden");
    } else {
      cameraErrorEl.textContent = message;
      cameraErrorEl.classList.remove("hidden");
    }
  }

  setText(debugErrorEl, message ?? "None");
}

function setCameraStatus(message: string): void {
  setText(cameraStatusEl, message);
  setText(debugStreamEl, message);
}

function setSelectedCameraLabel(label: string | null): void {
  setText(debugSelectedEl, label ?? "None");
}

function stopActiveStream(): void {
  cameraState.stream?.getTracks().forEach((track) => track.stop());
  cameraState.stream = null;
  cameraState.activeDeviceId = null;
  stopDebugOverlay();
}

function clearCanvas(): void {
  if (overlayContext && canvasEl) {
    overlayContext.clearRect(0, 0, canvasEl.width, canvasEl.height);
  }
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

function resolveDeviceDisplayName(deviceId: string | null): string | null {
  if (!deviceId) {
    return null;
  }

  const index = cameraState.devices.findIndex((device) => device.deviceId === deviceId);
  if (index === -1) {
    return null;
  }

  const device = cameraState.devices[index];
  return device.label || `Camera ${index + 1}`;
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

async function warmupPermission(): Promise<boolean> {
  if (!navigator.mediaDevices?.getUserMedia) {
    setError("MediaStream is not available in this environment.");
    appendLog("MediaStream API not available.");
    return false;
  }

  try {
    setCameraStatus("Requesting permission");
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    stream.getTracks().forEach((track) => track.stop());
    cameraState.permissionGranted = true;
    appendLog("Camera permission granted.");
    return true;
  } catch (error) {
    const message = describeMediaError(error);
    console.error("Camera permission request failed", error);
    appendLog(`Camera permission failed: ${message}`);
    setError(message);
    setCameraStatus("Permission denied");
    return false;
  }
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

    setSelectedCameraLabel(resolveDeviceDisplayName(cameraState.selectedDeviceId));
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
  appendLog(`Requesting camera: ${deviceId ?? "default"}`);

  return navigator.mediaDevices.getUserMedia({
    video: constraints,
    audio: false
  });
}

function bindVideoEvents(video: HTMLVideoElement): void {
  if (videoEventsBound) {
    return;
  }

  videoEventsBound = true;
  video.onloadedmetadata = () => {
    console.info("Video metadata loaded", { width: video.videoWidth, height: video.videoHeight });
    appendLog("Video metadata loaded.");
    if (canvasEl) {
      resizeCanvasToVideo(video, canvasEl);
    }
  };

  video.onerror = () => {
    console.error("Video element error");
    appendLog("Video element error.");
    setError("Video element error. Check camera stream and permissions.");
    setCameraStatus("Failed");
  };
}

async function applyStream(stream: MediaStream, requestedDeviceId?: string | null): Promise<void> {
  if (!videoEl) {
    return;
  }

  stopActiveStream();
  cameraState.stream = stream;
  videoEl.srcObject = stream;
  bindVideoEvents(videoEl);

  try {
    await videoEl.play();
  } catch (error) {
    console.error("Failed to play camera stream", error);
    appendLog("Failed to play camera stream.");
  }

  const track = stream.getVideoTracks()[0];
  const settings = track?.getSettings() ?? {};
  cameraState.activeDeviceId = settings.deviceId ?? requestedDeviceId ?? null;
  cameraState.selectedDeviceId = cameraState.activeDeviceId;

  const label = resolveDeviceDisplayName(cameraState.activeDeviceId) ?? resolveDeviceLabel(cameraState.activeDeviceId) ?? "Unknown Camera";
  setCameraStatus("Connected");
  setSelectedCameraLabel(label);
  console.info("Camera stream active", { deviceId: cameraState.activeDeviceId ?? "default" });
  appendLog(`Camera active: ${label}`);

  if (cameraSelectEl && cameraState.activeDeviceId) {
    cameraSelectEl.value = cameraState.activeDeviceId;
  }

  if (canvasEl) {
    resizeCanvasToVideo(videoEl, canvasEl);
  }

  startDebugOverlay();
  window.setTimeout(() => runCameraSelfTest(), 1000);
}

function startDebugOverlay(): void {
  if (!videoEl || !canvasEl) {
    return;
  }

  overlayContext = overlayContext ?? canvasEl.getContext("2d");
  if (!overlayContext) {
    appendLog("Canvas context unavailable for debug overlay.");
    return;
  }

  overlayActive = true;
  overlayFrameDrawn = false;
  lastOverlayTick = 0;

  const draw = (timestamp: number) => {
    if (!overlayActive || !videoEl || !canvasEl || !overlayContext) {
      return;
    }

    if (timestamp - lastOverlayTick < 120) {
      requestAnimationFrame(draw);
      return;
    }

    lastOverlayTick = timestamp;
    overlayContext.clearRect(0, 0, canvasEl.width, canvasEl.height);

    if (videoEl.readyState >= 2) {
      overlayContext.save();
      overlayContext.globalAlpha = 0.15;
      overlayContext.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
      overlayContext.restore();
      overlayContext.strokeStyle = "#f3b23b";
      overlayContext.lineWidth = 2;
      overlayContext.strokeRect(8, 8, canvasEl.width - 16, canvasEl.height - 16);
      overlayContext.fillStyle = "#ffffff";
      overlayContext.font = "12px Trebuchet MS";
      overlayContext.fillText("FRAME OK", 16, 24);

      if (!overlayFrameDrawn) {
        overlayFrameDrawn = true;
        appendLog("Frame draw check: ok.");
      }
    }

    requestAnimationFrame(draw);
  };

  requestAnimationFrame(draw);
}

function stopDebugOverlay(): void {
  overlayActive = false;
  overlayFrameDrawn = false;
  clearCanvas();
}

async function startCameraWithFallback(deviceId?: string | null): Promise<void> {
  if (!videoEl) {
    appendLog("Camera UI elements are missing.");
    return;
  }

  setError(null);
  setCameraStatus("Connecting");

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
      setCameraStatus("Failed");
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
      setCameraStatus("Failed");
    }
  }
}

function runCameraSelfTest(): void {
  if (!videoEl) {
    return;
  }

  const hasStream = videoEl.srcObject instanceof MediaStream;
  const isPlaying = hasStream && !videoEl.paused && videoEl.readyState >= 2;
  const hasDevices = cameraState.devices.length > 0;
  const hasFrameDrawn = overlayFrameDrawn;
  const pass = hasStream && isPlaying && hasDevices && hasFrameDrawn;

  console.info(`CAMERA TEST: ${pass ? "PASS" : "FAIL"}`, {
    hasStream,
    isPlaying,
    hasDevices,
    hasFrameDrawn
  });
  appendLog(`CAMERA TEST: ${pass ? "PASS" : "FAIL"}`);
}

async function initializeCameraPipeline(): Promise<void> {
  if (!videoEl || !cameraSelectEl) {
    appendLog("Camera controls not available.");
    return;
  }

  await warmupPermission();
  await refreshDeviceList();

  if (cameraState.selectedDeviceId) {
    await startCameraWithFallback(cameraState.selectedDeviceId);
  } else {
    await startCameraWithFallback(null);
  }

  await refreshDeviceList();

  cameraSelectEl.addEventListener("change", () => {
    const selectedId = cameraSelectEl.value;
    cameraState.selectedDeviceId = selectedId || null;
    setSelectedCameraLabel(resolveDeviceDisplayName(cameraState.selectedDeviceId));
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
