export type EyeSide = "left" | "right";

export interface VisionFrame {
  timestampMs: number;
  width: number;
  height: number;
  rgbaBuffer: Uint8ClampedArray;
}

export interface Landmark {
  x: number;
  y: number;
  z: number;
  confidence?: number;
}

export interface EyeLandmarks {
  side: EyeSide;
  points: Landmark[];
  openness: number;
}

export interface VisionOutput {
  timestampMs: number;
  faceDetected: boolean;
  faceLandmarks?: Landmark[];
  landmarkCount?: number;
  leftEye?: EyeLandmarks;
  rightEye?: EyeLandmarks;
  irisCenter?: Landmark;
  qualityScore: number;
}
