#!/usr/bin/env bash
# Opens a separate Chrome window for a recording: its own profile (your normal
# Chrome is untouched), no tab strip, and remote debugging on port 9444 for
# record/recorder.mjs. HEADLESS=1 runs it without a window (for a dry run).
# CHROME=/path/to/chrome picks the browser; by default the first of
# google-chrome, google-chrome-stable, chromium found, or Chrome on macOS.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
profile="$here/.chrome-profile"
url="${1:-about:blank}"
chrome="${CHROME:-}"
if [ -z "$chrome" ]; then
  for candidate in google-chrome google-chrome-stable chromium \
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; do
    if command -v "$candidate" >/dev/null 2>&1 || [ -x "$candidate" ]; then
      chrome="$candidate"
      break
    fi
  done
fi
[ -n "$chrome" ] || { echo "No Chrome found: set CHROME=/path/to/chrome" >&2; exit 1; }
headless=()
[ "${HEADLESS:-0}" = "1" ] && headless=(--headless=new)
# ${headless[@]+…}: an empty array is "unbound" under set -u in bash before 4.4 (macOS).
exec "$chrome" ${headless[@]+"${headless[@]}"} \
  --remote-debugging-port=9444 \
  --user-data-dir="$profile" \
  --no-first-run --no-default-browser-check \
  --window-size=1296,960 --window-position=60,40 \
  --app="$url"
