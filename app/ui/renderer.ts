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
  stream: MediaStream | null;
  isCameraActive: boolean;
};

const cameraState: CameraState = {
  devices: [],
  stream: null,
  isCameraActive: false
};

let overlayContext: CanvasRenderingContext2D | null = canvasEl?.getContext("2d") ?? null;
let videoEventsBound = false;
let selfTestScheduled = false;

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
  cameraState.isCameraActive = false;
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
    console.info(`Dropdown populated with ${videoInputs.length} cameras`);
    setSelectedCameraLabel(videoInputs[0]?.label || `Camera ${videoInputs.length > 0 ? 1 : 0}`);
  } catch (error) {
    const message = describeMediaError(error);
    console.error("Failed to enumerate devices", error);
    appendLog(`Device enumeration failed: ${message}`);
    setError(message);
  }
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
      drawVideoFramePreview();
    }
  };

  video.onerror = () => {
    console.error("Video element error");
    appendLog("Video element error.");
    setError("Video element error. Check camera stream and permissions.");
    setCameraStatus("Failed");
  };
}

function drawVideoFramePreview(): void {
  if (!videoEl || !canvasEl || !overlayContext) {
    return;
  }

  try {
    overlayContext.clearRect(0, 0, canvasEl.width, canvasEl.height);
    overlayContext.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
    overlayContext.fillStyle = "rgba(0, 0, 0, 0.4)";
    overlayContext.fillRect(0, 0, 120, 28);
    overlayContext.fillStyle = "#ffffff";
    overlayContext.font = "12px Trebuchet MS";
    overlayContext.fillText("FRAME OK", 16, 18);
    console.info("Video frame drawn to canvas.");
    appendLog("Canvas draw check: ok.");
  } catch (error) {
    console.error("Canvas draw failed", error);
    appendLog("Canvas draw check: failed.");
  }
}

function reportStreamTracks(stream: MediaStream): void {
  const tracks = stream.getTracks();
  console.log("Stream tracks", tracks);
  appendLog(`Stream tracks: ${tracks.map((track) => track.kind).join(", ") || "none"}`);
}

async function assignStream(stream: MediaStream): Promise<void> {
  if (!videoEl) {
    return;
  }

  if (videoEl.srcObject) {
    const existingStream = videoEl.srcObject as MediaStream;
    existingStream.getTracks().forEach((track) => track.stop());
  }

  stopActiveStream();
  cameraState.stream = stream;
  videoEl.srcObject = stream;
  bindVideoEvents(videoEl);
  reportStreamTracks(stream);

  try {
    console.info("video.play() starting");
    await videoEl.play();
    console.info("video.play() success");
    appendLog("video.play() success");
  } catch (error) {
    console.error("Failed to play camera stream", error);
    appendLog(`video.play() error: ${describeMediaError(error)}`);
    setError(describeMediaError(error));
  }

  cameraState.isCameraActive = true;
  setCameraStatus("Connected");
  setSelectedCameraLabel("Default camera");

  if (canvasEl) {
    resizeCanvasToVideo(videoEl, canvasEl);
    drawVideoFramePreview();
  }

  if (!selfTestScheduled) {
    selfTestScheduled = true;
    window.setTimeout(() => runCameraSelfTest(), 1000);
  }
}

async function startDefaultCamera(): Promise<void> {
  if (!videoEl) {
    appendLog("Camera UI elements are missing.");
    return;
  }

  if (cameraState.isCameraActive) {
    console.info("Camera already active; skipping initialization.");
    return;
  }

  setError(null);
  setCameraStatus("Connecting");

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    console.info("Default camera getUserMedia success");
    console.log("Default camera stream tracks", stream.getTracks());
    appendLog("Default camera getUserMedia success.");
    await assignStream(stream);
    return;
  } catch (error) {
    const message = describeMediaError(error);
    console.error("Default camera failed", error);
    console.error("Default camera exact error", error);
    appendLog(`Default camera failed: ${message}`);
    setError(message);
    setCameraStatus("Failed");
  }
}

function runCameraSelfTest(): void {
  if (!videoEl) {
    return;
  }

  const hasStream = videoEl.srcObject instanceof MediaStream;
  const isPlaying = hasStream && !videoEl.paused && videoEl.readyState >= 2;
  const hasDevices = cameraState.devices.length > 0;
  const pass = hasStream && isPlaying && hasDevices;

  console.info(`CAMERA TEST: ${pass ? "PASS" : "FAIL"}`, {
    hasStream,
    isPlaying,
    hasDevices
  });
  appendLog(`CAMERA TEST: ${pass ? "PASS" : "FAIL"}`);
}

async function initializeCameraPipeline(): Promise<void> {
  if (!videoEl) {
    appendLog("Camera controls not available.");
    return;
  }

  await warmupPermission();
  await refreshDeviceList();

  if (cameraSelectEl) {
    cameraSelectEl.addEventListener("change", () => {
      setSelectedCameraLabel(cameraSelectEl.value || "None");
    });
  }

  await startDefaultCamera();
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
