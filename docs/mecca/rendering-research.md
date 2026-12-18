# Mecca from the north

17 December 2026 · [References, dimensions and data](reference.md) · [Local gallery](../../review/mecca/index.html) · [Data licences](../assets.md)

![The valley at golden hour](shots/golden.jpg)

No person is drawn anywhere in this city, in any mode, weather or level of detail: no figures, crowds, silhouettes,
particles or dots that stand for them, and nothing moving round the Kaaba. The court is open marble.

## The frames

| | | |
| --- | --- | --- |
| ![Sunrise](shots/sunrise.jpg) | ![Noon](shots/noon.jpg) | ![Golden hour](shots/golden.jpg) |
| ![Twilight](shots/twilight.jpg) | ![Night](shots/night.jpg) | ![Night rain](shots/night-rain.jpg) |
| ![Overcast](shots/overcast.jpg) | ![Rain](shots/rain.jpg) | ![Fog](shots/fog.jpg) |
| ![Phone, noon](shots/noon-phone.jpg) | ![Phone, golden hour](shots/golden-phone.jpg) | ![Phone, night](shots/night-phone.jpg) |
| ![Studio, noon](shots/noon-studio.jpg) | ![Studio, night](shots/night-studio.jpg) | ![The court at night](shots/close-night-court.jpg) |
| ![The court at noon](shots/close-noon-court.jpg) | ![The clock at noon, 12:16](shots/close-noon-clock.jpg) | ![The clock at night](shots/close-night-clock.jpg) |

Times are Mecca's on 17 December 2026 (summer frames 21 June), with the weather fixtures of scripts/shots.mjs; the
readout's 9 °C is the fixture's, not Mecca's. Blue hour (twilight, 18:02) is the strongest state: the ridges still
read against the sky while the court, the lanterns and the clock are lit. The weakest are sunrise and sunset, which go
pale and pink in the denser aerosol, and the morning frame, where the low eastern sun brightens the haze on the left.

## Looking for the picture

The Kaaba is 14 m tall and the clock tower 601 m, 485 m apart. A picture of Mecca has to keep the Kaaba readable,
show the mosque as a building rather than a white floor, let the tower stand whole without taking the frame, and
place all three in the valley. More than thirty viewpoints were rendered from the real geometry, each at noon,
golden hour and night: [first bearings](shots/studies/studies-wide.jpg), [noon refinements](shots/studies/refinements.jpg),
[the third round](shots/studies/third.jpg) and [portrait](shots/studies/third-phone.jpg) (the local gallery has every frame).

| Family | From | What happened |
| --- | --- | --- |
| A | North, 166 m up, 470 m out, 52° | The valley at last: ridges layered behind the towers, the court and the Kaaba below. The crescent is cut. |
| B | North-north-east, low, close, 72° | The court large and the galleries legible. The podium hotels hide the mountains. |
| C | North-east, 465 m up, 1.4 km out, looking south-west | The whole precinct among the city and the ridges. The Kaaba is too small to read. |
| D | North, 2.2 km out, 17° | The compressed telephoto: the tower against the ridges, the mosque flattened into a strip, the Kaaba lost. |
| E, F, G, H | Close obliques from the north-west, north and north-east | Strong arcades and minarets. F, 30 m up over the north gallery, makes the Kaaba large, but half the frame is hotel wall and no ridge shows. |
| J–Y | Noon refinements of B and E | Adopted first: a 72° lens 330 m out at 90 m. It made a recognisable picture but a third of it was roof. |
| **Third round** | **North, 190 m up, 620 m out, 59°** | **Back to A's height and distance. The whole tower to the crescent, the court and the Kaaba above the readout, the ridges over the hotels.** |

The view from the north looks a little east of south, along the axis from the King Abdullah gate to the clock. It is
how the Saudi Press Agency and the hotels' own photographs show the city, and it keeps the geography honest: Jabal
Omar on the right, the ridges beyond Ajyad behind the tower, Abu Qubais's flank on the left. Looking south means the
sun stands behind the tower at noon. That is how the city looks from there, so the hotels' shaded faces are lit by
what the valley reflects (see below) rather than by moving the sun or the camera.

The first adopted view was replaced because its foreground was the roof of the north hall and the podium hotels
hid every ridge. Raising the eye above about 160 m opens the ridges over the hotels; the lens was then widened from
50° to 59° and the aim raised to 178 m, so the crescent's tip sits 14% below the top edge at every window from 1.45:1
to 2.7:1, with the camera's drift included. At 54° it sat at 8%, which was right for a desktop but put the crescent
under the credit line on a 540 × 320 phone held sideways.

In portrait the same view makes the court a strip. The tall view comes in to 370 m, turns to 177° and opens the
lens to 84° vertical: the court and Kaaba fill the lower half, the tower stands whole above them, two minarets frame
the left edge, and the ridge shows behind the western hotels. The crescent stays 17% below the top edge, clear of
the row of cities on a 320 × 568 phone (the browser check caught 13% overlapping it). [Portrait studies](shots/studies/third-phone.jpg).

