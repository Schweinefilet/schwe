# London: light, shadow and shading

The brief for making the photographic London (`src/city/real/`) read as a photograph through its light alone.
Written 2026-12-23, after New York's turn ([its brief](../new-york/lighting-goal.md), [what was found](../new-york/lighting.md)),
from captures of London in ten conditions and a reading of the renderer. Line numbers are from the working tree of that
day: commit `e3ed0a1` plus New York's lighting changes, which were not yet committed.

## 1. The target

Someone who knows London sees the page and takes it for a photograph from a helicopter over Westminster. After dark it
holds up beside a current game (Cyberpunk 2077, GTA VI): deep blue shadow against warm stone, glow round real sources,
a river that carries the light. One thing that looks slightly wrong breaks it.

Each time of day should be recognisable from its light with the interface hidden.

## 2. Scope

In scope: sun, sky and ambient light, bounce, shadows, occlusion, how materials respond to light, glass, the river,
haze as it affects light, the colour and brightness of the sky and clouds, night lighting, exposure, grade and tone
curve. Desktop and the lite (phone) version.

Fixed:

- Camera, framing, drift, geometry (buildings, landmarks, trees, boats), map data, the interface and its layout.
- The plaster studio (`?real=0`) and the other five cities, New York included. They must look the same afterwards.
- The rules in CLAUDE.md, above all: no invented data, no AI-generated images, one weather reading, no hard cuts, no
  per-frame React state, phones get a lighter version and never a broken one, credits stay on screen.
- The existing dependencies. No post-processing library.

Procedural facade colour and window patterns may change where they stop the light from reading. Shapes may not.
If something out of scope is what holds the picture back, write it in the final report and carry on.

## 3. How London differs from New York

New York's fixes are leads here, not a recipe. Its code assumes things that are false in London.

| | New York | London |
| --- | --- | --- |
| Distance to the aim point | 13.9 km | 1.51 km |
| A pixel there, at 1080p | 1.8 m | 0.46 m; about 0.2 m in the foreground |
| Sky in frame | None | The top third, with clouds and the horizon |
| What the eye rests on | Massing and towers | Carved stone, roofs, chimneys, trees, the Eye |
| Street plan | A grid on one axis | No grid |

**Where the sun stands.** The desktop lens points to 45 degrees. On 22 November:

| Shot (UTC) | Altitude | Azimuth | Against the lens |
| --- | --- | --- | --- |
| Sunrise, 07:35 | 0.3 | 123 | From the right, just out of frame |
| Overcast, 10:30 | 16.4 | 161 | Hidden |
| Noon, 12:00 | 18.3 | 183 | Behind, over the right shoulder |
| Golden hour, 15:10 | 5.8 | 227 | Straight behind the lens |
| Twilight, 16:25 | -3.4 | 242 | Behind; the glow is at the viewer's back |

So golden hour in November is lit from the front. Shadows fall away from the lens and mostly hide behind what casts
them. Long side shadows would be false, and the drama has to come from the shadow line climbing the foreground, cool
air between warm layers, and warm stone against a blue eastern sky. In June the evening sun comes from the left
(19:30 UTC: 5.8 degrees up at 301) and does cast across the picture. Just after a June sunrise the sun itself is near
or in the frame (04:10 UTC: 2.7 degrees up at 54). Check these dates too.

## 4. What is wrong now

### Seen in the captures (1920 x 1080, `?lite=0`)

Tones are display luma from 0 to 1 at percentiles 1, 10, 50, 90 and 99 over image rows 400 to 850: the city without the
sky or the interface's darkest gradients.

| Condition | Tones | What it looks like |
| --- | --- | --- |
| Noon | `.05 .13 .37 .66 .87` | The best of the ten. Hard cut-out edges on the Palace, shaded walls dull and grey-brown, no light thrown from sunlit ground or water onto walls. Sky near white down to the horizon. |
| Golden hour | `.13 .28 .52 .77 .89` | Evenly yellow stone under a pink-mauve haze. Little separates near from far. Several City towers are plain cream sheets. |
| Sunrise | `.17 .26 .52 .72 .78` | A pink wash over everything beyond the river. Glass towers look like frosted plastic. Roofs are violet. The low sun from the right shapes nothing. |
| Twilight | `.07 .10 .21 .43 .83` | The river and the whole city are purple. |
| Night | `.03 .04 .09 .40 .85` | Unlit buildings are black cut-outs with window grids. Lamps are dots that light nothing. |
| Late night | `.04 .05 .10 .39 .75` | Nearly the same picture as the evening. The Palace is as bright as before. |
| Overcast | `.10 .19 .38 .54 .69` | Good air. The nearer blocks and trees stay dark and hard for so soft a light. |
| Rain | `.07 .15 .29 .48 .70` | Does not look wet: no sheen on roofs or streets, stone as warm as in sun. |
| Snow | `.08 .17 .32 .46 .62` | Roofs are grey rather than bright, and darker overall than overcast. |
| Fog | `.18 .24 .35 .66 .74` | Good layers of distance. The nearest rows are too contrasty for a 650 m visibility. |

