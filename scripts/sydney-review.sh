#!/bin/sh
# Every condition on a desktop and a phone, the studio, close views, then the local gallery.
# sh scripts/sydney-review.sh URL [URL of the build before Sydney]
# Use with CHROME_CHANNEL=chrome and Playwright available to Node. The close views need the dev server.
set -eu
url=${1:-http://localhost:5173/}
out=review/sydney
mkdir -p "$out"
capture() {
  node scripts/shots.mjs --url "$url" --city sydney --out "$out/final" --jpeg --settle 5000 "$@"
}
all=sunrise,noon,golden,twilight,night,overcast,rain,night-rain,fog,snow,winter
capture --size 1440x900 --only "$all"
capture --size 390x844 --query lite=1 --tag phone --only "$all"
capture --size 1440x900 --query real=0 --tag studio --only noon,night
capture --size 390x844 --query 'real=0&lite=1' --tag studio-phone --only noon,night
close() {
  node scripts/shots.mjs --url "$url" --city sydney --out "$out/close" --jpeg --settle 5000 --size 1440x900 --query "cam=$2" --tag "$1" --only "${3:-noon,night}"
}
close shells 262,9,200,42,34,24,13
close steps 310,10,200,42,59,35,-63
close arch 300,-3,200,50,-323,70,300
close city 250,3,200,16,502,95,-98 noon
close rocks 268,5,200,14,491,88,-37 noon
for city in new-york london paris tokyo; do
  regression() {
    node scripts/shots.mjs --url "$1" --city "$city" --out "$out/$2/$city" --jpeg --settle 5000 --size 1440x900 --only noon,night
  }
  if [ -n "${2:-}" ]; then regression "$2" before; fi
  regression "$url" after
done
node scripts/sydney-gallery.mjs
