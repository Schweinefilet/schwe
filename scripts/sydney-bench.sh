#!/bin/sh
# Headed Chrome on real hardware, with nothing else running. URL [URL of the build before Sydney]
set -eu
url=${1:-http://localhost:4173/}
out=review/sydney/bench
mkdir -p "$out"
measure() {
  node scripts/bench.mjs --url "$url" --city sydney --shot "$2" --query "$3" --warmup 4 --seconds 7 >"$out/$1.json"
}
for shot in noon night rain night-rain; do measure "$shot" "$shot" lite=0; done
measure lite night-rain lite=1
measure studio noon real=0
measure studio-night night real=0

# Optional second URL: the other four before and after, taking turns so heat and load fall on both.
if [ -n "${2:-}" ]; then
  mkdir -p "$out/regression"
  for pass in 1 2; do
    for city in new-york london paris tokyo; do
      for shot in noon night; do
        for version in before after; do
          target=$url
          if [ "$version" = before ]; then target=$2; fi
          node scripts/bench.mjs --url "$target" --city "$city" --shot "$shot" --query lite=0 --warmup 3 --seconds 5 >"$out/regression/$city-$shot-$version-$pass.json"
        done
      done
    done
  done
fi