Also seen:

- **The river** by day is a mix of rust-brown and slate-blue specks, like confetti, not brown water with sky on it.
- **City towers at golden hour,** near pixels (300, 320) and (1527, 330): whole faces of one flat cream.
- **The Palace at night:** the applied piers and pinnacles glow as flat strips brighter than the wall behind them, so the
  floodlight does not read as coming from below. The roofs between are lit as evenly as the walls.
- **Westminster Abbey at night:** the nave is floodlit and its two western towers are black.
- **County Hall at night,** near (1060, 590): pale vertical strips with a dark wall between them.
- **The Eye:** its reflection is a detached white scribble. At 20:00 the rim is white and the spokes are red.
- **Blue specks:** hundreds of tiny saturated blue windows across the night city.
- **Phone at noon:** the river is a clean slate-blue, unlike the desktop's. Find out why; it is a useful clue.

### Found in the code

Facts, with places to start.

1. **Atmosphere wavelengths are shown as red, green and blue.** Only New York converts them (`RealCity.jsx:168`). This
   was the confirmed cause of New York's purple twilight.
2. **The visible sky is painted, not computed.** `skylineAir` (`horizon.js`) mixes hand-picked colours by the sun's
   altitude and lays them over the far city from 3.7 km. The atmosphere that lights the walls does not produce them, so
   sky and light can disagree. Its twilight tint is `vec3(0.23, 0.41, 0.88)`. Paris, Tokyo, Sydney and Mecca share it.
3. **One shadow texel covers three pixels.** `fitShadow` (`RealCity.jsx:295`) spreads one 4096 map over the 4.8 x 3 km
   plinth: about 1.3 m a texel across, against 0.46 m a pixel. Bias is 1.5 m at noon and 2.4 m at golden hour, more
   than a parapet or a pinnacle's thickness. Nothing beyond the plinth casts a mapped shadow.
4. **The details have a separate light.** The Palace's stonework, roofs, chimneys, Eye, bridges, boats and lamps are
   instances drawn by `architecture.js`, and the trees by `detail.js`. They do not use the buildings' shader. They get
   three's plain shadow, no baked occlusion and their own tint on sky light (`architecture.js:130`). A fix in
   `materials.js` alone would light a wall and its own piers differently. `precinct.js:128` finds that tint by its exact
   text and replaces it, so editing the line breaks Mecca without an error.
5. **Occlusion darkens sunlight and lamps.** The baked occlusion takes up to 35% off direct light (`plaster.js:146`),
   and GTAO at 0.68 multiplies the finished pixel, windows and floodlights included (`RealCity.jsx:371`,
   `pipeline.js:161`). London needs contact shade at this distance; it should fall on indirect light only.
6. **Hand-set multipliers stand in for light:** facade shade at random from 0.54 to 1.28 (`materials.js:260`), glass
   albedo up to 1.65 (`:268`), sky reflection up to 2.1 applied twice (`:389` and `:506`), a height-based `bounce` and a
   blue tint (`:505`). They break energy conservation and probably cover for missing terms.
7. **Nothing bounces.** There is no light from sunlit ground, river or walls. The ground's colour in the sky cube is
   grey (`look.js`).
8. **Shadows on the surroundings** reach 64 m in eight steps (`materials.js:774`), and heights are cut at 30 m. At
   golden hour a 20 m terrace casts about 200 m.
9. **By day 60% of the exposure follows the frame's own mean** (`RealCity.jsx:351`), on top of an extra lift under cloud.
   A third of London's frame is sky, so the sky sets the city's brightness.
10. **Two functions choose the Eye's colour** and do not agree: `ldEyeColour` (`src/city/london.js`) and `rimLight`
    (`src/city/real/london.js`).

### What New York's code assumes

In `newYorkLight.js`. Check each before reusing it:

