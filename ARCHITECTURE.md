# Architecture

## Process Model

DeepScout is an Electron app with three process layers:

```
Main Process (Node.js)
  - Window management
  - IPC handler registration
  - ResearchEngine orchestration
  - AI provider communication
  - Web search + page fetching
  - Report export (file system)

Preload (contextBridge)
  - Typed API surface (window.api)
  - Event listener registration/cleanup

Renderer (React)
  - UI state management (Zustand)
  - Three views: Input, Running, Report
  - Live log display + statistics
```

## Research Engine Loop

```
┌─────────────────────────────────────────────┐
│  ResearchEngine.run(config)                 │
│                                             │
│  while (timeRemaining > 5s && !cancelled):  │
│    1. AI generates search query             │
│    2. SearXNG returns results               │
│    3. AI selects top 3 to read              │
│    4. Fetcher extracts page text            │
│    5. AI extracts findings + confidence     │
��    6. Compress if >40 findings              │
│    7. AI identifies knowledge gaps          │
│    8. Push state to renderer via IPC        │
│                                             │
│  Synthesize final report                    │
│  Send report to renderer                    │
���────────────────────────────���────────────────┘
```

## IPC Channels

| Channel | Direction | Purpose |
|---------|-----------|---------|
| `window:minimize` | renderer -> main | Minimize window |
| `window:maximize` | renderer -> main | Toggle maximize |
| `window:close` | renderer -> main | Close window |
| `window:isMaximized` | renderer -> main | Query maximize state |
| `window:maximizeChange` | main -> renderer | Broadcast maximize state |
| `research:start` | renderer -> main | Start research with config |
| `research:stop` | renderer -> main | Cancel research |
| `research:listModels` | renderer -> main | Get models for provider |
| `research:exportReport` | renderer -> main | Save report to disk |
| `research:log` | main -> renderer | Stream log entries |
| `research:stateUpdate` | main -> renderer | Stream engine state |
| `research:reportReady` | main -> renderer | Deliver final report |

## AI Provider Abstraction

All providers implement `TextGenerator`:

```typescript
interface TextGenerator {
  generateText(systemPrompt: string, userPrompt: string, opts?: { temperature?: number }): Promise<AIResponse>
}
```

- **Gemini**: Uses `@google/genai` SDK directly
- **xAI, Z.AI, MiniMax**: Use `openai` SDK with custom `baseURL`

## State Management

Single Zustand store (`store.ts`) manages:
- View routing (input / running / report)
- Research configuration (question, duration, provider, model)
- Live data (log entries, cycle count, findings count)
- Report data

State updates arrive from main process via IPC events, dispatched through `addLogEntry` and `updateFromState` actions.

## Security

- CSP restricts connections to: self, SearXNG localhost, and AI provider APIs
- Context isolation enabled, node integration disabled
- Preload uses contextBridge (no direct Node.js in renderer)
- Sandbox disabled (required for Electron preload scripts)
