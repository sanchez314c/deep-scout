# Contributing

## Development Setup

```bash
git clone <repo-url>
cd deep-scout
npm install
npm run dev
```

Requires SearXNG at `localhost:36694` and at least one AI provider API key in your environment.

## Code Style

- TypeScript strict mode
- No semicolons (consistent with existing code)
- Single quotes
- 2-space indent
- Functional React components with hooks

## Project Structure

- `src/main/` - Electron main process (research engine, AI, search, IPC)
- `src/preload/` - Context bridge + shared types
- `src/renderer/src/` - React UI (single App.tsx with all views)

## Workflow

1. Create a branch from `main`
2. Make changes
3. Run `npm run typecheck` to verify types
4. Run `npm run build` to verify production build
5. Test manually in dev mode
6. Submit PR

## Commit Messages

Concise, lowercase, imperative mood. Focus on why, not what.

```
fix: handle empty search results gracefully
feat: add minimax provider support
```