- **Position.** It works in world metres and New York stands at the floor's origin. London does not (`city.offset`).
- **Shadow maps.** `fitPlinth` fits the whole plinth, which leaves London at the same coarse texel. London needs a map
  fitted to what the lens sees nearby. `viewPoints` reaches 27 km when the frame includes the horizon, as London's does.
- **The light volume.** Its cells are 21 m wide, about 46 pixels at the aim point, and it offsets its reads by 9 m. That
  suits streets seen from afar, not courts, buttresses and roof valleys seen close.
- **Wall directions.** The bounce assumes walls face four ways along Manhattan's axis.
- **Exposure.** `METER` and `printStops` were set by eye for a frame with no sky.
- **Glass below the horizon.** New York's lens is 2.1 km up and looks down on every tower. London's is 180 m up, below
  the tops of the City's tallest, so some panes mirror the sky and others the ground. Work out which.

The sun and sky balance, the wavelength conversion, the low sun, the sun's glow removed from shadows and the
non-negative bounce formula are physics and should carry over. Confirm them with measurements all the same.

### Suspected, not checked

The black Abbey towers may stand just outside the landmark's box in `src/city/london.js`. The river's specks may be the
wave normal, the reflection's noise or both. The golden sheets may be the sun mirrored in flat glass, as in New York.
Isolate the cause before changing a number.

## 5. How to work

**Fix causes in this order,** because each step changes what the next one should be:

1. Reference photographs and measurements.
2. The balance of sun, sky and bounce in linear light, with the grade off. The visible sky must agree with it.
3. Shadows, first in the foreground, then on the far city.
4. Occlusion and light between buildings.
5. Material response: limestone, brick, slate, lead, glass, foliage, then the river.
6. Haze and weather.
7. Night and twilight.
8. Exposure, tone curve and grade, last and lightly.

A grade that hides a lighting fault is not a fix. When a physical term goes in, remove the multiplier it replaces.

**One light for everything.** Buildings, instanced details, trees, ground and surroundings must take the same sun,
shadow, sky and bounce. Test it where a pier meets its wall and where a tree meets the embankment.

**Sharing code.** Take what is common out of `newYorkLight.js` into a shared module with settings for each city, and do
not copy it. New York must stay identical to the pixel. A shared fix that would improve Paris, Tokyo, Sydney or Mecca
goes in the report as a recommendation.

**References.** `docs/london/reference/` is not on this machine. Download the photographs listed in
[reference.md](reference.md) from their Commons pages, a few seconds apart because the API returns 429 otherwise. Most
were chosen for an older, higher camera. Add matches for this one: Westminster from the air in clear light, at dusk and
at night with the Palace floodlit, plus sunrise, snow and fog. Credit them in the same table. Never ship them.

**One change at a time.** Capture before and after, open both at full size, crop to 100%, and say what is better and
what is worse. Keep it only if it is better beside the photograph. Record rejected attempts and why.

**Debug views.** Extend the dev-only `?view=` to London, details and trees included. It must not work in a build.

**Techniques worth considering.** Options, not a checklist:

- Two or three cascades fitted to the view, redrawn only when the sun or the city changes. Allow for the camera's drift.
- A penumbra that widens with distance, and a short screen-space trace for contact where a texel is too coarse.
- Indirect light in its own target, so GTAO touches only that.
- Light through leaves, with a darker, cooler underside to each crown.
- Floodlights as sources: position, direction and falloff from the foot of the wall, blocked by what projects.
- For the river: silt-brown body colour under a Fresnel reflection, with filtered wave slopes.

