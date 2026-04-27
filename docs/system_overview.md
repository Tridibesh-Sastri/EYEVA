# System Overview

EYEVA is a desktop eye-tracking system that converts webcam gaze into discrete commands for scrolling and window navigation. The architecture favors modular components, strong typing, and explicit state management.

## Core components
- Vision pipeline (MediaPipe/OpenCV backend)
- Tracking and smoothing
- Quantization to discrete commands
- Engine state machine and action mapping
- Electron shell and UI
- Agent memory and task orchestration

## Key constraints
- Low latency target for interactive control
- Robustness to glasses glare and head pose drift
- Per-user calibration with persistent profiles

## TODO
- Validate performance targets on mid-tier webcams
- Define OS-level action abstraction for each platform
