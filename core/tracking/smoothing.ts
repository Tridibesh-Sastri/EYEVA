export interface SmoothingState {
  x: number;
  y: number;
}

/** Smooths jitter using exponential smoothing. */
export function applyExponentialSmoothing(
  current: SmoothingState,
  next: SmoothingState,
  alpha: number
): SmoothingState {
  const clamped = Math.min(Math.max(alpha, 0), 1);
  return {
    x: current.x + (next.x - current.x) * clamped,
    y: current.y + (next.y - current.y) * clamped
  };
}
