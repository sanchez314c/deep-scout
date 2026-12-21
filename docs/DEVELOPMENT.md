# Development Guide

## Prerequisites

- Node.js 22+ (LTS)
- npm 10+
- SearXNG instance at `localhost:36694`
- AI provider API key(s) in environment

## Environment Variables

Set in your shell profile (`~/.bashrc` or similar):

```bash
export GOOGLE_API_KEY="your-gemini-key"
export XAI_API_KEY="your-xai-key"
export ZAI_API_KEY="your-zai-key"
export MINIMAX_API_KEY="your-minimax-key"
```

At least one is required. The app gracefully handles missing providers.

## Development Mode

```bash
npm run dev
```

This starts electron-vite in dev mode with hot reload for the renderer process.

The `run-source-linux.sh` script handles dependency installation and API key sourcing automatically.

## Build

```bash
npm run build        # Compile only
npm run build:linux  # Compile + package AppImage
```

Output goes to `dist/`.

## Type Checking

```bash
npm run typecheck       # Both processes
npm run typecheck:node  # Main + preload only
npm run typecheck:web   # Renderer only
```

## Project Structure

```
src/
  main/           - Electron main process
    index.ts      - App bootstrap, window, CSP
    ai.ts         - AI provider abstraction
    researcher.ts - Core research loop
    search.ts     - SearXNG integration
    fetcher.ts    - Page content extraction
    ipc.ts        - IPC handlers
  preload/        - Context bridge
    index.ts      - API exposure
    types.ts      - Shared interfaces
  renderer/       - React UI
    src/
      App.tsx     - Root component (all views)
      store.ts    - Zustand state
      app.css     - Design system + styles
```

## Adding a New AI Provider

1. Add provider name to `ProviderName` type in `src/preload/types.ts`
2. Add config entry to `PROVIDERS` record in `src/main/ai.ts`
3. Add default models in `getDefaultModels()` in `src/main/ai.ts`
4. Add provider button in the InputView section of `src/renderer/src/App.tsx`
5. Update CSP in `src/main/index.ts` to allow the new API domain
