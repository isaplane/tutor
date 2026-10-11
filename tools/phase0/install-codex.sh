#!/usr/bin/env bash
set -euo pipefail
tooling_dir=/workspace/.tutor-phase0-codex
mkdir -p "$tooling_dir" /workspace/.cache/npm
npm --cache /workspace/.cache/npm install --prefix "$tooling_dir" \
  --no-save --package-lock=false --ignore-scripts --no-audit --no-fund @openai/codex@0.162.1
node "$tooling_dir/node_modules/@openai/codex/bin/codex.js" --version
