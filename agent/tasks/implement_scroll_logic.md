# Implement Scroll Logic

Goal: map intents into OS-level scroll actions.

## Steps
1. Translate scroll intent into pixel deltas
2. Add rate limiting and acceleration
3. Support pause/resume and mode switching
4. Validate on multiple OS targets

## TODO
- Add window navigation actions for left/right intent
- Add fallback for accessibility APIs
