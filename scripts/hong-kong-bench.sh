#!/bin/sh
# Headed Chrome on real hardware, on mains power, with nothing else running. URL [URL of the build before Hong Kong]
# The limits are 15 ms for the median at noon, golden hour, night, rain and night rain, and 8.7 ms in lite.
set -eu
url=${1:-http://localhost:4173/}
out=review/hong-kong/bench
mkdir -p "$out"
# (macOS: how busy the GPU is before a run, so that a number taken beside another program's work can be thrown away.)
busy() { ioreg -r -d 1 -c IOAccelerator 2>/dev/null | sed -n 's/.*"Device Utilization %"=\([0-9]*\).*/\1/p' | head -1; }
measure() { # name url city shot query
  before=$(busy)
  node scripts/bench.mjs --url "$2" --city "$3" --shot "$4" --query "$5" --warmup 4 --seconds "${SECONDS_PER_SHOT:-7}" >"$out/$1.json"
  node -e "const m=require('./$out/$1.json'); if (m.software || m.consoleErrors.length) throw Error(JSON.stringify(m)); console.log('$1', m.medianMs, m.p90Ms, m.canvas, 'GPU before: ${before:-?}%')"
}
for shot in noon golden night rain night-rain; do
  measure "$shot" "$url" hong-kong "$shot" lite=0
  measure "$shot-lite" "$url" hong-kong "$shot" lite=1
done
for shot in noon night; do measure "$shot-studio" "$url" hong-kong "$shot" real=0; done

# Optional second URL: the other six before and after, taking turns so heat and load fall on both.
if [ -n "${2:-}" ]; then
  mkdir -p "$out/regression"
  for city in new-york london paris tokyo sydney mecca; do
    for shot in noon night; do
      order="before after"
      if [ "$shot" = night ]; then order="after before"; fi
      for version in $order; do
        target=$url
        if [ "$version" = before ]; then target=$2; fi
        measure "regression/$city-$shot-$version" "$target" "$city" "$shot" lite=0
      done
    done
  done
fi
