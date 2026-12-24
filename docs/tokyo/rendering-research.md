# Tokyo from Asakusa

16 December 2026 · [Photographs, credits and architecture](reference.md) · [Local comparison gallery](../../review/tokyo/index.html) · [Data licences](../assets.md)

![Looking across the Sumida in the midday capture](shots/noon.jpg)

## Looking for the picture

I compared three noon browser renders with the same white material. Each uses its own Overture extract. The early tests substitute the GLB and ground in a Tokyo studio page, retaining its slab settings and clock. They test sight lines and massing. In particular, the Minato tower still has its coarse mapped shape.

| Study | Extract centre, latitude and longitude | Bearing | What happened |
| --- | --- | --- | --- |
| [Minato](shots/studies/tower.jpg) | 35.65858, 139.74543 | 45° | Tokyo Tower had enough height. Neighbouring towers competed with the subject and the foreground gave few clues to the distance. |
| [Shinjuku](shots/studies/shinjuku.jpg) | 35.6896, 139.6917 | 294° | Strong individual towers but overlapping slabs. A narrow crop lost most of the relationships that made the skyline distinctive. |
| [Sumida](shots/studies/tokyo.jpg) | 35.7100, 139.8030 | 72° | The river left space for two contrasting crossings. The glass and the lattice separated against the low eastern city. |

The first two extracts were 3.6 by 3.2 km. The Sumida needed 4.5 by 3.2 km to hold the approach, water and the district beyond Skytree. All use an east–west long axis.

The first Sumida camera stood 76 m up beside the bridges and looked slightly upward. It left the river as a thin strip, hid the city behind the first row of blocks and gave a third of the picture to empty sky. I raised and moved the eye and compared [six landscape positions](shots/studies/camera-wide.jpg) and [three portrait ones](shots/studies/camera-tall.jpg) on the finished model.

The chosen landscape view stands about 220 m above the west bank, south of Komagata-bashi, looking north-east. The river enters at the bottom left, passes under both coloured bridges and leads to the horizon. The Asahi group stands clear to the left of the tower, with the low city running out behind it. Bearings nearer the tower's axis put the Asahi group in front of it. Bearings further round lost the river's bend.

