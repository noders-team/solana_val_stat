#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/home/${SUDO_USER:-$USER}/solana-val-stat"
DOMAIN="solstat.noders.services"

echo "==> Installing Node.js 20 via NodeSource..."
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

echo "==> Installing PM2 globally..."
npm install -g pm2

echo "==> Installing Nginx and Certbot..."
apt-get install -y nginx certbot python3-certbot-nginx

echo "==> Creating app directory: $APP_DIR"
mkdir -p "$APP_DIR"
chown "${SUDO_USER:-$USER}":"${SUDO_USER:-$USER}" "$APP_DIR"

echo "==> Configuring Nginx (HTTP-only for Certbot verification)..."
cat > "/etc/nginx/sites-available/$DOMAIN" <<'NGINX'
server {
    listen 80;
    server_name solstat.noders.services;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
NGINX
ln -sf "/etc/nginx/sites-available/$DOMAIN" "/etc/nginx/sites-enabled/$DOMAIN"
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

echo "==> Obtaining SSL certificate..."
certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email

echo "==> Installing full SSL Nginx config..."
cp "$(dirname "$0")/nginx.conf" "/etc/nginx/sites-available/$DOMAIN"
nginx -t
systemctl reload nginx

echo "==> Done! Server is ready for deployment."
