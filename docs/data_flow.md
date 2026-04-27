# Data Flow

## Primary pipeline
1. Webcam frame captured in app layer
2. core/vision backend extracts landmarks
3. core/tracking normalizes gaze to screen space
4. core/quantization converts gaze into commands
5. engine/intent-detection maps commands to intents
6. engine/action-mapper turns intents into actions
7. app layer dispatches OS-level actions

## Supporting flow
- State machine updates agent/memory with session state
- UI subscribes to status updates via IPC
- Calibration updates stored in agent/memory and config

## TODO
- Add telemetry stream for debugging jitter and drift
- Define data retention policy for stored frames
