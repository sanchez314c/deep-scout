> **IN PROGRESS. USE AT YOUR OWN RISK.**
> This project is unfinished and changes without notice.

# DeepScout

Autonomous web research engine. Ask a question, set a time budget, get a structured report with sources and confidence ratings.

## What it does

DeepScout runs iterative research cycles: it generates search queries via AI, searches the web through SearXNG, reads pages, extracts findings, identifies knowledge gaps, then repeats until time runs out. The final output is a synthesized report with an executive summary, key findings ranked by confidence, source list, and open questions.

## Stack

- Electron 35 (frameless, transparent window)
- React 19 + TypeScript 5.8
- Tailwind CSS 4 + Neo-Noir Glass Monitor design system
- Zustand 5 (state management)
- electron-vite 3 + Vite 6 (build)
- Multi-provider AI: Gemini, xAI Grok, Z.AI GLM, MiniMax

## Prerequisites

- Node.js 22+ (LTS)
- SearXNG running on `localhost:36694`
- At least one API key set in environment:
  - `GOOGLE_API_KEY` (Gemini)
  - `XAI_API_KEY` (xAI Grok)
  - `ZAI_API_KEY` (Z.AI GLM)
  - `MINIMAX_API_KEY` (MiniMax)

## Quick Start

```bash
./run-source-linux.sh
```

This installs dependencies if missing and launches in dev mode.

## Manual Setup

```bash
npm install
npm run dev
```

## Build

```bash
npm run build:linux
```

Outputs an AppImage to `dist/`.

## Usage

1. Type your research question
2. Select time budget (5m / 15m / 30m / 1hr)
3. Pick AI provider and model
4. Click "Start Research"
5. Watch the live research log as it searches, reads, and extracts findings
6. Review the structured report when complete
7. Export as Markdown if needed

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full technical breakdown.

## License

MIT
