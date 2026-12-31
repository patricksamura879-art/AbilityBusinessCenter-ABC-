#!/usr/bin/env bash
set -euo pipefail

API_BASE_URL="${API_BASE_URL:-}"
if [[ -z "$API_BASE_URL" ]]; then
  API_ORIGIN='""'
else
  case "$API_BASE_URL" in
    https://*) ;;
    http://*) echo "API_BASE_URL must use HTTPS." >&2; exit 1 ;;
    *) echo "API_BASE_URL must be an absolute HTTPS origin." >&2; exit 1 ;;
  esac
  API_BASE_URL="${API_BASE_URL%/}"
  API_ORIGIN="$(node -e '
const url = process.argv[1];
let parsed;
try { parsed = new URL(url); } catch { process.exit(2); }
if (parsed.protocol !== "https:" || parsed.username || parsed.password ||
    parsed.pathname !== "/" || parsed.search || parsed.hash) process.exit(3);
process.stdout.write(JSON.stringify(parsed.origin));
' "$API_BASE_URL")" || {
    echo "API_BASE_URL is malformed or contains credentials/path/query/hash." >&2
    exit 1
  }
fi
cat > frontend/runtime-config.js <<EOF
window.__ABILITY_CONFIG__ = Object.freeze({
  API_BASE_URL: ${API_ORIGIN}
});
EOF
