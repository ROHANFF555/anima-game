#!/bin/sh
# Vercel build for the hosted launcher.
# Only launcher.html is served; the game itself is streamed from this repo at runtime,
# so a new commit is live as soon as it is pushed (no redeploy needed).
set -e
mkdir -p dist
cp launcher.html dist/index.html
ls -la dist
