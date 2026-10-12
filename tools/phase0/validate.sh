#!/usr/bin/env bash
set -euo pipefail
repo_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
tooling_dir=/workspace/.tutor-phase0-tools
if [[ ! -x "$tooling_dir/node_modules/.bin/tsc" ]]; then
  printf '%s\n' 'Run bash tools/phase0/install-tools.sh first.' >&2
  exit 1
fi
cp "$repo_dir/tools/phase0/obsidian-api-probe.ts" "$tooling_dir/obsidian-api-probe.ts"
"$tooling_dir/node_modules/.bin/tsc" --ignoreConfig --noEmit --strict --skipLibCheck \
  --target ES2022 --module Node16 --moduleResolution Node16 --types node \
  --typeRoots "$tooling_dir/node_modules/@types" \
  "$tooling_dir/obsidian-api-probe.ts" "$repo_dir/docs/proposed-data-model.ts"
node --test --test-isolation=none "$repo_dir/tools/phase0/provider-contract.test.mjs"
node --test --test-isolation=none "$repo_dir/tools/phase0/gpt-subscription-probe.test.mjs"
