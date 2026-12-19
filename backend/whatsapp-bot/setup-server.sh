#!/usr/bin/env bash
# Installs the WhatsApp bot on a fresh Ubuntu server and keeps it running (also after a reboot).
# Run as the normal login user (not root). Safe to run again: it updates the code and restarts the bot.
set -euo pipefail

REPO=https://github.com/Yashu990/Mountain-Planet-Tour-and-Travel.git
DIR="$HOME/mountain-planet"
BOT="$DIR/backend/whatsapp-bot"

sudo apt-get update -q
sudo apt-get install -yq git curl ca-certificates
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x -o /tmp/nodesource.sh
  sudo bash /tmp/nodesource.sh
  sudo apt-get install -yq nodejs
fi

if [ -d "$DIR/.git" ]; then
  git -C "$DIR" pull --ff-only
else
  git clone --depth 1 --filter=blob:none --sparse "$REPO" "$DIR"
  # Only the bot, and the website file that holds the public database address
  git -C "$DIR" sparse-checkout set --no-cone "/backend/whatsapp-bot/" "/frontend/web/.env.production"
fi

cd "$BOT"
npm ci --omit=dev --no-fund --no-audit
[ -f .env ] || sed 's/^BOT_MODE=.*/BOT_MODE=all/' .env.example > .env
chmod 600 .env
mkdir -p auth data && chmod 700 auth data

sudo tee /etc/systemd/system/whatsapp-bot.service >/dev/null <<UNIT
[Unit]
Description=Mountain Planet WhatsApp bot
After=network-online.target
Wants=network-online.target

[Service]
User=$USER
WorkingDirectory=$BOT
ExecStart=$(command -v node) src/index.js
Restart=always
RestartSec=20

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable whatsapp-bot
sudo systemctl restart whatsapp-bot
sleep 8
curl -s http://127.0.0.1:8090/state | cut -c1-15