| View | Aim in metres east, up, north | Bearing | Elevation | Range | Vertical field |
| --- | --- | --- | --- | --- | --- |
| Photograph, wide | −25, 178, −20 | 168° | 1° | 620 m | 59° |
| Photograph, tall | 0, 140, −20 | 177° | 2° | 370 m | 84° |
| Studio, wide | −65, 228, −140 | 157° | 19° | 8,000 m | 7.35° |
| Studio, tall | −45, 172, −145 | 202° | 24° | 8,300 m | 8.1° |

A test projects the Kaaba, the clock and the crescent at 117 aspect ratios between 0.38 and 2.7 and at the four
extremes of the drift, and the browser check confirms that no control or credit covers them at 18 window sizes.

## The landmarks

All are drawn in code, in both the photograph and the studio, with their mapped solids removed from the GLB
(scripts/models/mecca.mjs). Dimensions and sources are in the [register](reference.md).

- **The Kaaba** (precinct.js `kaaba`): marble base, Kiswah, the gold band with its rules, the door and its frame on the
  north-east wall, the roof's parapet and spout, the Hijr's semicircle open at both ends, and the Maqam. The cloth
  takes its own shading: very rough, a faint weave, and a tenth of the direct light's share, so it stays dark under
  noon sun and under floodlight. No lettering is drawn.
- **The mosque**: the court ring from the map; the Ottoman arcade with a dome over each bay; two storeys of Saudi
  galleries with arches, piers, gold capitals and lamps; the outer halls of the King Fahd, Masa'a and King Abdullah
  expansions at their own roof heights; six roof domes on ribbed drums; light-wells with louvres; the gates; 13
  minarets at their mapped points, 89 m and 139 m, each with four balconies, ribbed galleries, a green lantern, a dome,
  a spire and a crescent. Contact shadows round the Kaaba and the Hijr are analytic, in the court's shader.
- **Abraj Al Bait**: the stepped podium, the six hotels on their mapped axes with stone fins, gilt rules and stepped
  penthouses; the clock tower's shaft, corbel, ribbed drum, the four faces (43 m and 37 m), the blank gilt tympana, the
  crown, the green lantern, ten gilt ribs to the spire and the crescent. The dial is a shader on one box per face: bar
  markers, two hands driven by `cityClock.mecca.uHour`, a gold rosette border, cream by day and green-lit at night.

Everything repeated is instanced: the precinct and the tower are one merged workshop (architecture.js) of boxes,
arches, domes, shafts and the crescent, built once at load.

## Materials

- **Marble** (mecca.js `marble`): the court in 1.2 × 0.8 m slabs on the Kaaba's own axis, with grout, two scales of
  grain and a per-slab tone, filtered away with distance so it never shimmers. Roughness 0.38 dry, 0.095 wet. The broad
  forecourts take 7 m modules. Albedo stays below 0.71 so that noon sun keeps texture under ACES.
- **The surrounding city** (`valleyWall`): limestone and concrete from ochre to grey per building, vertical ribs every
  third bay, a parapet course, and tinted glass in deep frames. Roofs are dusty concrete. It is not the grid of
  New York's or Tokyo's facades: the rhythm is the Meccan hotels' stacked balconies and fins.
- **Hotel bays** (abraj.js `hotelBays`): every mapped building within 930 m (620 m in lite) whose walls rise more than 40 m gets ribs, cornices
  and string courses along their real walls, stopped at the true foundation on sloping ground.
- **Rock** (`palLand`): slopes and high ground turn from sand to banded rock, charcoal to muted ochre, whose strata
  follow the relief with a perturbed normal. No mountain is invented: every ridge is the surface model's.
- **Grade**: ACES, exposure 1.13 (day 1.11), saturation 1.01, contrast 1.04, a slight warm balance, and a denser
  aerosol (`air`) than the coastal cities, so that the far ridges pale out without turning orange.

## Light

The sun is SunCalc's for Mecca at the moment; the sky, tables and environment are redrawn only when it or the weather
moves, the shadow map only when the sun moves.

- **The valley's reflection.** Every city's sky cube takes a ground below the horizon of albedo 0.12. Mecca's floor
  is marble, limestone podiums and sand: it takes 0.27/0.23/0.18. The shaded faces of the hotels, which this view
  always sees at noon, lift from near-black to warm grey. The other cities' looks are unchanged.
- **Night.** The court is lit by its floodlights and glows (an emissive term, brighter towards the galleries,
  that dims a little when wet); the Kaaba stays dark in it. The arcades are lit from their own lamps under every arch and
  along the balustrade. Minaret lanterns are green; the clock face is green with white markers and the crown gilt.
  Hotel windows are warm, sparse and per-room (nightKit), roads amber, and the valley's lamps scatter into the air
  (`skyglow` 1.9/2.7/4.6) so the ridges stand dark against a lit sky.
- **Bloom** is the shared pipeline's, unchanged; nothing in Mecca is pushed above it to make a glow.

## Weather

