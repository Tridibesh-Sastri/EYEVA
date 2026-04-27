# Glasses Handling

Users wearing glasses introduce reflections and occlusions that can degrade landmark quality. The system should detect and compensate for these effects.

## Strategies
- Enable glasses mode to adjust thresholds and smoothing
- Track quality scores and fall back to slower updates
- Prefer iris center stability over eyelid landmarks
- Add adaptive exposure and brightness controls

## TODO
- Add reflection detection heuristics
- Evaluate infrared-friendly webcams when available
