#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
DIST_DIR="$PROJECT_DIR/dist"
DEPLOYMENT_FILE="/home/runner/work/_temp/omgithub-web/deployment-output.json"

/usr/bin/time -p mkdir -p "$DIST_DIR" "$(dirname "$DEPLOYMENT_FILE")"
/usr/bin/time -p cp "$PROJECT_DIR/index.html" "$DIST_DIR/index.html"
/usr/bin/time -p python3 -c 'import json,os,sys; json.dump({"project":sys.argv[1],"directory":sys.argv[2]},open(sys.argv[3],"w"))' "$PROJECT_DIR" "$DIST_DIR" "$DEPLOYMENT_FILE"
if [[ -n "${OPENCODE_WEB_DIR:-}" ]]; then
  /usr/bin/time -p mkdir -p "$OPENCODE_WEB_DIR"
  if [[ "$OPENCODE_WEB_DIR/deployment-output.json" != "$DEPLOYMENT_FILE" ]]; then
    /usr/bin/time -p cp "$DEPLOYMENT_FILE" "$OPENCODE_WEB_DIR/deployment-output.json"
  fi
fi
/usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$DIST_DIR"
