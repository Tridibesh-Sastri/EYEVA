# Testing Strategy

## Goals
- Validate quantization thresholds and jitter smoothing
- Ensure state machine transitions are deterministic
- Verify IPC contracts between UI and main process

## Planned layers
- Unit tests for core math and engine mapping
- Integration tests for vision-to-intent pipeline
- End-to-end tests for Electron startup and command flow

## TODO
- Pick a test runner and add coverage thresholds
- Add synthetic gaze fixtures for repeatable tests
