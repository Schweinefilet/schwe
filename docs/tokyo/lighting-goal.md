# Tokyo: light, shadow and shading

The brief for making the photographic Tokyo (`src/city/real/`) read as a photograph through its light alone.
Written 2026-12-24, after New York ([study](../new-york/lighting.md)), London ([study](../london/lighting.md)) and Paris
([brief](../paris/lighting-goal.md), [study](../paris/lighting.md)), from seventeen captures of Tokyo, the photographs in
[reference.md](reference.md) and a reading of the renderer. The code described is commit `2af84c9`.

## 1. The target

Someone who knows Tokyo sees the page and takes it for a photograph from a helicopter over Komagata. After dark it holds up
beside a current game (Cyberpunk 2077, GTA VI): Skytree as a real source of light, dark blue blocks cut by warm avenues, a
river that carries the bridges' colours, wet streets that shine. One thing that looks slightly wrong breaks it.

Each time of day should be recognisable from its light with the interface hidden.

## 2. Scope

In scope: sun, sky and ambient light, bounce, shadows, occlusion, how materials respond to light, the river, haze as it
affects light, the colour and brightness of sky and clouds, night lighting, exposure, grade and tone curve. Desktop and
the lite (phone) version.

Fixed:

- Camera, framing, drift, geometry (Skytree, the Asahi group, buildings, bridges, expressway, trees, boats, cars), map data, the
  interface and its layout.
- The plaster studio (`?real=0`) and the other five cities, New York, London and Paris included. They must look the same
  afterwards.
- When Skytree is lit, which of its three colours each night has, and its dimming after midnight. How the light looks may change.
- Where the lamps and cars are (`cityLights.js`). How bright, how large and how coloured each lamp looks may change.
- The rules in CLAUDE.md, above all: no invented data, no AI-generated images, no real brand on a sign, one weather reading, no
  hard cuts, no per-frame React state, phones get a lighter version and never a broken one, credits (PLATEAU included) stay on screen.
- The existing dependencies. No post-processing library.

Procedural colour and pattern on facades, roofs and foliage may change where they stop the light from reading. Shapes
may not. If something out of scope holds the picture back, write it in the final report and carry on.

## 3. How Tokyo differs from Paris

| | Paris | Tokyo |
| --- | --- | --- |
| Lens bearing, desktop and phone | 55, 39 | 57, 78 |
| Camera height | 260 m, phone 289 m | 222 m, phone 280 m |
| Vertical field | 22° | 31.5°, phone 42° |
| Sky in the frame | About a quarter, to 6° up | 42%, to 13° up (phone 17°) |
| The tower | 330 m, 1.36 km away, brown iron | 634 m, 2.08 km away, near-white steel |
| A pixel at the tower, 1080p | 0.5 m | 1.1 m |
| What the eye rests on | One tower over an even field | A tower, a river with two coloured bridges, a gold block, and thousands of small roofs |
| Buildings | Limestone and zinc of one height | 58,140 solids of every height and colour, many blank-walled |
| Night | Floodlit monuments | Points: about 46,000 back-street samples, the avenues, 120,000 samples of far districts, moving cars |

Coordinates are metres east (x) and south (z) of the model's centre. The camera stands at (-1179, 890). Skytree is at (698, -5), on bearing
64.5. Its tip is 11.2 degrees up. Most of its braces are 0.55 to 0.95 m wide, under a pixel. The horizon is at row 456 of 1080.

**Where the sun stands.**

| Shot (UTC) | Altitude | Azimuth | Against the lens |
| --- | --- | --- | --- |
| Sunrise, 22 Nov, 21 Nov 21:40 | 2.5 | 117 | From the right, out of frame |
| Overcast, 02:00 | 33.9 | 172 | Hidden |
| Noon, 03:00 | 33.7 | 189 | Behind, over the right shoulder |
| Golden hour, 06:55 | 5.7 | 240 | Straight behind the lens |
| Twilight, 07:53 | -4.6 | 249 | Behind; the glow is at the viewer's back |
| Summer sunrise, 20 Jun 19:50 | 3.8 | 64 | In the frame, touching Skytree |
| Summer evening, 21 Jun 09:30 | 4.7 | 296 | From the left, slightly behind |

