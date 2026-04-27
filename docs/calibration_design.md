# Calibration Design

Calibration maps raw gaze landmarks to normalized screen coordinates. It also stores user-specific parameters to reduce drift and improve stability.

## Flow
1. Show target points on screen
2. Capture gaze samples per point
3. Fit a mapping model (polynomial or regression)
4. Validate error bounds
5. Persist profile to agent/memory

## Data stored
- Screen resolution
- Sampled gaze points
- Fit metrics and error bounds
- Glasses mode parameters

## TODO
- Decide calibration model (polynomial vs spline)
- Add quick recalibration flow for drift
