#!/usr/bin/env bash
set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
  echo "Run as root: sudo ./oracle-ubuntu-setup.sh" >&2
  exit 1
fi

APP_USER="${APP_USER:-ability}"
APP_ROOT="${APP_ROOT:-/srv/ability}"

apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y curl ca-certificates gnupg git build-essential \
  postgresql postgresql-contrib nginx certbot python3-certbot-nginx ufw

if ! id -u "$APP_USER" >/dev/null 2>&1; then
  useradd --system --home-dir "$APP_ROOT" --shell /usr/sbin/nologin "$APP_USER"
fi

install -d -o "$APP_USER" -g "$APP_USER" -m 0750 "$APP_ROOT"
install -d -o "$APP_USER" -g "$APP_USER" -m 0750 "$APP_ROOT/releases"
install -d -o "$APP_USER" -g "$APP_USER" -m 0750 "$APP_ROOT/uploads"
install -d -o "$APP_USER" -g "$APP_USER" -m 0750 "$APP_ROOT/backups"

ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "Base VM setup complete."
echo "Node.js 20+ was not installed automatically; install it with the approved NodeSource method."
echo "No database, application release, environment, certificate, systemd unit, or proxy was created."
