#!/bin/bash
set -euo pipefail
cd /var/www/nocturna
source .env
bash scripts/check-stripe-country.sh
bash scripts/create-stripe-webhook.sh || true
NODE_OPTIONS=--max-old-space-size=4096 npm run build
pm2 restart nocturna --update-env
curl -s https://nocturna.live/api/payments/stripe/public-config
echo ""
pm2 status nocturna | tail -3