- On 21 June the sun climbs behind Skytree and passes between its decks at about 04:57 local time (19:57 UTC on the 20th). It
  is the best light of the year here and today the most broken. Check 19:40 to 20:20 UTC every five minutes.
- Skytree's shadow is 950 m long at noon and falls just east of north, inside the frame. At golden hour it is 6.4 km long and runs
  away from the lens. At the November sunrise it points north-west for 14 km, across the river and the upper left of the frame. All
  three should be found in the picture.
- `scripts/shots.mjs` takes Tokyo's sunrise at 21:25, when the sun's centre is on the horizon. Move it to 21:40, and take the
  baseline with the same time. Add `late-night` (21 Nov 18:00 UTC, 03:00 local) and `june` (20 Jun 19:50 UTC).

## 4. What is wrong now

### Seen in the captures (1920 x 1080, `?lite=0`)

Tones are display luma from 0 to 1 at percentiles 1, 10, 50, 90 and 99 over image rows 540 to 930, below the horizon and
above the city buttons.

| Condition | Tones | What it looks like |
| --- | --- | --- |
| Noon | `.07 .15 .37 .62 .78` | The best of the set. Walls and roofs are flat grey with little sense of a sun, the foreground is heavy, the river is saturated blue. |
| Golden hour | `.12 .24 .58 .81 .90` | A cream veil over the whole city. Skytree is a nearly even cream shape without a shaded side. |
| Sunrise (21:40) | `.12 .23 .51 .75 .81` | Pink and mauve air. The sun from the right shows on a few walls only. |
| June sunrise | `.04 .13 .49 .89 .96` | See the first two items below. |
| Twilight | `.08 .11 .20 .43 .84` | Violet sky (107, 108, 160) and purple-brown streets. |
| Night | `.05 .07 .14 .41 .84` | Skytree glows and lights nothing. Streets and walls are warm grey, not dark blue. |
| Late night | `.05 .07 .12 .25 .78` | House roofs are black cut-outs over evenly glowing walls. Skytree is a black shape with violet specks. |
| Overcast | `.12 .21 .45 .64 .70` | Good distance. The river is blue under a grey sky. |
| Rain | `.09 .18 .37 .51 .64` | Roofs, roads and walls look dry. Nothing reflects. |
| Night rain | `.07 .09 .15 .35 .79` | The same dry streets under a mauve sky. It should be the most striking picture in the set. |
| Snow | `.11 .20 .41 .53 .65` | Most small roofs stay dark or coloured, and beyond the river the city is a dark band under a bright sky. |
| Fog | `.13 .20 .37 .71 .75` | The sky is darker and bluer at the top than at the horizon, with streaks. Skytree is dark to its tip at 2 km. |
| Phone, noon | `.06 .13 .33 .62 .76` | As the desktop, with a teal river. |
| Phone, night | `.06 .09 .19 .55 .88` | Lamps are large white dots, loudest on the avenue to the right of Skytree. |

Also seen:

- **June sunrise, blue stain:** the ground in Skytree's shadow is saturated violet and navy, from about (1190, 660) to (1480, 960),
  with a vertical edge on its left.
- **June sunrise, Skytree:** the tower between the lens and the sun is brighter than the sky, a pale yellow cut-out. It should be a dark
  lattice. Below row 456 it changes colour in a straight line, and that line crosses the sky too.
- **The river's** median is (40, 60, 77) near the lens and (61, 87, 104) beyond Azuma-bashi at noon, and (61, 78, 92) and (88, 108, 121)
  under cloud. Its blue is 1.4 to 1.9 times its red. In photographs 65, 80, 81 and 182 it is 1.0 to 1.4: grey-green, (104, 108, 106) in 182 and (56, 65, 67) in 81.
- **The two bridges at night** put one even patch of red and one of blue on the water, cut off at hard edges and full of speckle.
- **Lamps after dark** are white discs of nearly one size, over roofs and river as well as streets. Photographs 49 and 52 show most as
  points too small to have a shape, with the avenues as continuous warm ribbons, and dark blue buildings between.
