# Architecture

## Layering
1. core: vision, tracking, quantization, and signal processing
2. engine: state machine, intent detection, and action mapping
3. app: Electron main process, preload bridge, and UI
4. agent: structured memory, tasks, and rules for automation
5. config/docs/tests: defaults, documentation, and validation

## Boundary rules
- core stays pure and does not call OS automation APIs
- engine is the only layer that coordinates core modules
- app handles IPC, UI, and OS integration
- agent files are source-of-truth for automation

## TODO
- Decide packaging strategy for native vision dependencies
- Validate cross-process contracts between UI and engine
