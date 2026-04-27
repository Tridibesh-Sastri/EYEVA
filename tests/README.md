# Tests

This folder captures the testing strategy for EYEVA. The initial focus is on deterministic unit tests for quantization and intent mapping, followed by integration tests for the vision pipeline and action mapper.

## Planned suites
- core: vision adapters, gaze tracking math, and quantization thresholds
- engine: state machine transitions and intent-to-action mapping
- app: IPC wiring and UI command dispatch

## TODO
- Select a test runner (Vitest, Jest, or Playwright for UI)
- Add synthetic gaze data fixtures for repeatable tests
- Add end-to-end smoke test for Electron startup