- **The gold sphere** of the Asahi flame, near (623, 737), is an even yellow ball at night, with nothing lighting it.
- **The blocks round Skytree's foot** take no colour from it.
- **Some mid-size blocks look see-through at noon,** near (960, 665) and (1090, 830): a pale grid laid over a pale wall.

### Found in the code

Confirmed, unless marked otherwise. Places are given by name, because lines will move.

1. **The blue stain is the light shafts.** With `?fx=-shafts` it goes from 16,691 strongly blue pixels to none. `pipeline.js` takes
   the shaft's loss out of the finished colour. The near-city branch takes it from the beam and eases it in at the horizon.
2. **The straight line at the horizon is not the shafts.** It stays with them off: a step of about 5 of 255 at row 455, the horizon.
   Something in `skylineAir` (`horizon.js`) starts or stops at `ray.y = 0`; the glow and the disc round the sun are both tested against it. Not isolated.
3. **Wavelengths are shown as colours.** Only cities in `LIGHTS` (`cityLight.js`) convert them. This was the confirmed cause of
   purple twilight in New York, London and Paris.
4. **The visible sky is painted,** in the generic branch of `skylineAir` with Tokyo's own additions under `uOpenSky`: cirrus on a plane
   overhead (`openClouds`), a rose belt and a night haze. Its colours do not come from the atmosphere that lights the walls.
5. **Shadows are coarse.** `fitShadow` (`src/city/rig.js`) spreads one 4096 map over the 4.5 x 3.2 km plinth: 1.14 to 1.26 m a texel along
   its longer side. A near fit that reaches 2,400 m and 650 m up gives 0.65 to 0.68 m from the same map; one that stops at 160 m up gives 0.41 to 0.61.
   Houses here are about 8 m wide with gaps under a metre, so the difference shows.
6. **Skytree, bridges, expressway, rooftop plant, house roofs, boats and trees have a separate light,** in `architecture.js` and `detail.js`:
   no sky occlusion, no bounce, and a tint on their sky light. Cars have a third one, a plain material in `cityLights.js`.
7. **Occlusion darkens the finished pixel,** lamps and sun included (0.68 on desktop).
8. **Hand-set multipliers stand in for light:** the `bounce` and `side` block in `materials.js` and the exposure gains in `STYLES.tokyo`
   (`exposure` 1.18, `dayExposure` 1.12).
9. **By day most of the exposure follows the frame's own mean,** and 42% of this frame is sky.
10. **Lamps light nothing.** `cityLights.js` draws them as additive points. The streets' glow comes from `tokyoGround` and `tkStreet`, whose
    colour changes by 160 m squares and not by the lamps drawn there.
11. **Skytree's floodlight is emissive colour by height** (`SKYTREE_LIGHT` in `src/city/tokyo.js`). It has no position or direction, and no
    other surface knows it is on.
12. **The bridges' reflections are painted** at fixed places (`reflection` in `real/tokyo.js`), on top of the traced ones on desktop.

### Traps in the shared code

`LIGHTS` and `isNear` switch most of London's and Paris's path on together. Adding `tokyo` with a `near` entry is the start,
not the job. Read these before you do it.

- **Roof heights are read at the wrong scale.** `roof()` in `cityLight.js` multiplies by a fixed 510. Tokyo's height texture is scaled by
  637.5 (2.5 m steps, `uRoofScale`), so every roof would be a fifth too low in the light volume.
- **The volume stops at 346 m** (`LAYERS`, `TOP`). That covers the city but not Skytree's decks, whose lamps stand at 350 and 450 m. Look at what the
  roof field holds at Skytree's own position too: a solid 634 m block there would be false.
- **Tokyo's sky would vanish.** The near-city branch of `skylineAir` returns before anything under `uOpenSky`. It was shaped for
  a strip of sky under 7 degrees high; here the sky goes to 13 degrees, and 17 on a phone. Clouds are mapped by azimuth, not on a plane. Keep
  the open sky's cloud shapes, light them with the real sky and sun, and refit the horizon's brightening. Sydney and Mecca also use `uOpenSky` and must not change.
