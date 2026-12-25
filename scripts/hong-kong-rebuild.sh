#!/bin/sh
# Hong Kong's whole build in a temporary directory, compared byte for byte with what is in the checkout. Run from its root.
# The buildings come from the packed snapshot in scripts/models/ (the live layer changes every week), the terrain model from the
# Lands Department (checked against its hash; DTM=file uses a copy) and the rest from Overture's release of 16 December 2026,
# which Overture keeps for about two months: after that the fetches fail, and OVERTURE=dir takes the extracts from a copy.
# PYTHON names an interpreter that has duckdb, numpy, scipy, shapely, pyproj and pillow.
set -eu
root=$PWD
py=${PYTHON:-python3}
tmp=$(mktemp -d "${TMPDIR:-/tmp}/schwe-hong-kong.XXXXXXXX")
echo "Rebuilding under $tmp"
mkdir -p "$tmp"/scripts/models "$tmp"/public/models "$tmp"/src/content "$tmp"/src/city "$tmp"/data/models
cp scripts/models/*.py scripts/models/*.mjs scripts/models/hong-kong-buildings.* "$tmp/scripts/models/"
cp src/content/models.json "$tmp/src/content/"
cp src/city/*.js "$tmp/src/city/"
cp package.json "$tmp/"
ln -s "$root/node_modules" "$tmp/node_modules"
if [ -n "${OVERTURE:-}" ]; then cp "$OVERTURE"/hong-kong*.json "$tmp/data/models/"; rm -f "$tmp"/data/models/hong-kong-lands.json "$tmp"/data/models/hong-kong-context-lands.json; fi
cd "$tmp"
if [ -z "${OVERTURE:-}" ]; then for job in fetch cover context; do "$py" "scripts/models/$job.py" --city hong-kong; done; fi
"$py" scripts/models/hong-kong.py ${DTM:+--dtm "$DTM"}
for job in build cover context; do node "scripts/models/$job.mjs" --city hong-kong; done
status=0
for file in scripts/models/hong-kong-relief.gz public/models/hong-kong*; do
  if cmp "$file" "$root/$file"; then echo "identical $file"; else status=1; fi
done
exit $status
