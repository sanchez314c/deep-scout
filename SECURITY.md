# Security Policy

## Reporting Vulnerabilities

If you discover a security vulnerability, please report it privately via email rather than opening a public issue.

## Security Model

- API keys are read from environment variables at runtime (never stored in code or config)
- Content Security Policy restricts outbound connections to declared AI APIs and local SearXNG
- Renderer has context isolation enabled and node integration disabled
- All external page content is stripped of scripts before processing
- User agent is standard Chrome string (no fingerprinting)

## Scope

DeepScout connects to:
- SearXNG (`localhost:36694`) for web search
- AI provider APIs (Gemini, xAI, Z.AI, MiniMax) for text generation
- Arbitrary web pages (read-only, for content extraction)

No data is stored persistently. Research results exist only in memory until explicitly exported by the user.
