import type { EyevaCommand } from "../electron/ipc";

type FaceMeshResults = {
  image: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement;
  multiFaceLandmarks?: Array<Array<{ x: number; y: number; z: number }>>;
};

const statusEl = document.querySelector<HTMLSpanElement>("#status");
const modeEl = document.querySelector<HTMLSpanElement>("#mode");
const faceStatusEl = document.querySelector<HTMLSpanElement>("#face-status");
const logEl = document.querySelector<HTMLDivElement>("#log");

const videoEl = document.querySelector<HTMLVideoElement>("#camera");
const canvasEl = document.querySelector<HTMLCanvasElement>("#overlay");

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

async function initializeCamera(video: HTMLVideoElement): Promise<void> {
  if (!navigator.mediaDevices?.getUserMedia) {
    appendLog("Camera API not available in this environment.");
    return;
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      width: { ideal: 1280 },
      height: { ideal: 720 },
      facingMode: "user"
    },
    audio: false
  });

  video.srcObject = stream;
  await video.play();
}

function resolveMediaPipeGlobals(): {
  FaceMesh?: any;
  Camera?: any;
  drawConnectors?: any;
  drawLandmarks?: any;
  FACEMESH_TESSELATION?: any;
  FACEMESH_RIGHT_EYE?: any;
  FACEMESH_LEFT_EYE?: any;
} {
  const globalAny = window as any;
  return {
    FaceMesh: globalAny.FaceMesh,
    Camera: globalAny.Camera,
    drawConnectors: globalAny.drawConnectors,
    drawLandmarks: globalAny.drawLandmarks,
    FACEMESH_TESSELATION: globalAny.FACEMESH_TESSELATION,
    FACEMESH_RIGHT_EYE: globalAny.FACEMESH_RIGHT_EYE,
    FACEMESH_LEFT_EYE: globalAny.FACEMESH_LEFT_EYE
  };
}

async function startFaceMeshPipeline(): Promise<void> {
  if (!videoEl || !canvasEl) {
    appendLog("Vision UI elements are missing.");
    return;
  }

  const context = canvasEl.getContext("2d");
  if (!context) {
    appendLog("Canvas context not available.");
    return;
  }

  const { FaceMesh, Camera, drawConnectors, drawLandmarks, FACEMESH_TESSELATION, FACEMESH_LEFT_EYE, FACEMESH_RIGHT_EYE } =
    resolveMediaPipeGlobals();

  if (!FaceMesh || !Camera) {
    appendLog("MediaPipe FaceMesh libraries failed to load.");
    return;
  }

  await initializeCamera(videoEl);
  resizeCanvasToVideo(videoEl, canvasEl);
  videoEl.addEventListener("loadedmetadata", () => resizeCanvasToVideo(videoEl, canvasEl));

  const faceMesh = new FaceMesh({
    locateFile: (file: string) => `../../node_modules/@mediapipe/face_mesh/${file}`
  });

  faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6
  });

  faceMesh.onResults((results: FaceMeshResults) => {
    const landmarks = results.multiFaceLandmarks?.[0] ?? null;
    setText(faceStatusEl, landmarks ? "Detected" : "Searching");

    context.save();
    context.clearRect(0, 0, canvasEl.width, canvasEl.height);

    if (landmarks && drawConnectors) {
      drawConnectors(context, landmarks, FACEMESH_TESSELATION, { color: "#1f6f8b", lineWidth: 1 });
      drawConnectors(context, landmarks, FACEMESH_LEFT_EYE, { color: "#f3b23b", lineWidth: 1 });
      drawConnectors(context, landmarks, FACEMESH_RIGHT_EYE, { color: "#f3b23b", lineWidth: 1 });
    }

    if (landmarks && drawLandmarks) {
      drawLandmarks(context, landmarks, { color: "#ffffff", lineWidth: 1, radius: 1 });
    }

    context.restore();
  });

  const camera = new Camera(videoEl, {
    onFrame: async () => {
      await faceMesh.send({ image: videoEl });
    },
    width: 1280,
    height: 720
  });

  camera.start();
  appendLog("Camera stream started.");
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

void startFaceMeshPipeline();

// TODO: add UI for calibration progress and gaze visualization.
