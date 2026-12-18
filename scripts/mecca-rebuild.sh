#!/bin/sh
# Isolate every input except the toolchain. Invoke from the checkout root.
set -eu
root=$PWD
tmp=$(mktemp -d "${TMPDIR:-/tmp}/schwe-mecca.XXXXXXXX")
echo "Rebuilding under $tmp"
mkdir -p "$tmp"/scripts/models "$tmp"/public/models "$tmp"/src/content "$tmp"/src/city
cp scripts/models/*.py scripts/models/*.mjs "$tmp/scripts/models/"
cp public/mecca-terrain.txt "$tmp/public/"
cp src/content/models.json "$tmp/src/content/"
cp src/city/relief.js "$tmp/src/city/"
cp package.json "$tmp/"
ln -s "$root/node_modules" "$tmp/node_modules"
cd "$tmp"
for job in fetch cover context; do python3 "scripts/models/$job.py" --city mecca; done
python3 scripts/models/mecca.py
for job in build cover context; do node "scripts/models/$job.mjs" --city mecca; done
for file in scripts/models/mecca-relief.gz public/models/mecca*; do
  cmp "$file" "$root/$file"
  echo "identical $file"
done
