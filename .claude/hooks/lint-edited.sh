#!/usr/bin/env bash
# PostToolUse (Edit|Write|MultiEdit): lint and format-check the file that was just changed.
# Exit 2 sends Biome's diagnostics back to Claude so the problem is fixed right away (see CLAUDE.md).
set -u
file=$(jq -r '.tool_input.file_path // .tool_response.filePath // empty')
root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
case "$file" in
  "$root"/*) ;;
  *) exit 0 ;;
esac
case "$file" in
  *.ts | *.tsx | *.css | *.json | *.jsonc) ;;
  *) exit 0 ;;
esac
[ -f "$file" ] || exit 0

cd "$root" || exit 0
run() { if command -v mise >/dev/null 2>&1; then mise x -- "$@"; else "$@"; fi; }
if ! output=$(run pnpm exec biome check --no-errors-on-unmatched --colors=off "$file" 2>&1); then
  printf 'Biome found problems in %s. Fix the code (never loosen a rule or add biome-ignore):\n%s\n' \
    "${file#"$root"/}" "$output" >&2
  exit 2
fi
exit 0
