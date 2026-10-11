#!/usr/bin/env bash
set -euo pipefail
node -e 'if (Number(process.versions.node.split(".")[0]) < 24) { console.error("Node 24 or newer is required"); process.exit(1); }'
tooling_dir=/workspace/.tutor-phase0-tools
mkdir -p "$tooling_dir" /workspace/.cache/npm
npm --cache /workspace/.cache/npm install --prefix "$tooling_dir" \
  --no-save --package-lock=false --ignore-scripts --no-audit --no-fund \
  typescript@6.0.3 obsidian@1.11.4 @types/node@22.15.17
