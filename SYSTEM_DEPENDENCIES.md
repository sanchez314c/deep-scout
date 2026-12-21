# System Dependencies

External software required to run DeepScout that is not installed via npm.

| Dependency | Purpose | Install |
|-----------|---------|---------|
| Node.js 24+ | Runtime | `nvm install` (reads .nvmrc) |
| SearXNG | Web search backend | Docker: `docker run -p 36694:8080 searxng/searxng` |

## Optional

| Dependency | Purpose | Install |
|-----------|---------|---------|
| electron-builder deps | Linux packaging (AppImage) | `sudo apt install -y libfuse2` |

## API Keys (Environment Variables)

At least one required:

- `GOOGLE_API_KEY` - Google Gemini
- `XAI_API_KEY` - xAI Grok
- `ZAI_API_KEY` - Z.AI GLM
- `MINIMAX_API_KEY` - MiniMax
