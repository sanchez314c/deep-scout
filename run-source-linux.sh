#!/usr/bin/env bash
set -e

# Source API keys -- bashrc may skip non-interactive, so grep keys directly
if [ -z "$ZAI_API_KEY" ]; then
  eval "$(grep '^export.*API_KEY' "$HOME/.bashrc" 2>/dev/null)"
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ ! -d "node_modules" ]; then
  echo "[DeepScout] node_modules not found — running npm install..."
  npm install
fi

echo "[DeepScout] Starting in dev mode..."
npm run dev
