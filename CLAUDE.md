# DeepScout - Project CLAUDE.md

## Overview
Autonomous web research engine. Electron 35 + React 19 + TypeScript + Tailwind CSS 4.

## Stack
- electron-vite 3 build system
- Main process: TypeScript (research engine, AI providers, SearXNG search, page fetcher)
- Renderer: React 19 + Zustand 5 + Tailwind CSS 4
- AI: Gemini (@google/genai), xAI/Z.AI/MiniMax (openai SDK)
- Search: SearXNG at localhost:36694

## Key Paths
- `src/main/` - Electron main process
- `src/renderer/src/App.tsx` - All UI views (Input, Running, Report)
- `src/renderer/src/store.ts` - Active Zustand store
- `src/preload/types.ts` - Shared type definitions
- `electron.vite.config.ts` - Build config

## Commands
- `npm run dev` - Development mode
- `npm run build` - Production build
- `npm run build:linux` - Build AppImage
- `npm run typecheck` - TypeScript validation
- `./run-source-linux.sh` - Self-contained dev launcher

## Design System
Neo-Noir Glass Monitor. Variables in `src/renderer/src/app.css`. Dark + light theme support.

## Notes
- App.tsx contains all views inline (no routing library)
- Single Zustand store, no reducers
- CSP configured in main/index.ts
- Frameless window, custom titlebar in App.tsx
