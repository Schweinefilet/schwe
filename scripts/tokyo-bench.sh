#!/bin/sh
set -eu
url=${1:-http://localhost:5188/}
mkdir -p review/tokyo/bench
measure() {
  node scripts/bench.mjs --url "$url" --city tokyo --shot "$2" --query "$3" --warmup 4 --seconds 7 >"review/tokyo/bench/$1.json"
}
for shot in noon night rain night-rain; do measure "$shot" "$shot" lite=0; done
measure lite night-rain lite=1
measure studio noon real=0
measure studio-night night real=0

# Optional second URL for comparison with the build before Tokyo.
if [ -n "${2:-}" ]; then
  mkdir -p review/tokyo/bench/regression
  for city in new-york london paris; do
    for version in before after; do
      target=$url
      if [ "$version" = before ]; then target=$2; fi
      node scripts/bench.mjs --url "$target" --city "$city" --shot noon --query lite=0 --warmup 3 --seconds 5 >"review/tokyo/bench/regression/$city-$version.json"
    done
  done
fi
