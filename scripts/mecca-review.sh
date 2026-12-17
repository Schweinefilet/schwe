#!/bin/sh
# Dev URL for the close camera overrides. Optional baseline URL (build at 8027277).
set -eu
url=${1:-http://localhost:5173/}
dir=review/mecca
capture(){
  node scripts/shots.mjs --city mecca --url "$url" --out "$dir/final" --settle 2400 --jpeg "$@"
}
all=sunrise,morning,noon,afternoon,golden,sunset,twilight,night,overcast,rain,night-rain,fog,summer,summer-golden
capture --only "$all" --size 1440x900
capture --only "$all" --size 390x844 --query lite=1 --tag phone
capture --only noon,night --size 1440x900 --query real=0 --tag studio
capture --only noon,night --size 390x844 --query 'real=0&lite=1' --tag studio-phone
capture --only golden,night --size 2560x1080 --tag ultrawide
capture --only noon,rain --size 1280x720 --tag laptop
capture --only noon,twilight --size 768x1024 --tag tablet --query lite=1
capture --only noon,night --size 320x568 --tag narrow --query lite=1
capture --only noon,night --size 540x320 --tag landscape --query lite=1
capture --only rain --size 390x844 --tag forecast --panel --query lite=1
for pair in 'court 218,13,70,35,0,6,0,1' 'clock 186,0,198,31,-68,452,-482' 'galleries 150,13,130,32,-30,14,-60,5' 'valley 158,13,1710,36,-70,193,-110'; do
  node scripts/shots.mjs --url "$url" --city mecca --out "$dir/close" --jpeg --settle 2200 --size 1280x800 --query "cam=${pair#* }" --tag "${pair%% *}" --only noon,night
done
for city in new-york london paris tokyo sydney; do
  regression(){
    node scripts/shots.mjs --url "$1" --city "$city" --out "$dir/$2/$city" --jpeg --settle 2500 --size 1440x900 --only noon,night,rain
  }
  if [ -n "${2:-}" ]; then regression "$2" before; fi
  regression "$url" after
done
python3 scripts/mecca-gallery.py
