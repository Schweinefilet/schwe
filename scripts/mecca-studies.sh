#!/bin/sh
set -eu
url=${1:-http://localhost:5173/}
out=${2:-review/mecca/studies}
study() {
  node scripts/shots.mjs --url "$url" --city mecca --query "cam=$2&lite=${4:-0}" --only noon,golden,night --tag "$1" --size "${3:-1080x675}" --jpeg --settle 1550 --out "$out"
}
study A 164,2,470,52,-18,150,-20
study B 212,-7,158,72,0,74,0
study C 228,12,1420,30,-100,170,-75
study D 187,10,2250,17,-40,190,-125
study E 140,-6,265,72,-18,98,4
study F 170,-8,117,76,0,45,0
study G 230,-5,300,68,0,108,0
study H 156,0,410,57,-30,134,0
study P 199,-7,230,81,0,113,0 390x844 1
study Q 179,-5,300,71,0,107,0 390x844 1

# Noon refinements. Keep these separate from the three-light studies.
refine(){
  node scripts/shots.mjs --city mecca --url "$url" --out "$out/../round" --size "${3:-1080x675}" --settle 1200 --jpeg --tag "$1" --only noon --query "cam=$2&lite=${4:-0}"
}
refine J 158,-8,265,68,-35,106,-20
refine K 164,-8,198,72,-27,82,-8
refine L 151,-8,216,72,-46,95,-16
refine M 154,-4,390,62,-44,142,-25
refine R 180,-6,315,76,0,115,0 390x844 1
refine S 172,-7,225,83,-15,100,0 390x844 1
refine T 156,-4,355,68,-28,128,-12
refine U 161,-3,338,68,-26,127,-13
refine V 209,-3,365,66,22,135,-30
refine W 169,-6,131,83,-8,48,-10
refine X 168,-4,330,66,-32,113,-25
refine Y 145,-5,352,67,-47,126,-23

# Third round (17 December): the wide studies above lose the ridges behind the podium hotels when the
# eye drops under about 160 m. Back to A's height with the whole crescent in frame. B2 became the wide
# view as F, then G2 after the browser check found the crescent under the credit on a 540 x 320 phone; P1
# the tall one, as P5 after the same check at 320 x 568.
third(){
  node scripts/shots.mjs --city mecca --url "$url" --out "$out/../round3" --size "${3:-1440x900}" --settle 1600 --jpeg --tag "$1" --only noon,golden,night --query "cam=$2&lite=${4:-0}&still"
}
third B1 170,2,640,52,-20,145,-20
third B2 168,3,600,50,-25,150,-20
third B3 174,2,650,52,-10,140,-20
third B4 165,3,620,52,-30,150,-25
third F 168,2,620,54,-25,168,-20
third G2 168,1,620,59,-25,178,-20
third P5 177,2,370,84,0,140,-20 390x844 1
third P0 172,-7,223,88,-14,95,0 390x844 1
third P1 177,2,350,80,0,130,-20 390x844 1
third P2 172,4,420,76,-10,140,-20 390x844 1
third P3 168,6,450,72,-20,150,-20 390x844 1
third P4 175,8,400,78,-5,135,-25 390x844 1
