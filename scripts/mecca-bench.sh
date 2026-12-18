#!/bin/sh
# Run alone. Headed Chrome with a GPU is required for useful frame timings.
set -eu
url=${1:-http://localhost:4311/}
dir=review/mecca/bench
mkdir -p "$dir"
run() {
  node scripts/bench.mjs --url "$1" --city "$2" --shot "$3" --query "$4" --warmup 3 --seconds "${SECONDS_PER_SHOT:-5}" >"$dir/$5.json"
  node -e "const m=require('./$dir/$5.json'); if (m.software || m.consoleErrors.length) throw Error(JSON.stringify(m)); console.log('$5', m.medianMs, m.p90Ms, m.canvas)"
}
for shot in noon night rain night-rain; do
  run "$url" mecca "$shot" lite=0 "$shot"
  run "$url" mecca "$shot" lite=1 "$shot-lite"
done
for shot in noon night; do run "$url" mecca "$shot" real=0 "$shot-studio"; done
if [ -n "${2:-}" ]; then
  mkdir -p "$dir/regression"
  for city in new-york london paris tokyo sydney; do
    for shot in noon night; do
      order="before after"
      if [ "$shot" = night ]; then order="after before"; fi
      for version in $order; do
        target=$url
        if [ "$version" = before ]; then target=$2; fi
        run "$target" "$city" "$shot" lite=0 "regression/$city-$shot-$version"
      done
    done
  done
fi
