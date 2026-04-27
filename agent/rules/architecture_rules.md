# Architecture Rules

- core must remain platform-agnostic (no OS calls)
- engine orchestrates core and emits actions
- app handles IPC, UI, and OS automation only
- agent files are the source-of-truth for automation tasks
- config files are the single place for defaults
- TODO: define plugin boundaries for new action modules