**What New York already tried and removed** is listed in [its study](../new-york/lighting.md#tried-and-removed). Read it
before repeating: panes tilted too far, blinds drawn bay by bay, evenly spaced lamp pools, night bloom at 0.085.

## 6. What each condition must show

- **Noon:** low winter sun from the south. Carved stone with crisp small shadows, blue and readable inside. Slate and
  lead with a sheen where they face the sky. A river that is brown where the lens looks into it and pale where it
  mirrors the sky.
- **Golden hour:** warm limestone facing the lens, foreground roofs sinking into cool shadow, the City catching the last
  light with scattered glints and no sheets, a cooler blue sky behind it.
- **Sunrise:** light raking from the right, bright right-hand edges and cool faces toward the lens, mist that is brighter
  toward the sun, a glitter path on the water where the geometry allows it. Clearly different from golden hour.
- **Twilight:** deep blue ambient. The western glow is behind the viewer, so it belongs in glass that faces the lens and
  not in the sky ahead. Windows and floodlights balanced against the sky. No purple.
- **Night:** floodlight that climbs the Palace and fades. Lamps that pool on embankments and bridges. Unlit roofs and
  walls faintly visible against the glow. Long broken reflections joined to their sources.
- **Late night:** fewer windows, streets still lit, cooler and quieter than the evening. If floodlights stay on, say what
  that is based on; do not invent a schedule.
- **Overcast:** soft and directionless, with form from occlusion in courts, under trees and between buttresses.
- **Rain:** dark wet slate and roads that reflect the sky, cooler stone, contrast falling with distance.
- **Snow and fog:** bright roofs against darker walls in snow. In fog, layers that fade one after another from the
  foreground on. Visibility still follows the reading.
- **Phone:** the same light with fewer samples. The portrait frame points to 39 degrees and is checked by itself.

## 7. Done means all of this

**Picture**

- [ ] For each condition in section 6, a side-by-side of before, after and reference has been opened and judged, with one
      sentence on what still differs.
- [ ] Tones for reference, before and after at noon and golden hour, with the interface and the sky masked.
- [ ] Sunlit-to-shaded ratios in linear light, and the blue-to-red ratio of the shade, at noon and golden hour, on the
      Palace's limestone, a brick or stucco wall and one glass tower. Compare the same material in sun and in shadow.
      Photographs are tone-mapped, so treat theirs as approximate.
- [ ] No clipped facades from sunrise to sunset, at least every 20 minutes, on 22 November and 21 June. The sun's own
      disc and its reflection on water may clip.
- [ ] At 100% crop shadows meet their buildings, piers and trees, with no acne, no gaps, no visible change between shadow
      maps and no edge at the plinth's boundary.
- [ ] No crawling, flicker or ghosting over 10 seconds of drift, day and night. Watch the Eye's spokes, the pinnacles and
      the river. Give the share of pixels that pop, before and after.
- [ ] Changes of sun and weather still ease in, and shadows do not pop as the sun moves.

**Engineering**

- [ ] `npm test` and `npm run build` pass. New tests cover the new calculations. The baseline is 68 passing.
- [ ] `scripts/smoke.mjs` passes against the dev server, including GPU resource counts after repeated city changes.
- [ ] New York, Paris, Tokyo, Sydney, Mecca and the plaster studio match their baseline captures. Two baseline runs define
      the noise.
- [ ] Full quality at 1920 x 1080 on this M5, plugged in and cool: median at most 15 ms at noon, golden hour, night and
      rain. Earlier work recorded 13.1 ms at noon ([river study](../river-views.md)). Lite: at most 10% slower than its
      baseline.
- [ ] Performance is measured in alternating before and after pairs with nothing else running on the GPU.
- [ ] If the 15 ms limit costs a clearly better picture, meet the limit and report the alternative with its cost.

**Record**

- [ ] `docs/london/lighting.md`: causes found, changes kept, attempts rejected, measurements, remaining limits.
- [ ] A dated entry in `DECISIONS.md`, and CLAUDE.md updated where it is no longer true.
- [ ] A local gallery at `review/london-light/index.html`. It holds the photographs, so it is never published.

## 8. Practical notes

- **Baseline.** Copy the starting tree to a temporary directory before the first change. If New York's work is still
  uncommitted, `git archive HEAD` misses it, including the untracked `newYorkLight.js`: copy the working tree instead.
- **Power.** On 23 December, on battery, New York at noon took 22.8 ms where it had measured 13.2 before, and London was
  slow too. The battery is the likely cause, not a confirmed one. Time New York's noon first: if it is far from 13 ms,
  the timings do not count.
- **Resolution.** The site lowers its own resolution on a slow machine. Check the canvas is 1920 x 1080 before comparing.
- Playwright is not in the project. Set `NODE_PATH=/Users/keith/.npm/_npx/e41f203b7505f1fb/node_modules` and
  `CHROME_CHANNEL=chrome`. If that cache is gone, install Playwright in a temporary directory.
- Headless Chrome here renders on the M5's GPU through Metal, so its frame times are real. Check the renderer string.
- Capture with `scripts/shots.mjs --city london --settle 2500`, up to three processes at once. Sunrise, twilight,
  late-night, snow and fog run only when named in `--only`. For the phone use `--size 390x844 --query lite`.
- Run `scripts/bench.mjs` alone. Put timeouts on both, and use your own port: 5173 may be the user's server.
- `?at=`, `?wx=`, `?cam=` and `?still` work on the dev server only. `window.__real` exposes the live scene there.
- Leave the untracked `AGENTS.md` alone. Do not commit, push or deploy.
