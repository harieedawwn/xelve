# Remove developer mode (one step)
1. `rm -r src/dev` — the whole feature (panel, god mode, slow-mo, unlock-all, tests, css).
2. `src/main.ts`: delete the line `await import('./dev').then(d => d.devBoot())`.
3. `src/i18n/vi.ts`: delete the keys `dev.title`, `dev.god`, `dev.slow`, `dev.win`, `dev.levels`, `dev.open`.
4. Delete this file. Nothing else references dev mode (god mode and slow-mo are prototype patches inside src/dev).
Note: with dev mode on, unlock-all is written to the normal save the next time the game persists.
