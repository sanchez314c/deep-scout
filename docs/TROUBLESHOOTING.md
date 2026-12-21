# Troubleshooting

## Common Issues

### "No models available" in provider dropdown

The API key for that provider isn't set in your environment. Check:
```bash
echo $GOOGLE_API_KEY    # Gemini
echo $XAI_API_KEY       # xAI
echo $ZAI_API_KEY       # Z.AI
echo $MINIMAX_API_KEY   # MiniMax
```

### Search returns no results

SearXNG must be running at `localhost:36694`. Verify:
```bash
curl http://localhost:36694/search?q=test&format=json
```

### Window is transparent/invisible

The app uses a transparent frameless window with body padding to create the rounded shadow. If the window appears empty, check that the GPU acceleration is working (Electron uses GPU for transparency). Try launching with:
```bash
npm run dev -- --disable-gpu
```

### Research stops immediately

Time budget is in seconds internally. The minimum useful research time is about 60 seconds (one full cycle of search + read + extract).

### Build fails with type errors

```bash
npm run typecheck
```

Fix any reported type errors before building.

### CSP blocks AI provider

If you add a new AI provider, its domain must be added to the CSP `connect-src` directive in `src/main/index.ts`.

### "credentials.cc: Permission denied" on Linux

Electron sandbox issue. The app runs with `sandbox: false` in webPreferences, but if you still see this:
```bash
sudo sysctl -w kernel.unprivileged_userns_clone=1
```
