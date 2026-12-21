# Version Pins

Dependencies pinned below latest due to compatibility constraints.

| Package | Pinned | Latest | Reason |
|---------|--------|--------|--------|
| vite | ^7.0.0 | ^8.0.10 | electron-vite@5 peer requires vite@^5\|\|^6\|\|^7 |
| @vitejs/plugin-react | ^5.0.0 | ^6.0.1 | v6 requires vite@^8, incompatible with electron-vite@5 constraint |

These pins should be revisited when electron-vite releases a version supporting vite 8.
