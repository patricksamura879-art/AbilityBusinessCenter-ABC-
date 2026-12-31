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
  lsb-release nginx certbot python3-certbot-nginx ufw

CODENAME="$(lsb_release -cs)"
if [[ "$CODENAME" != "jammy" && "$CODENAME" != "noble" ]]; then
  echo "Unsupported Ubuntu codename: $CODENAME. Use Ubuntu 22.04/24.04." >&2
  exit 1
fi
curl -fsSL https://www.postgresql.org/media/keys/ACCC4CF8.asc |
  gpg --dearmor -o /usr/share/keyrings/postgresql.gpg
echo "deb [signed-by=/usr/share/keyrings/postgresql.gpg] https://apt.postgresql.org/pub/repos/apt $CODENAME-pgdg main" \
  > /etc/apt/sources.list.d/postgresql-pgdg.list
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y postgresql-16 postgresql-client-16

if ! id -u "$APP_USER" >/dev/null 2>&1; then
  useradd --system --home-dir "$APP_ROOT" --shell /usr/sbin/nologin "$APP_USER"
fi

install -d -o "$APP_USER" -g "$APP_USER" -m 0750 "$APP_ROOT"
install -d -o "$APP_USER" -g "$APP_USER" -m 0750 "$APP_ROOT/releases"
install -d -o "$APP_USER" -g "$APP_USER" -m 0750 "$APP_ROOT/uploads"
install -d -o "$APP_USER" -g "$APP_USER" -m 0750 "$APP_ROOT/backups"

ufw default deny incoming
ufw default allow outgoing
if [[ -n "${SSH_SOURCE_IP:-}" ]]; then
  ufw allow proto tcp from "$SSH_SOURCE_IP" to any port 22 comment 'Ability SSH trusted source'
else
  if ! ufw status | grep -Eq '22/tcp.*ALLOW'; then
    echo "ERROR: SSH_SOURCE_IP is not set and no existing UFW SSH rule exists." >&2
    echo "Set SSH_SOURCE_IP to your trusted public IP or keep an existing SSH rule." >&2
    exit 1
  fi
fi
ufw status numbered
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "Base VM setup complete."
echo "Node.js 20+ was not installed automatically; install it with the approved NodeSource method."
echo "PostgreSQL 16+ must be installed from the official PostgreSQL apt repository."
echo "After PostgreSQL install, verify psql --version and configure listen_addresses/pg_hba.conf."
echo "Set SSH_SOURCE_IP before enabling a fresh SSH rule. Keep current SSH session open."
echo "No database, application release, environment, certificate, systemd unit, or proxy was created."
