import { Landmark, VisionFrame, VisionOutput } from "./vision-types";

export interface VisionConfig {
  maxFaces: number;
  enableGlassesMode: boolean;
  minFaceConfidence: number;
  preferredDeviceId?: string;
}

export interface VisionBackend {
  /** Load models and warm up any hardware resources. */
  initialize(config: VisionConfig): Promise<void>;
  /** Process a single frame and return landmarks plus quality. */
  processFrame(frame: VisionFrame): Promise<VisionOutput>;
  /** Release any resources owned by the backend. */
  shutdown(): Promise<void>;
}

export function buildVisionOutput(
  timestampMs: number,
  faceLandmarks: Landmark[] | null | undefined,
  deviceId?: string
): VisionOutput {
  const detected = Boolean(faceLandmarks && faceLandmarks.length > 0);

  return {
    timestampMs,
    faceDetected: detected,
    faceLandmarks: faceLandmarks ?? undefined,
    landmarkCount: faceLandmarks?.length ?? 0,
    deviceId,
    qualityScore: detected ? 1 : 0
  };
}

export class VisionPipeline {
  private isReady = false;

  constructor(private readonly backend: VisionBackend, private readonly config: VisionConfig) {}

  /** Initialize the backend and mark the pipeline as ready. */
  async initialize(): Promise<void> {
    // TODO: integrate MediaPipe or OpenCV backend.
    await this.backend.initialize(this.config);
    this.isReady = true;
  }

  /** Run a single frame through the backend. */
  async processFrame(frame: VisionFrame): Promise<VisionOutput> {
    if (!this.isReady) {
      throw new Error("VisionPipeline not initialized.");
    }

    return this.backend.processFrame(frame);
  }

  /** Shutdown the backend and clear readiness state. */
  async shutdown(): Promise<void> {
    if (!this.isReady) {
      return;
    }

    await this.backend.shutdown();
    this.isReady = false;
  }
}
