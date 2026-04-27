# Electron Development

- Keep main process minimal and delegate logic to core and engine
- Use preload bridge for all renderer access
- Validate IPC channel names and payload types
- Keep UI static assets under app/ui
- TODO: add packaging config for release builds
