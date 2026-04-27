export type EyeSide = "left" | "right";

export interface CameraDeviceInfo {
  deviceId: string;
  label: string;
  groupId?: string;
}

export interface CameraSelectionState {
  selectedDeviceId?: string;
  activeDeviceId?: string;
  lastError?: string;
}

export interface VisionFrame {
  timestampMs: number;
  width: number;
  height: number;
  rgbaBuffer: Uint8ClampedArray;
  deviceId?: string;
  sourceLabel?: string;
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
  deviceId?: string;
  leftEye?: EyeLandmarks;
  rightEye?: EyeLandmarks;
  irisCenter?: Landmark;
  qualityScore: number;
}
