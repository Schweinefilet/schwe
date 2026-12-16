#!/bin/sh
# Use with CHROME_CHANNEL=chrome and Playwright available to Node.
set -eu
url=${1:-http://localhost:5188/}
out=review/tokyo
mkdir -p "$out"
capture() {
  node scripts/shots.mjs --url "$url" --city tokyo --out "$out/final" --jpeg --settle 2200 "$@"
}
all=sunrise,noon,golden,twilight,night,overcast,rain,night-rain,fog,snow
capture --size 1440x900 --only "$all,iki,miyabi"
capture --size 390x844 --query lite=1 --tag phone --only "$all"
capture --size 1440x900 --query real=0 --tag studio --only noon,night
capture --size 390x844 --query 'real=0&lite=1' --tag studio-phone --only noon,night
for city in new-york london paris; do
  regression() {
    node scripts/shots.mjs --url "$1" --city "$city" --out "$out/$2/$city" --jpeg --settle 2000 --size 1440x900 --only noon,night
  }
  if [ -n "${2:-}" ]; then regression "$2" before; fi
  regression "$url" after
done
node scripts/tokyo-gallery.mjs
