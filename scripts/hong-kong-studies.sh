#!/bin/sh
# Hong Kong's viewpoint studies: five framings from each of three sides and three of a fourth, in four lights, wide and tall.
# Dev server only, for the camera override. The eye stands where these put it: aim, bearing, elevation, 1,000 m, vertical field.
# (They were chosen from with the massing and the relief alone; run now, they show the finished city.)
set -eu
url=${1:-http://localhost:5173/}
out=${2:-review/hong-kong/studies}
study() {
  node scripts/shots.mjs --url "$url" --city hong-kong --query "still&cam=$2,20&lite=0" --only noon,golden,blue-hour,night --tag "$1-wide" --size 1280x720 --jpeg --settle 2500 --out "$out"
  node scripts/shots.mjs --url "$url" --city hong-kong --query "still&cam=$3,20&lite=0" --only noon,golden,blue-hour,night --tag "$1-tall" --size 430x932 --jpeg --settle 2500 --out "$out"
}
# Off Tsim Sha Tsui, looking south.
study A1 190,3,1000,50,-73.4,167.7,-283.5 206,3,1000,62,-337.8,167.7,-197.6
study A2 190,5,1000,46,-73,212.8,118.9 206,5,1000,58,-336.7,212.8,204.6
study A3 199,2,1000,44,-65.4,145.1,-94.9 212,2,1000,58,-269.6,145.1,2.5
study A4 193,-1,1000,48,-124.9,107.5,-324.2 207,-1,1000,60,-353.9,107.5,-240.9
study A5 184,4,1000,46,-319.6,190.2,-45.1 198,4,1000,58,-558.3,190.2,1.3
# Below the Peak, looking north-east.
study B1 52,8,1000,50,-1069.7,330.8,-590.3 62,8,1000,64,-975.6,330.8,-735.1
study B2 34,7,1000,46,-945,358.1,-877.1 48,7,1000,60,-762.4,358.1,-1035.9
study B3 50,11,1000,44,-1198,399.2,-719 60,11,1000,58,-1099.9,399.2,-859.2
study B4 14,8,1000,46,-910.4,360.8,-889.1 26,8,1000,60,-715.9,360.8,-960
study B5 62,6,1000,55,-871.9,325.5,-583.1 66,6,1000,66,-841.5,325.5,-645.5
# Over the harbour's east, looking west.
study C1 262,3,1000,40,1411.1,167.7,161 254,3,1000,54,1440.1,167.7,24.7
study C2 255,6,1000,38,1639.4,245.5,242.6 250,6,1000,52,1665.5,245.5,159.9
study C3 266,2,1000,42,1103,115.1,-9.7 260,2,1000,56,1115.8,115.1,-113.5
study C4 252,6,1000,32,2154.2,315.5,492.7 246,6,1000,46,2191.5,315.5,395.5
study C5 246,4,1000,50,988.7,190.2,94.3 250,4,1000,62,962.6,190.2,158.8
# Over Tsim Sha Tsui East, looking south-west down the harbour.
study D1 236,6,1000,48,675.5,275.5,593.9 240,6,1000,62,638.7,275.5,652.7
study D2 250,4,1000,46,962.6,230.2,558.8 244,4,1000,60,1003.4,230.2,462.7
study D3 222,6,1000,50,234.5,255.5,560.9 222,6,1000,62,234.5,255.5,560.9
