#!/usr/bin/env bash
# Rebuilds Miel d'Or without downtime: builds into .next-new, swaps it with
# .next, restarts pm2 "miel2-site", and puts the old build back if the site
# stops answering.
set -euo pipefail
cd "$(dirname "$0")"

APP=miel2-site
PORT=4005

rm -rf .next-new
NEXT_DIST_DIR=.next-new npx next build
git checkout -q tsconfig.json 2>/dev/null || true   # next build adds .next-new to tsconfig

rm -rf .next-old
mv .next .next-old
mv .next-new .next
pm2 restart "$APP" --update-env >/dev/null

for i in $(seq 1 20); do
  code=$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$PORT/fr" || true)
  [ "$code" = 200 ] && { echo "deployed OK"; exit 0; }
  sleep 1
done

echo "site not answering (last code: $code): rolling back" >&2
rm -rf .next && mv .next-old .next
pm2 restart "$APP" --update-env >/dev/null
exit 1
