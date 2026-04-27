# Implement Quantization

Goal: turn calibrated gaze into discrete commands.

## Steps
1. Load calibration profile and apply mapping
2. Apply smoothing and deadzone logic
3. Quantize into scroll, navigate, or dwell commands
4. Persist thresholds in config

## TODO
- Add user-facing sensitivity tuning
- Add dwell detection logic