In portrait the same bearing loses either the river or the Asahi group. Moving west and looking almost due east stacks the bridges, the Asahi group and the tower in one column. The first portrait camera stood 190 m up. Once the near bank had its [surveyed heights](#heights), real ten-storey blocks stood between it and the river, so it was raised to 280 m and turned slightly. [Four of the positions compared](shots/studies/camera-tall-surveyed.jpg); the third won. Sensō-ji cannot share either frame at a useful size, so it was left out. Nothing was moved to make a picture.

| View | Aim in metres east, up, north | Bearing | Elevation | Range | Vertical field |
| --- | --- | --- | --- | --- | --- |
| Photograph, wide | 329, 143, 89 | 57° | 2.5° | 1,800 m | 31.5° |
| Photograph, tall | 424, 154, 93 | 78° | 4° | 1,800 m | 42° |
| Studio, wide | 100, 130, 0 | 65° | 12° | 9,500 m | 8.2° |
| Studio, tall | 330, 155, 0 | 72° | 18° | 9,300 m | 12° |

Photographic eye heights are about 221 and 280 m. Framing blends across tablets. The camera drifts ±1.65° in bearing and ±0.18° in elevation unless motion is reduced. The near and far planes are 35 m and 120 km. The scene's fourth studio offset is 120 km east. Facade coordinates subtract the origin before interpolation, keeping small fittings and window frames in local metres. The shadow fit extends to 650 m for Tokyo. The glass occlusion field uses 8 m cells and 2.5 m height steps, reaching 637.5 m. Other cities retain 2 m steps.

## Geographic checks

[Overture 2026-10-21.0 and OpenStreetMap](reference.md#reading-the-site) supply the geometry. The detailed query returned 68,840 buildings, 364 parts, 71 water polygons and 60 infrastructure outlines. The build omits parent shells with parts and parts lacking usable heights. It keeps mapped base offsets and supported pitched roofs. It rejected six solids with centres on the water mask. After clipping, **58,140 solids** remain.

### Heights

The footprints come from OpenStreetMap through Overture. The table groups the detailed GLB’s solids by the source of their height.

| Source | Solids |
| --- | ---: |
| A height on the map, through Overture | 13,683 |
| Roof levels from Japan’s PLATEAU 3D city model (2023) | 40,256 |
| Mapped floors × 3.2 m, plus mapped roof height where available | 171 |
| The median of the known heights in the building's own 1 km cell | 4,030 |

The first version had only the map's heights, and 41,549 buildings (71.5%) stood at a median. [Before and after](shots/studies/heights-median-surveyed.jpg). Now 6.9% do.

[plateau.py](../../scripts/models/plateau.py) lays PLATEAU's footprints over ours and gives each building the record that covers most of it, if that is at least half. 62,894 of 68,840 matched. On the 16,205 buildings that have both a mapped height and a match, the median absolute difference from PLATEAU's `measured_height` is 0.0 m and nine in ten are within 0.2 m, although this agreement alone cannot establish their source.

`measured_height` is the highest point of everything under one record, which makes it the wrong number for a complex: it gives the mall at Skytree's foot 634.9 m. The matcher uses the extruded roof level (`cal_height_m`). Across the 62,894 matches, the median difference between peak and roof is 1.1 m. Both fields must be positive, which excludes unmeasured records even when their roof defaults to 3 m.

When the peak exceeds the roof by more than 15 m and is over 1.6 times as high, the matcher uses mapped floors if they reach above the roof. That happens ten times. Three have mapped heights that take precedence. The build counts the remaining seven among the 40,263 heights supplied by the matcher. The table counts those seven with the 164 other floor estimates.

The ward office needs a separate correction. The map gives 84.3 m to its three-storey annexe, which is the highest point of the whole complex, nineteen-storey office included. Both renderers replace the original solids with hand-built forms on their mapped footprints. The office tower carries the single roof light.

The GLB has 548,726 vertices and 707,250 triangles including 39 bridges and six piers. Ground and cover share a 1,125 × 800 grid. Of 672 cover records, 612 are parks, 15 are grass and 45 are trees. Green touches 7.1% of texels. Surveyed tree positions are unavailable.

The context reaches from 139.73 to 140.005 E and 35.63 to 35.80 N, about 24.86 × 18.79 km. The 4,096² texture has 6.1 × 4.6 m texels, 15% water. The input includes 1,458 water and 10,269 green polygons. Of 908,269 building records, 385,815 take a height from the PLATEAU matcher, 162,212 use the median of a 1 km cell with at least 25 known heights and 180,970 use the box median of 7.7 m. The extract covers 15 Tokyo wards. The context extends beyond them into Chiba and Saitama. The counts cover the full box before excluding 58,418 footprints on the detailed model. They do not distinguish prefectures. Outside it, 14,267 buildings at least 30 m high also get oriented boxes. Matching the 12 m inset on the two models reduced gaps. The context averages outline vertices while the detailed pass uses polygon centroids. Individual edge footprints can still disagree. The transition is most visible in clear weather as simpler distant blocks.

| File in public/models | Bytes |
| --- | ---: |
| tokyo.glb | 3,250,468 |
| tokyo-ground.png | 1,356,379 |
| tokyo-cover.png | 37,670 |
| tokyo-context.png | 4,089,635 |
| tokyo-context.bin | 342,408 |
| tokyo-context.json | 15,746 |
| **Total** | **9,092,306** |

**Streets.** The same release's transportation theme supplies the main roads. [streets.mjs](../../scripts/models/streets.mjs) joins their centre lines into 231 polylines (motorway, trunk and primary, secondary, tertiary), raises them onto 9.1 m decks where they cross the river and stores them in tokyo-context.json. The ground map's blue channel holds the distance to each kerb. Carriageway widths are typical values for each class, as the release does not record them.

## From map to structure

- [Skytree](../../src/city/real/skytree.js) replaces all three classified solids at 698 m east and 5 m north. Eighteen uprights start on a 68 m triangle and become a circle by 315 m, braced both ways in 12.5 m lifts around the central column. Both decks are turned profiles with a ribbed cone, glazed storeys and rims. Antenna platforms stand between them, the gallery climbs round the upper deck from 445 to 451.2 m, and a collared mast ends in the damper housing at 634 m. Member spacing, truss section and antenna bands are approximations guided by the [operator and architect](reference.md#reading-the-site).
- [The Asahi group](../../src/city/real/sumida.js) stands on its mapped footprints: the amber tower with its folded glass crown, the black flared hall under the 44 m flame, the round ward office and the apartment tower with white balconies. [By day](shots/studies/asahi-day.jpg).
- Azuma-bashi has three red arches on pale piers and Komagata-bashi a blue through arch, on the decks at (−368, −12) and (−506, 191) in east, south metres. The expressway follows the east bank on its own piers. The railway keeps its mapped crossing.
- The mapped streets carry lane marks, crossings and rows of ginkgo. Small houses get pitched roofs, taller blocks get balconies, tanks, aerials, railings and a few plain lit boards. No board carries a real brand.
- The studio uses the same landmark silhouettes in plaster.

Lamp spacing, the number of cars, boats, roof plant, trees along the avenues and which houses are pitched are illustrative.

## Surface and light

The [surface shader](../../src/city/real/tokyo.js) picks a wall from white render, cream and beige tile, brown tile, bare concrete and dark metal by each building's seed. Windows are smaller than in the European cities and side walls are often blank, as they are where neighbours stand half a metre apart. Roofs are concrete and pale membrane, with the green and blue of urethane waterproofing here and there. Derivative-filtered pulses integrate sashes, joints and sills separately, so they average out before they shimmer. These are visual fits to the [photographs](reference.md), without measured material samples.

The light, the sky, the shadows, the haze and the exposure were rebuilt in December 2026. [lighting.md](lighting.md) describes them and replaces what this page used to say about them. Tokyo's camera sees far more sky than New York's, London's or Paris's, so within their shared path in [horizon.js](../../src/city/real/horizon.js) it keeps its own cirrus on a plane overhead.

### After dark

Aerial photographs 49 and 52 show a dark city drawn by points of light, with the avenues as bright ribbons. [cityLights.js](../../src/city/real/cityLights.js) builds that from the map:

- lamps on both kerbs of every mapped avenue, one colour to a road, from sodium to white LED;
- lamps, lit landings and the odd sign in the back streets, where the ground map has open ground between walls;
- lights over the far districts, where the context map has buildings, out to about 13 km;
- cars that keep left along the same lines, with white lamps ahead and red behind. They move in the vertex shader, so nothing is recomputed on the processor.

A point smaller than a pixel and a half gets dimmer instead of smaller, which keeps the far field steady. The lamps are drawn twice: once with the buildings, so that the river can reflect them, and again after the ground. The first version drew them only once, and the ground covered every lamp that had no building behind it. [The three stages](shots/studies/night-lamps.jpg) show the difference.

[Skytree's floodlights](shots/studies/skytree-base-night.jpg) stand at the foot and on both decks and shine upward, so each tier starts bright and fades as it climbs. The shaft inside is brighter than the lattice round it. The colour turns with the local evening through vermilion, water blue and violet. This is an illustrative rotation of [Nobori, Iki and Miyabi](reference.md#reading-the-site), dimmed after midnight. It does not follow the operator's calendar or special events.

Since December 2026 the lamps also light the streets under them, and Skytree lights its surroundings. In rain the bloom widens, wet roads stretch each lamp, and the cloud deck overhead picks up the city's light.

## What is still approximate

- The 2023 survey supplies one roof level per match. Mapped parts and pitched roofs preserve some detail, but many setbacks are lost. Median heights account for 4,030 of 58,140 detailed solids (6.9%) and 343,182 of 908,269 context records (37.8%) before excluding the detailed area.
- The far districts are a height field with simple boxes over 30 m. Their change of detail shows most in clear weather.
- Reflections end where the screen does. Phones have no traced reflections and mirror the sky, and after dark the bridges and Skytree, by formula instead.
- Fine lattice can still shimmer slightly on a moving camera at standard pixel density.
- Snow covers roofs and roads by a fixed amount. No depth is read or assumed.

[Noon on a phone](shots/noon-phone.jpg) · [Sunrise](shots/sunrise.jpg) · [Late sun](shots/golden.jpg) · [Blue hour](shots/twilight.jpg) · [Overcast](shots/overcast.jpg) · [Night](shots/night.jpg) · [Night on a phone](shots/night-phone.jpg)

![Night rain and the illuminated crossings](shots/night-rain.jpg)

## Checks and timing

The 34 Node tests include checks that decode the shipped mesh, find the tower's parts, both bridges and one peak, build Skytree and the Asahi group and check their bounds and heights, check the streets and their river decks, check that no single height dominates the low city, test the JST date boundary and project the tower's tip across nine aspect ratios with drift. The browser checks passed on the development server and the production preview. They cover buttons, keyboard, hash and touch, reduced motion, the Forecast panel, missing weather, a failed model, and layouts from 320 × 568 to 1440 × 900. The Tokyo checks project the tip through camera drift against the credit and city buttons, including 540 × 320, and open Forecast directly on a failed Tokyo model. The renderer reported **24 geometries and 32 textures** after 4, 8 and 12 city changes. The original study also made one live request to both Open-Meteo endpoints, with Tokyo fourth in the batch.

**The other cities.** After the height and credit changes, I compared lossless Chrome captures of New York, London and Paris with `ca5b97c` at noon and night. The comparison covers the top 1,440 × 780 pixels of each 1,440 × 900 image, above the city controls. Each scene had at least one exact match in three independent captures per build. A fixed wait can sample different frames of temporal antialiasing. With the same animation frames held on both builds (125–128 after the first frame marker), all 24 pairs matched pixel for pixel.

**Speed.** Headed Chrome on an Apple M5, ANGLE Metal, production preview, moving camera, device scale 1, 16 December. Each figure is the median time for one frame, with the GPU waited for, over five to seven seconds after warm-up.

| Tokyo | Median ms | p90 ms | Frames a second |
| --- | ---: | ---: | ---: |
| Noon | 13.0 | 13.2 | 77 |
| Night | 12.8 | 12.9 | 78 |
| Rain | 12.3 | 12.5 | 81 |
| Night rain | 13.3 | 13.5 | 75 |
| Lite, night rain | 7.3 | 7.7 | 137 |
| Studio noon | 3.0 | 3.5 | 333 |
| Studio night | 3.9 | 4.4 | 256 |

At noon the script timed `ca5b97c` first. London and Paris were slightly slower on the current build, so I repeated each twice in alternating order, starting with the current build. The table lists the first run followed by any repeats. In the repeats London was 0.5 ms slower once and tied once. Paris was 0.1 ms slower both times.

| City | This build, ms | `ca5b97c`, ms |
| --- | ---: | ---: |
| New York | 13.1 | 14.0 |
| London | 13.8, 14.3, 13.8 | 13.5, 13.8, 13.8 |
| Paris | 16.6, 16.2, 16.6 | 16.2, 16.1, 16.5 |

Full and studio drew at 1920 × 1080, lite at 1686 × 948. The first photographic frame came 0.74 to 0.84 s after navigation on localhost, which leaves out the network. The 30 and 60 fps targets are met on this machine. **No mid-range laptop and no physical phone has been tested.** The photographic view loads six model files for the selected city. The studio loads the other models after the first is ready. The production JavaScript is 1,496 kB, 437 kB gzip, and Vite warns about its size.

## Reproduce

Run from the repository root. The production files are included. The optional model rebuild needs Python with DuckDB (tested with 2.0.1), HTTPFS, spatial and network access to the pinned public release. Run both extracts before matching heights. Rerun `plateau.py` whenever you refresh either extract because context heights follow the order of the building records. The context build also reads the detailed water and street extracts to write the road paths. `python3 scripts/models/fetch.py --city tokyo --streets` fetches only the roads and railways, and `node scripts/models/streets.mjs` updates only the streets in tokyo-context.json. The expressway and railway control points in sumida.js were sampled by hand from the same extract, so a rebuild does not move them. plateau.py downloads 270 MB once, into data/models/plateau/.

```sh
npm ci --include=dev
python3 -m venv /tmp/schwe-maps
. /tmp/schwe-maps/bin/activate
python3 -m pip install duckdb==2.0.1
npm run models:fetch -- --city tokyo --release 2026-10-21.0
python3 scripts/models/context.py --city tokyo
python3 scripts/models/plateau.py
npm run models -- --city tokyo
python3 scripts/models/cover.py --city tokyo
node scripts/models/cover.mjs --city tokyo
node --max-old-space-size=8000 scripts/models/context.mjs --city tokyo
```

Use Node 22 and an installed Chrome. Start the last two commands in separate terminals.

```sh
npm test
npm run build
npm run dev -- --port 5186 --strictPort
npm run preview -- --port 5188 --strictPort
```

For the comparison server, in a separate terminal use a temporary copy of the original revision. The second URL in each shell script is optional.

```sh
base=$(mktemp -d)
git archive ca5b97c | tar -x -C "$base"
cd "$base"
npm ci --include=dev
npm run build
npm run preview -- --port 5187 --strictPort
```

An isolated rebuild with fresh Overture extracts and 15 cached PLATEAU ward files reproduced the GLB, three PNGs and context binary byte for byte. Parallel reads of the transport data returned segments in different orders, affecting the joins. The query now orders by source file and row. After refreshing the transport extract and rebuilding, all 231 road paths and all other JSON fields matched. The list order differs from the shipped file, which can change illustrative lamp colours, cars and street trees seeded by road index. The shipped model files were left intact.

The browser tools resolve Playwright externally. Run the timed suite after the other captures finish.

```sh
npm install --prefix /tmp/schwe-browser playwright@1.66.0
export NODE_PATH=/tmp/schwe-browser/node_modules CHROME_CHANNEL=chrome
node scripts/smoke.mjs http://localhost:5186/
node scripts/smoke.mjs http://localhost:5188/
sh scripts/tokyo-review.sh http://localhost:5188/ http://localhost:5187/
node scripts/tokyo-gallery.mjs --download
sh scripts/tokyo-bench.sh http://localhost:5188/ http://localhost:5187/
```

Open `review/tokyo/index.html` locally. The downloader restores missing reference thumbnails from Wikimedia Commons. The gallery uses the study captures preserved here and any additional local iterations. Captures named noon-b to noon-steel, night-quay and overcast-revision show the first version of the model. To try another lens on the current geometry use the development server, for example `/?cam=57,2.5,1800,31.5,329,143,89,35&still#tokyo`.

The gallery shows fixed JST conditions for 22 November 2026. Sunrise is 06:25 (21:25 UTC the previous day, solar altitude about 0°), clear noon 12:00 (+33.65°), late sun 15:55 (+5.68°), blue hour 16:53 (−4.61°), night and night rain 20:00, heavy cloud 11:00, rain 13:00, fog and snow 12:00. The other tower colours use 23 and 24 November. The weather is synthetic for repeatability. Cloud sampling, temporal accumulation and rain can vary by frame. The paired images are under `final/`, comparison images under `before/` and `after/` and raw measurements under `bench/` within the review directory.
