# Implement Eye Tracking

Goal: build the vision backend to emit stable landmarks and quality metrics.

## Steps
1. Choose backend (MediaPipe or OpenCV)
2. Implement VisionBackend interface in core/vision
3. Normalize landmarks into VisionOutput
4. Add quality scoring for glasses and glare

## TODO
- Evaluate frame latency and drop strategy
- Add webcam permission prompts in Electron
