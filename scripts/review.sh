#!/bin/sh
# Capture paired local production previews with identical weather, dates and sizes.
set -eu
url=${1:-http://127.0.0.1:4173/}
root=${2:-review/cinema/after}
for city in new-york london paris; do
  shoot() {
    node scripts/shots.mjs --url "$url" --city "$city" --out "$root/$city" --jpeg --settle 1800 "$@"
  }
  shoot --size 1440x900 --only noon,golden,night,rain,overcast,sunrise,twilight,fog,snow
  shoot --size 390x844 --only noon,night,rain --query lite=1 --tag phone
  shoot --size 390x844 --only rain --query lite=1 --panel --tag panel-phone
  shoot --size 1280x800 --only noon --panel --tag panel
done
parent=$(dirname "$root")
if [ -d "$parent/before" ] && [ -d "$parent/after" ]; then
  cp scripts/compare.html "$parent/index.html"
fi
