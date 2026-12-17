#!/bin/sh
# Dev server only, for the camera override.
set -eu
url=${1:-http://localhost:5173/}
out=${2:-review/sydney/studies}
study() {
  node scripts/shots.mjs --url "$url" --city sydney --query "cam=$2&lite=${4:-0}" --only noon --tag "$1" --size "${3:-960x600}" --jpeg --settle 1200 --out "$out"
}
study A1 305,7,790,23,-95,45,118
study A2 311,8,700,25,-98,41,113
study A3 300,9,885,20,-120,25,130
study B1 278,8,980,28,-115,55,141
study B2 248,10,1000,33,-230,66,109
study B3 283,7,880,23,-173,50,160
study C1 180,10,1300,30,-271,78,222
study C2 150,5,1360,23,-248,73,270
study C3 167,8,1140,26,-194,72,198
study P1 319,10,840,44,-83,42,100 390x844 1
study P2 315,13,935,42,-94,20,115 390x844 1
study P3 323,12,800,50,-74,27,95 390x844 1
# From the east: the shells in sunlight and the city centre in the frame.
study D1 268,6,800,34,155,106,92
study D2 256,7,800,36,130,103,68
study D3 262,6,800,30,362,126,89
study E1 255,6,800,27,731,176,214
study E2 252,6.5,800,23,1144,229,404
study E3 240,8,800,31,614,189,304
study F1 276,5,800,40,-73,80,103
study F2 286,5.5,800,36,-5,73,69
study F3 240,7,800,44,-88,83,23
# Portrait again, lower and nearer the axis of the bridge.
study Q1 316,10.5,700,56,81.9,62.4,65.1 390x844 1
study Q2 313,9.5,700,62,-34.9,34.5,140.9 390x844 1
study Q3 315,12,700,48,205.8,104.5,-75.8 390x844 1