Mecca reads the sixth location of the one Open-Meteo request. Rain darkens and polishes the marble (roughness to
0.095), adds the shared rain near the lens, and after an observed shower the sheen decays over about three minutes
rather than vanishing; no history is inferred on arrival or during a failure. Visibility drives the aerosol, so a
hazy reading softens the ridges; no dust is drawn. Fog and overcast use the shared deck. Failure shows clear skies
and "weather unavailable".

## Motion

The camera's drift (±1.65° bearing, ±0.18° elevation), the clouds, the rain and the clock's hands. No vehicles: many of the
roads round the mosque run in tunnels, and traffic would add noise to a picture that should be still.

## The studio

`?real=0` draws the same precinct and tower in plaster on the relief, from 8 km with a long lens, as the other
cities. The tower's silhouette, the minarets, the court and the ridges read in white. The dial is mostly plaster with
a trace of its markings; the hands still turn.

## Performance

Measured on 17 December 2026 with `scripts/mecca-bench.sh` against the production build, in headed Chrome on an
Apple M5 (ANGLE Metal, hardware, not software rendering), 5 s per view after 3 s of warm-up. Milliseconds per frame:

| View | Median | 90th | 99th | Draw calls | Triangles | Canvas |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Noon | 8.4 | 8.8 | 9.0 | 46 | 1,219,419 | 1920 × 1080 |
| Night | 8.0 | 8.5 | 8.8 | 46 | 1,219,419 | 1920 × 1080 |
| Rain | 9.1 | 9.4 | 9.5 | 47 | 1,219,419 | 1920 × 1080 |
| Night rain | 9.1 | 9.4 | 9.6 | 47 | 1,219,419 | 1920 × 1080 |
| Lite, noon | 5.4 | 5.9 | 6.2 | 45 | 845,093 | 1686 × 948 |
| Lite, night | 5.2 | 5.8 | 6.0 | 45 | 845,093 | 1686 × 948 |
| Lite, rain | 5.2 | 5.8 | 6.1 | 46 | 845,093 | 1686 × 948 |
| Lite, night rain | 5.5 | 6.2 | 6.5 | 46 | 845,093 | 1686 × 948 |
| Studio, noon | 2.6 | 3.1 | 3.5 | 30 | 607,059 | 1920 × 1080 |
| Studio, night | 3.0 | 3.6 | 4.0 | 30 | 607,059 | 1920 × 1080 |

On the same machine the other photographs take 12.7–21.2 ms (New York 12.9, London 15.0, Paris 18.2, Tokyo 16.1,
Sydney 18.5 at noon). Mecca is cheaper because the precinct and the tower are one instanced set and the surroundings
are a relief texture with few boxes. Against the build before Mecca, the five other cities' medians moved by
−0.5 to +0.6 ms at noon and night, within run-to-run noise. Their captures before and after differ only by
anti-aliasing jitter and moving traffic and rain. Mecca's changes to shared code are gated on the city.

Loading: six requests, 3.86 MB (mecca.glb 1.74 MB, ground 1.17 MB, context 0.94 MB, cover and boxes 12 kB), first
frame about 0.6 s after the request on a local server. The studio loads all six models, 21.8 MB. After 6, 12 and 18
city switches the browser check finds 49 geometries and 32 textures in Mecca each time. The shadow map is drawn only
when the sun moves; the sky's tables and environment only when the sun or the weather moves.

Not measured: any mid-range laptop, any phone, any GPU other than the M5. The 30 fps and 60 fps targets are therefore
not verified on the devices they are written for.

## Reproducing

    npm run models:fetch -- --city mecca    # Overture extract
    python3 scripts/models/cover.py --city mecca && python3 scripts/models/context.py --city mecca
    python3 scripts/models/mecca.py         # downloads and checks the DEM tile; relief and residual heights
    npm run models -- --city mecca && node scripts/models/cover.mjs --city mecca && node scripts/models/context.mjs --city mecca
    sh scripts/mecca-rebuild.sh             # all of the above in a temporary directory, compared byte for byte

    sh scripts/mecca-studies.sh http://localhost:5173/   # the viewpoint studies
    sh scripts/mecca-review.sh http://localhost:5173/    # final captures, close-ups, regressions, gallery
    sh scripts/mecca-bench.sh http://localhost:4311/ [baseline URL]   # headed Chrome, production build

The scripts need Playwright on `NODE_PATH` and, on a Mac, `CHROME_CHANNEL=chrome`.

## What is approximate

- 73.5% of the model's solids stand at a median height; 26% at a DSM residual. See the [register](reference.md#building-heights).
- The valley floor near the court is a datum, not a measurement; tunnel portals and retaining walls are absent.
- The mosque's galleries are a faithful plan with repeated, simplified bays, not a survey of each bay. The roofs'
  light-wells and services are regular, not mapped.
- The hotels other than Abraj Al Bait are mapped outlines with a shared facade language, not individual buildings.
- Inscriptions are omitted, not approximated.
- Frame times are from one Apple M5. No mid-range laptop or phone was measured.
