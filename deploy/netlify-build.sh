#!/usr/bin/env bash
set -euo pipefail

: "${API_BASE_URL:?API_BASE_URL is required in the Netlify build environment}"

case "$API_BASE_URL" in
  http://*|https://*) ;;
  *) echo "API_BASE_URL must be an absolute HTTP(S) origin." >&2; exit 1 ;;
esac

API_BASE_URL="${API_BASE_URL%/}"
cat > frontend/runtime-config.js <<EOF
window.__ABILITY_CONFIG__ = Object.freeze({
  API_BASE_URL: "${API_BASE_URL}"
});
EOF
