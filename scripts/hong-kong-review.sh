#!/bin/sh
# Every condition on a desktop and a phone, the plaster, other shapes of window, close views, then the local gallery.
# sh scripts/hong-kong-review.sh URL [URL of the build before Hong Kong]
# Use with CHROME_CHANNEL=chrome and Playwright available to Node. The close views need the dev server. Nothing else should be
# using the GPU: the site lowers its resolution when frames come late, and the pictures with it.
set -eu
url=${1:-http://localhost:5173/}
out=review/hong-kong
mkdir -p "$out"
capture() {
  node scripts/shots.mjs --url "$url" --city hong-kong --out "$out/final" --jpeg --settle 5000 "$@"
}
all=sunrise,morning,noon,afternoon,golden,sunset,blue-hour,night,late-night,overhead,summer-noon,summer-morning,summer-golden,overcast,rain,night-rain,fog,low-cloud,low-cloud-night,peak-cap,snow
capture --size 1920x1080 --only "$all"
capture --size 390x844 --query lite=1 --tag phone --only "$all"
capture --size 1440x900 --query real=0 --tag studio --only noon,golden,night
capture --size 390x844 --query 'real=0&lite=1' --tag studio-phone --only noon,night
capture --size 2560x1080 --tag ultrawide --only golden,night
capture --size 1280x800 --tag laptop --only noon,night
capture --size 768x1024 --query lite=1 --tag tablet --only noon,night
capture --size 844x390 --query lite=1 --tag landscape --only noon,night
close() {
  node scripts/shots.mjs --url "$url" --city hong-kong --out "$out/close" --jpeg --settle 5000 --size 1440x900 --query "still&cam=$2" --tag "$1" --only "${3:-noon,night}"
}
close bank-of-china 196,6,1700,8,-405,190,-965
close ifc 211,6,1500,14,-700,210,-300
close hsbc 202,6,1700,5.5,-613,95,-850
close convention-centre 161,8,1500,9,775,75,-470
close central-plaza 161,6,1900,12,820,190,-860
close the-center 215,6,1900,11,-1100,180,-375
close tamar 186,6,1700,7,-20,70,-810
close lippo 190,6,1800,6,-190,100,-940
close jardine-house 206,6,1650,7,-690,95,-530
close piers 206,14,1200,14,-500,30,-90
close wheel 198,8,1300,5,-393,36,-297
close hopewell 167,6,2300,8,620,130,-1470
for city in new-york london paris tokyo sydney mecca; do
  regression() {
    node scripts/shots.mjs --url "$1" --city "$city" --out "$out/$2/$city" --jpeg --settle 5000 --size 1440x900 --only noon,night,rain
  }
  if [ -n "${2:-}" ]; then regression "$2" before; fi
  regression "$url" after
done
python3 scripts/hong-kong-gallery.py
