# EYEVA

EYEVA is a modular eye-tracking desktop system that turns gaze into discrete commands for scrolling, window navigation, and focus control. The codebase is structured for calibration, noise handling, and glasses-friendly tracking.

## Goals
- Webcam-based eye tracking with a clean, testable pipeline
- Stable, calibrated gaze quantization for command intent
- Extensible engine for scrolling and window navigation actions
- Agent-operable architecture with explicit memory and task files

## Non-goals (for now)
- Full production model training
- Cross-platform installer packaging
- Cloud sync or multi-user profiles

## Architecture at a glance
- core: vision ingestion, tracking, quantization
- engine: state machine, intent detection, action mapping
- agent: memory, tasks, rules, skills, and guidelines
- app: Electron shell and UI
- config: runtime defaults and calibration templates
- docs: system and design documentation
- tests: testing strategy and future suites

## Quick start
1. npm install
2. npm run build
3. npm start

## Development
- npm run dev (watch TypeScript)
- npm run lint
- npm run verify

## Configuration
- config/eyeva.config.json: runtime defaults for vision, tracking, and quantization
- config/calibration.defaults.json: calibration template and glasses mode parameters

## Next TODOs
- Implement MediaPipe or OpenCV backend for core/vision
- Build calibration capture flow and persistence
- Wire engine actions to OS-level scrolling and window navigation