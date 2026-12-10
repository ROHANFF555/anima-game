#!/bin/sh
# Vercel build: only the launcher (index.html) is served; the game itself is streamed
# from the repo at runtime, so the deployed page never goes stale.
set -e
mkdir -p dist
cp index.html dist/index.html
ls -la dist
