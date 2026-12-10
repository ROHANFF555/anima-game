#!/usr/bin/env bash
# প্রতি ২০ সেকেন্ডে রিপো আপডেট চেক করে; নতুন কমিট থাকলে pull করে।
# ব্যবহার: cd /srv/anima && ./tools/watch-deploy.sh
set -u
BRANCH="${BRANCH:-arena/2603c64a-anima-game}"
INTERVAL="${INTERVAL:-20}"
cd "$(dirname "$0")/.." || exit 1
echo "[watch-deploy] watching branch '$BRANCH' every ${INTERVAL}s in $(pwd)"
while true; do
  git fetch --quiet origin "$BRANCH" 2>/dev/null || true
  LOCAL=$(git rev-parse HEAD 2>/dev/null || echo none)
  REMOTE=$(git rev-parse "origin/$BRANCH" 2>/dev/null || echo none)
  if [ "$LOCAL" != "$REMOTE" ] && [ "$REMOTE" != "none" ]; then
    echo "[$(date '+%H:%M:%S')] update found: $LOCAL -> $REMOTE"
    if git pull --quiet --ff-only origin "$BRANCH"; then
      touch index.html launcher.html play.html 2>/dev/null || true
      echo "[$(date '+%H:%M:%S')] deployed $(git rev-parse --short HEAD)"
    else
      echo "[$(date '+%H:%M:%S')] pull failed (local changes?) — skipping"
    fi
  fi
  sleep "$INTERVAL"
done
