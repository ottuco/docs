#!/usr/bin/env bash
# Opens a separate Chrome window for a recording: its own profile (your normal
# Chrome is untouched), no tab strip, and remote debugging on port 9444 for
# record/recorder.mjs. HEADLESS=1 runs it without a window (for a dry run).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
profile="$here/.chrome-profile"
url="${1:-about:blank}"
headless=()
[ "${HEADLESS:-0}" = "1" ] && headless=(--headless=new)
exec google-chrome "${headless[@]}" \
  --remote-debugging-port=9444 \
  --user-data-dir="$profile" \
  --no-first-run --no-default-browser-check \
  --window-size=1296,960 --window-position=60,40 \
  --app="$url"