- **Lamps are not where `lampMap` looks.** It reads instanced meshes with a `lamp` attribute, inside a 2,048 m window, and skips those
  dimmer than `least`. Nearly all of Tokyo's are points in `cityLights.js`. `poolGLSL` then gives every pool one amber colour; Tokyo's lamps are sodium, warm and white LED,
  by road. One map with colour, baked from the same list the points are drawn from, would make the pool agree with its lamp.
- **The lamp points write alpha.** They are blended additively with alpha 1, and near cities carry each pixel's indirect share in that channel.
  Contact shade would then darken lamps and what is behind them. From reading, not run.
- **The tower light is Paris's.** `towerLight()` in `cityLight.js` returns one amber colour, and `uTowerOn` comes from Paris's curfew. Skytree
  has three colours, a white trim and a dimmed state. Make colour and strength settings; keep Paris the same to the pixel.
- **`CITY_GLSL.tokyo` has no `light`, `detail` or `mirror`,** which `contactShade`, `sharedDetail` and the near-city river expect. `sharedDetail` also marks a
  material `shared`, which skips the block in `architecture.js` that holds every lamp on Skytree and the bridges.
- **`uWeather.y` means Paris.** The June sun's glow, the shafts' fade under a very low sun and the wider blue of the sky hang on it. Tokyo's June sun needs the
  first two. Make them settings.
- **`WideShadow` draws what it is given.** Skytree is an instanced detail. Hand it over through `tall`, as Paris does, or its long shadow stops at the near map's edge.
- **Two tests encode today's state:** `test/paris-light.test.js` asserts that Tokyo is not near, and `test/tokyo.test.js` pins which cities have `openSky`.
  Change them on purpose, for what is now true.
- **Fitted numbers.** `meter`, `haze`, `balance`, `film`, `waves` and `veil` were fitted to other cities. Refit them against Tokyo's photographs.

Replace name checks with settings where two cities now share a behaviour. Do not add another copy.

### Suspected, not checked

The river may be blue because it mirrors the painted sky's upper colour. The pale tower in June may be the shafts' glow added
in front of it, or haze taken at the wrong distance. House roofs may be black at night because their pieces take no street light. The see-through
blocks may be the window grid averaging toward the wall's own brightness. Isolate the cause before changing a number.

## 5. How to work

**Fix causes in this order,** because each step changes what the next one should be:

1. Reference photographs and measurements.
2. The balance of sun, sky and bounce in linear light, with the grade off. The visible sky must agree with it.
3. Shadows: the foreground and Skytree first, then the far city.
4. Occlusion and light between buildings. Lanes here are a few metres wide, so this carries more of the picture than in Paris.
5. Material response: painted steel, tile, render, concrete, roof membranes, glass, foliage, then the river.
6. Haze, light shafts and weather.
7. Night and twilight: Skytree as a light source, then lamps that light their streets, then the bridges on the water.
8. Exposure, tone curve and grade, last and lightly.

A grade that hides a lighting fault is not a fix. When a physical term goes in, remove the multiplier it replaces.

**One light for everything.** Buildings, house roofs, Skytree, bridges, expressway, cars, trees, ground and surroundings take the same sun,
shadow, sky and bounce. Test it where a pitched roof meets its wall, where Skytree's foot meets the ground, and where the expressway's piers meet the river.

**References.** Thirty-five photographs are in `review/tokyo/ref/` on this machine, 960 px wide. Nineteen are credited by number in [reference.md](reference.md); use those. The nearest matches:
80, 81 and 98 for roofs, shade and the river by day; 63 and 65 for Skytree and the Asahi group in sun; 119 and 50 for blue hour; 49 and 52 for night; 285 for Skytree in rain and
fog; 207 for wet paving. Most look back from Skytree or up from the river. Add matches for this view: Skytree from the west in clear light, at golden hour, against a low sun, in snow, and lit at
night with its surroundings. Search Commons a few seconds apart, because it returns 429 otherwise. Credit them in the same table. They stay local and are never shipped.
Photograph 81 is tilt-shifted and high in contrast, so do not take tones from it.

**One change at a time.** Capture before and after, open both at full size, crop to 100%, and say what is better and what
is worse. Keep it only if it is better beside the photograph. Record rejected attempts and why.

**Debug views.** Extend the dev-only `?view=` to Tokyo, with Skytree, house roofs and cars included. It must not work in a build.

