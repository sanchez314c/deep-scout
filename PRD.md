# Product Requirements Document: DeepScout

## Overview

DeepScout is an autonomous web research engine packaged as a desktop application. The user submits a research question with a time budget, and the system iteratively searches the web, reads pages, extracts findings via AI, identifies knowledge gaps, and repeats until time runs out. It then synthesizes everything into a structured report.

## Problem Statement

Manual web research is time-consuming and attention-intensive. Users need a tool that can autonomously investigate a topic, following leads and building a knowledge base over time, then presenting results in a structured, exportable format.

## Target User

Power users, researchers, analysts, and developers who need deep answers to complex questions but don't want to manually tab-hop and synthesize dozens of sources.

## Architecture

### Stack

| Layer | Technology |
|-------|-----------|
| Shell | Electron 35 (frameless, transparent) |
| Main process | TypeScript, Node.js |
| Renderer | React 19, Zustand 5, Tailwind CSS 4 |
| Build | electron-vite 3, Vite 6 |
| Packaging | electron-builder (AppImage on Linux) |
| Search backend | SearXNG (localhost:36694) |
| AI providers | Gemini (Google GenAI SDK), xAI Grok, Z.AI GLM, MiniMax (OpenAI-compatible SDK) |

### Process Architecture

```
[Renderer (React)]
    |  IPC (contextBridge)
    v
[Preload Bridge]
    |  ipcMain.handle / ipcRenderer.invoke
    v
[Main Process]
    |-- ResearchEngine (orchestrator loop)
    |-- AI module (provider abstraction)
    |-- Search module (SearXNG HTTP)
    |-- Fetcher module (page content extraction)
```

### Data Flow

1. User configures: question, time budget, AI provider, model
2. Main process creates `ResearchEngine` with selected AI generator
3. Engine loop (until time exhausted or cancelled):
   - AI generates search query based on question + current knowledge + gaps
   - SearXNG returns up to 20 results
   - AI selects top 3 results to read
   - Fetcher strips HTML, extracts text (6000 char limit)
   - AI extracts structured findings (fact + confidence + source)
   - AI identifies remaining knowledge gaps
   - Knowledge compressed when >40 findings (keeps last 15, summarizes rest)
4. Synthesis: AI generates summary, methodology, and open questions
5. Report delivered to renderer via IPC event

## Features

### Core (Implemented)

- **Multi-provider AI**: Gemini, xAI, Z.AI, MiniMax with dynamic model listing
- **Autonomous research loop**: Search, read, extract, gap-analyze, repeat
- **Time-budgeted execution**: 5min, 15min, 30min, 1hr presets
- **Live research log**: Real-time terminal-style feed of all research activity
- **Live statistics**: Cycles, searches, pages read, findings count
- **Progress tracking**: Time-based progress bar
- **Structured report**: Executive summary, findings with confidence levels, sources, open questions, methodology
- **Markdown export**: Full report as .md file via native save dialog
- **Cancellation**: Stop research mid-run, get partial report
- **Custom window chrome**: Frameless window, rounded corners, custom title bar, minimize/maximize/close
- **Context menu**: Cut/Copy/Paste/Select All
- **Content Security Policy**: Locked down to required domains only
- **Neo-Noir Glass Monitor design**: Dark theme with light theme support, glass panels, teal accent

### Non-Functional

- Context compression (older findings summarized to prevent unbounded growth)
- Deduplication of search queries (skips repeats)
- Deduplication of URLs (via Set)
- 10s timeout on search, 8s timeout on page fetches
- Abort controller on all network requests
- Window state sync (maximize/unmaximize events)
- Graceful degradation (missing API keys show defaults, failed requests continue loop)

## File Map

```
src/
  main/
    index.ts          - Electron app bootstrap, window creation, CSP
    ai.ts             - AI provider abstraction (Gemini + OpenAI-compatible)
    researcher.ts     - ResearchEngine class (core loop)
    search.ts         - SearXNG search wrapper
    fetcher.ts        - HTTP page fetcher + HTML stripper
    ipc.ts            - IPC handler registration (window controls + research)
  preload/
    index.ts          - contextBridge API exposure
    types.ts          - Shared type definitions
  renderer/
    index.html        - Entry HTML
    src/
      main.tsx        - React mount
      App.tsx         - Root component (all views inline: Input, Running, Report)
      app.css         - Neo-Noir Glass Monitor design system + DeepScout styles
      styles.css      - Import alias to app.css
      store.ts        - Zustand store (active, used by App.tsx)
      store/
        research.ts   - DEAD: older Zustand store, superseded by store.ts
      components/
        HomeView.tsx    - DEAD: older input view, superseded by InputView in App.tsx
        ResearchView.tsx - DEAD: older running view, superseded by RunningView in App.tsx
        ReportView.tsx  - DEAD: older report view, superseded by ReportView in App.tsx
        TitleBar.tsx    - DEAD: older titlebar, superseded by Titlebar in App.tsx
```

## Dependencies

### Runtime
- `@google/genai` - Google Gemini SDK
- `openai` - OpenAI-compatible API client (xAI, Z.AI, MiniMax)
- `lucide-react` - Icon library
- `zustand` - State management

### Dev
- `electron` / `electron-builder` / `electron-vite` - Desktop shell
- `@electron-toolkit/preload` + `@electron-toolkit/utils` - Electron helpers
- `react` / `react-dom` - UI
- `@vitejs/plugin-react` / `vite` - Build
- `tailwindcss` / `@tailwindcss/vite` - Styling
- `typescript` - Type safety

## External Dependencies

- **SearXNG** at `localhost:36694` (must be running for search to work)
- **API keys** in environment: `GOOGLE_API_KEY`, `XAI_API_KEY`, `ZAI_API_KEY`, `MINIMAX_API_KEY`

## Known Issues / Dead Code

1. **Duplicate component set**: `src/renderer/src/components/` contains HomeView, ResearchView, ReportView, TitleBar that use the old `store/research.ts`. The active app uses `App.tsx` with all views inline and `store.ts`. The components/ directory and store/research.ts are dead code.
2. **Duration mismatch**: The dead HomeView sends duration in minutes (`duration: 5`), while the active InputView sends duration in seconds (`duration: 900`). The engine expects seconds.
3. **Dead HomeView only supports 2 providers** (gemini/xai) vs the active InputView which supports all 4.

## Build & Run

```bash
# Development
./run-source-linux.sh   # or: npm run dev

# Production build
npm run build:linux     # outputs AppImage to dist/
```
