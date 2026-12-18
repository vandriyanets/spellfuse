#!/usr/bin/env bash
# Stop: before Claude finishes, the whole project must lint and typecheck (the fast half of `pnpm check`).
# Exit 2 keeps Claude working with the errors in view. It blocks once per stop: when Claude stops again
# after a block (stop_hook_active), the hook lets it go, so a problem Claude can't fix never loops.
set -u
input=$(cat)
if [ "$(printf '%s' "$input" | jq -r '.stop_hook_active // false')" = "true" ]; then
  exit 0
fi
root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
cd "$root" || exit 0
# Nothing changed in the working tree: nothing to check.
if [ -z "$(git status --porcelain 2>/dev/null)" ]; then
  exit 0
fi

run() { if command -v mise >/dev/null 2>&1; then mise x -- "$@"; else "$@"; fi; }
problems=""
if ! lint=$(run pnpm exec biome check --colors=off --max-diagnostics=30 . 2>&1); then
  problems+=$'Biome:\n'"$lint"$'\n'
fi
if ! types=$(run pnpm exec tsc -p . 2>&1); then
  problems+=$'TypeScript:\n'"$(printf '%s' "$types" | head -40)"$'\n'
fi
if [ -n "$problems" ]; then
  printf 'The project does not pass lint/typecheck yet. Fix these before finishing (then run `pnpm check`):\n%s' \
    "$problems" >&2
  exit 2
fi
exit 0