**Techniques worth considering.** Options, not a checklist:

- Skytree as a few sources at its foot and on its two decks, in the night's colour, on the ground, roofs and haze near it.
- Coverage-aware shading for braces under a pixel, so the lattice neither shimmers nor turns solid.
- Lamp size and brightness from distance and exposure, with glare from bloom and not from a bigger dot.
- Wet asphalt as a rough film over a darker base, stretched reflections under each lamp, and dry patches under eaves.
- Blue ambient light on roofs and walls at night, against warm light in the streets.
- For the Sumida: a grey-green body under a Fresnel reflection of the real sky, with filtered wave slopes.

**Already tried and removed** in [Paris](../paris/lighting.md#tried-and-removed), [London](../london/lighting.md#tried-and-removed) and
[New York](../new-york/lighting.md#tried-and-removed). Read all three first. The likeliest to be repeated: the raw sky cube as the visible sky,
one warm colour all round the horizon, a single resolved ray for the river, a constant fill on a lit tower, very smooth wet films, shafts with the
sun under two degrees, and more than five shaft samples on phones.

## 6. What each condition must show

- **Noon:** sun over the right shoulder. Lit and shaded sides on every block, readable blue shade in the lanes, coloured roofs that keep their colour, a grey-green river.
  Skytree white with a clear shaded side, and its shadow on the city north of it.
- **Golden hour:** warm walls facing the lens, cool shade climbing the foreground, a cooler blue sky behind Skytree. No cream veil.
- **Sunrise, November:** light from the right, bright right-hand edges, cool faces toward the lens, mist brighter toward the sun. Clearly different from golden hour.
- **Sunrise, June:** the sun beside and behind Skytree, the tower a dark lattice with light spilling through it, a glitter path on the river, layers of lit haze. No straight
  edge, no blue stain, no pale cut-out.
- **Twilight:** deep blue ambient against newly lit windows, avenues and Skytree. No purple. Photograph 50 is the mood.
- **Night:** Skytree lights the blocks at its foot in its own colour. Avenues as warm ribbons, dark blue blocks between them, lamps too small to have a shape beyond the near
  streets, each bridge's reflection joined to its bridge. Check Iki and Miyabi nights too.
- **Night rain:** the picture to be proudest of. Wet roads that stretch every lamp and tail light, a low deck lit by the city, contrast falling with distance.
- **Late night:** fewer windows, streets still lit, house roofs faintly visible, Skytree dim but still an open lattice against the sky.
- **Overcast:** soft and directionless, form from occlusion in the lanes and under the expressway, a lead-grey river.
- **Rain:** dark wet asphalt and membranes that reflect the sky without hard-edged patches, cooler walls.
- **Snow:** roofs, parks and quiet lanes brighter than walls, the far city paler and not darker.
- **Fog:** layers that fade from the foreground on, an even sky, and Skytree paler with height as in photograph 285. At the reading's true visibility it may be gone at 2 km; if you
  keep a faint shape, record that as a choice.
- **Phone:** the same light with fewer samples. The portrait frame looks almost due east and has far more sky. Check it by itself.

## 7. Done means all of this

**Picture**

- [ ] For each of these, before, after and reference opened side by side and judged, with one sentence on what still differs:
      noon, golden hour, November sunrise, June sunrise, twilight, night, night rain, late night, overcast, rain, snow, fog, phone noon, phone night. Where no
      reference can be found, say so.
- [ ] Tones for reference, before and after at noon, golden hour and night, with the interface and the sky masked.
- [ ] Sunlit-to-shaded ratios in linear light, and the blue-to-red ratio of the shade, at noon and golden hour, on a pale wall, a concrete roof and
      Skytree's steel. Compare the same material in sun and in shadow. Photographs are tone-mapped, so treat theirs as approximate.
- [ ] The river's colour in reference, before and after, at noon and under cloud.
- [ ] Luminance of the blocks at Skytree's foot with its lights on and off, before and after, with a far block as a control.
- [ ] No clipped walls or steel from sunrise to sunset, at least every 20 minutes, on 22 November and 21 June, and every 5 minutes from 19:40 to 20:20 UTC on 20 June.
      The sun's disc and its reflection on water may clip.
- [ ] No straight edge at the horizon, no blue stain and no black pixels in the same sweep.
- [ ] At 100% crop shadows meet houses, Skytree, expressway piers and trees, with no acne, no gaps, no visible change between maps and no edge at the plinth's boundary.
- [ ] No crawling, flicker or ghosting over 10 seconds of drift, day and night. Watch the lattice, the small windows, the lamps, the moving cars and the river. Give
      the share of pixels that pop, before and after, with the cars and without.
- [ ] Changes of sun and weather still ease in, Skytree keeps its hours and colours, and shadows do not pop as the sun moves.

**Engineering**

- [ ] `npm test` and `npm run build` pass. New tests cover the new calculations. The baseline is 82 passing.
- [ ] `scripts/smoke.mjs` passes against the dev server, including GPU resource counts after repeated city changes.
- [ ] New York, London, Paris, Sydney, Mecca and the plaster studio match their baseline captures at noon, golden hour, night and rain. Two baseline runs define the
      noise. With the frame counter locked, all five photographic cities matched in every pixel in Paris's turn, so expect that.
- [ ] Full quality at 1920 x 1080 on this M5, plugged in and cool: median at most 15 ms at noon, golden hour, night, rain and night rain. The [Tokyo study](rendering-research.md)
      recorded 13.0, 12.8, 12.3 and 13.3 ms at noon, night, rain and night rain on 16 December. Lite: at most 10% slower than its baseline.
- [ ] Performance is measured in alternating before and after pairs, at least two each way, with nothing else on the GPU.
- [ ] If the 15 ms limit costs a clearly better picture, meet the limit and report the alternative with its cost.

**Record**

- [ ] `docs/tokyo/lighting.md`: causes found, changes kept, attempts rejected, measurements, remaining limits.
- [ ] A dated entry in `DECISIONS.md`, and CLAUDE.md updated where it is no longer true.
- [ ] A local gallery at `review/tokyo-light/index.html`. It holds the photographs, so it is never published. Leave the older `review/tokyo/` alone.

## 8. Practical notes

- **Baseline.** Copy the working tree, or archive `2af84c9`, to a temporary directory before the first change. Give it its own server and its own build.
- **Power and sleep.** Time only on mains; the Mac was on battery when this was written, so nothing here was timed. It sleeps when idle and kills long runs: put
  `caffeinate -is` in front of every measuring command.
- **Heat.** The GPU slows after about 100 seconds of load, and both builds then read over 15 ms. Time New York's noon first (12.8 to 12.9 ms when cool), rest 80 seconds before each
  shot, and reverse the order in every second pair. The user's own windows draw on the same GPU: a p90 far above its median means the run was disturbed, so repeat it.
- **Workers.** At most two captures at once. With three, the site lowers its own resolution to 1440 x 810. Check the canvas is 1920 x 1080 before comparing.
- **Regressions.** Free-running captures differ by thousands of pixels, because antialiasing depends on the frame. On the dev server set `window.__real.pipeline.frame = 0` and
  `pipeline.reset = true`, wait until `frame` reaches 96, and read the canvas. Use `?still` and reduced motion.
- **Tokyo moves.** Cars and lamps depend on time, so lock the clock as well as the frame before comparing Tokyo with itself.
- Playwright is not in the project. Set `NODE_PATH=/Users/keith/.npm/_npx/e41f203b7505f1fb/node_modules` and `CHROME_CHANNEL=chrome`. If that cache is gone, install Playwright in a
  temporary directory.
- Headless Chrome here renders on the M5's GPU through Metal, so its frame times are real. Check the renderer string.
- Capture with `scripts/shots.mjs --city tokyo --settle 2500`. For the phone use `--size 390x844 --query lite`. For other moments import `fixClock` and `fixtureRoutes` from that file.
- Run `scripts/bench.mjs` alone. Put timeouts on both. Use your own port: 5173 is the user's server, and 5811 to 5815 are left from London's turn.
- `?at=`, `?wx=`, `?cam=` and `?still` work on the dev server only.
- Leave `AGENTS.md` alone. Do not commit, push or deploy.
