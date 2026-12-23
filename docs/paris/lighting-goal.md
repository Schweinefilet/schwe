# Paris: light, shadow and shading

The brief for making the photographic Paris (`src/city/real/`) read as a photograph through its light alone.
Written 2026-12-23, after New York ([study](../new-york/lighting.md)) and London ([brief](../london/lighting-goal.md),
[study](../london/lighting.md)), from sixteen captures of Paris and a reading of the renderer. The code
described is the working tree of that day: commit `8d98c9e` plus London's changes, which were not yet committed.

## 1. The target

Someone who knows Paris sees the page and takes it for a photograph from a helicopter over Passy. After dark it holds up
beside a current game (Cyberpunk 2077, GTA VI): the tower as a real source of light, deep blue air, warm streets, a
river that carries both. One thing that looks slightly wrong breaks it.

Each time of day should be recognisable from its light with the interface hidden.

## 2. Scope

In scope: sun, sky and ambient light, bounce, shadows, occlusion, how materials respond to light, the river, haze as it
affects light, the colour and brightness of sky and clouds, night lighting, exposure, grade and tone curve. Desktop and
the lite (phone) version.

Fixed:

- Camera, framing, drift, geometry (tower, buildings, bridges, trees, boats), map data, the interface and its layout.
- The plaster studio (`?real=0`) and the other five cities, New York and London included. They must look the same
  afterwards.
- The tower's lighting hours and hourly sparkle, sourced in DECISIONS.md. How the light looks may change; when it is on
  may not.
- The rules in CLAUDE.md, above all: no invented data, no AI-generated images, one weather reading, no hard cuts, no
  per-frame React state, phones get a lighter version and never a broken one, credits stay on screen.
- The existing dependencies. No post-processing library.

Procedural colour and pattern on facades, roofs and foliage may change where they stop the light from reading. Shapes
may not. If something out of scope holds the picture back, write it in the final report and carry on.

## 3. How Paris differs from London

| | London | Paris |
| --- | --- | --- |
| Lens bearing, desktop and phone | 45, 39 | 55, 39 |
| Camera height | 180 m | 260 m, phone 289 m |
| Distance to the aim point | 1.51 km | 1.35 km |
| A pixel there, at 1080p | 0.46 m | 0.49 m |
| What the eye rests on | Carved stone, the Eye | One open iron lattice, 330 m tall, against the sky |
| City behind it | Mixed towers | An even field of limestone and zinc to the horizon |
| Trees | Some | A large part of the lower half |

The tower's thinnest braces are 0.22 to 0.45 m wide, under a pixel. It is the hardest thing in the frame for shadows,
occlusion and antialiasing.

**Where the sun stands.** The tower is at bearing 59, 1.36 km from the camera, and its tip is 3 degrees above eye level.

| Shot (UTC) | Altitude | Azimuth | Against the lens |
| --- | --- | --- | --- |
| Sunrise, 22 Nov 07:25 | 1.6 | 123 | From the right, out of frame |
| Overcast, 09:30 | 15.5 | 149 | Hidden |
| Noon, 11:50 | 20.9 | 183 | Behind, over the right shoulder |
| Golden hour, 15:15 | 5.8 | 230 | Straight behind the lens |
| Twilight, 16:25 | -3.5 | 243 | Behind; the glow is at the viewer's back |
| Summer sunrise, 21 Jun 04:20 | 3.8 | 58 | In the frame, beside the tower's summit |
| Summer evening, 21 Jun 19:15 | 5.2 | 300 | From the left, slightly behind |

- November's golden hour is lit from the front, as in London. The drama has to come from warm stone and iron against a
  cooler sky, and from the foreground sinking into shade. Long side shadows would be false.
- The tower's own shadow is 860 m long at noon and falls almost due north, across the river and into the left of the
  frame. At golden hour it is 3.3 km long and runs away from the lens over the 7th. Both should be found in the picture.
- A June sunrise is the most dramatic light of the year here and today the most broken.
- `scripts/shots.mjs` takes Paris's sunrise at 07:08, two minutes before the sun is up (07:10). Move it to 07:25, and
  take the baseline with the same time.

## 4. What is wrong now

### Seen in the captures (1920 x 1080, `?lite=0`)

Tones are display luma from 0 to 1 at percentiles 1, 10, 50, 90 and 99 over image rows 400 to 850. The tower is in them.

| Condition | Tones | What it looks like |
| --- | --- | --- |
| Noon | `.08 .15 .35 .64 .82` | The best of the set. Shade is heavy and grey, the tower a flat red-brown, the river saturated blue, clouds darker than the sky round them. |
| Golden hour | `.17 .27 .54 .76 .83` | A pink and cream veil over the whole city. The tower is bright orange like plastic. The sky is as warm as the stone, so nothing separates. |
| Sunrise (07:08) | `.19 .27 .54 .73 .77` | A mauve wash. Roofs are violet. At 07:25 it is nearly the same, with no sign of a sun from the right. |
| June sunrise | not measured | See the first item below. The sun's disc is a flat grey circle. |
| Twilight | `.08 .11 .22 .47 .80` | River, roofs and streets are purple. |
| Night | `.03 .04 .06 .26 .79` | The tower glows and lights nothing. Buildings and trees near it are black. |
| Late night | `.03 .05 .08 .16 .50` | The tower is a solid black cut-out. The Grand Palais is the brightest thing in the city. |
| Overcast | `.14 .21 .41 .59 .79` | Good distance. Trees are too saturated, and the river is blue under a grey sky. |
| Rain | `.10 .17 .30 .46 .73` | Roofs and stone look dry. Squares carry hard-edged mirror patches. The sky is swirled like marble. |
| Snow | `.11 .20 .35 .48 .76` | Roofs are lilac-grey, streets are not white, and beyond the river the city is a dark band under a bright sky. |
| Fog | `.22 .27 .46 .72 .75` | Good layers, but the tower stands nearly crisp at 1.36 km in 650 m visibility, under a streaky sky. |
| Phone, noon | `.12 .19 .39 .70 .83` | The desktop's faults, with a paler city. |
| Phone, night | `.03 .05 .09 .55 .91` | The tower is flatter still and nearly one colour. |

Also seen:

- **June sunrise, 04:20 UTC:** a straight horizontal edge crosses the tower and the sky at row 282, which is the horizon.
  Above it the tower is orange, below it brown. The tower's base and the blocks in front are stained dark blue.
- **The river** averages (51, 75, 95) at noon, (111, 128, 141) at golden hour and (86, 103, 115) under cloud. The
  photographs show olive-grey, and lead-grey under a deck.
- **The tower at night:** corner posts and arches are flat yellow lines of one brightness, and the faces between are flat
  orange. Nothing says the lamps are inside it shining up. The ground, trees and facades round it take no light from it.
- **The Grand Palais at night,** near (1055, 505): one flat pale sheet, roof and wall alike, at 21:20 and at 03:00.
- **Bridges at night:** the arches glow an even orange, with scribbled patches on the water under them.
- **Blue specks:** saturated blue windows all over the night city.
- **Foreground facades,** near (1375, 870): soft rust-coloured stains across a limestone front.
- **Bottom right,** near (1850, 900): towers that are black slabs in every daylight condition, overcast included.
- **One near-black pixel** at (759, 439) at golden hour, (10, 5, 4) among neighbours near 200.

### Found in the code

Confirmed, unless marked otherwise. Places are given by name, because lines will move.

1. **The horizontal cut on the tower is the light shafts.** Across row 282 the tower drops from (235, 170, 75) to (198, 121, 54);
   with `?fx=-shafts` there is no step. In `pipeline.js` a ray above the horizon loses
   nothing (`t0 = dist`) and one just below takes the full loss, out of the finished colour. London's branch takes the
   loss from the beam first and eases it in.
2. **A fainter line stays in the sky with shafts off.** Probably the glow round the sun in `skylineAir` (`horizon.js`), which is
   added only where `ray.y > 0`. Not isolated.
3. **Wavelengths are shown as colours.** Only cities in `LIGHTS` (`cityLight.js`) convert them. This was the confirmed
   cause of purple twilight in New York and London.
4. **The visible sky is painted.** Paris takes the generic branch of `skylineAir`, whose colours do not come from the
   atmosphere that lights the walls.
5. **Shadows are coarse.** `fitShadow` (`src/city/rig.js`) spreads one 4096 map over the 5.2 x 4 km plinth: a texel is
   1.4 to 1.6 m along its longer side. London's `shadowPoints` fit at the same reach (2150 m) would give Paris 0.42 to
   0.57 m on desktop.
6. **The tower, stone trim, roofs, bridges, boats and trees have a separate light,** in `architecture.js` and `detail.js`:
   three's own shadow, no sky occlusion, no bounce, and a tint on their sky light.
7. **Occlusion darkens the finished pixel,** floodlight and sun included (GTAO at 0.68 and a 50 m radius). London carries the
   indirect share in the colour target's alpha.
8. **Hand-set multipliers stand in for light:** the `bounce`, `side` and tint block and the glass gains in `materials.js`, used
   by cities outside `LIGHTS`.
9. **By day 60% of the exposure follows the frame's own mean.** A third of the frame is sky.
10. **The blue windows** come from `vec3(0.65, 1.01, 1.75)` in `facadeApply`. London's value is `vec3(0.96, 1.0, 1.05)`.
11. **The tower's floodlight is emissive colour per beam** (`filament`, `amber`, `ochre` in `eiffel.js`). It has no position,
    direction or falloff, and no other surface knows it is on.
12. **At switch-off everything on the tower goes to zero,** the red lamp at its tip included (`uPower` in
    `architecture.js`). Find out whether that lamp stays lit before changing it.

### Traps in London's code

`LIGHTS` is shared, but much of London's branch assumes London. Adding `paris` to it is the start, not the job.

- **Choices by name.** `fitPlinth` adds the city's offset, and `RealCity.jsx`, `materials.js`, `detail.js` and `look.js` pick
  exposure, sky, occlusion and wetness, only when the id is `london`. Another id in `LIGHTS` gets New York's version.
- **The `WESTMINSTER` define** switches on the sky, the shaft order, the GTAO share and the antialiasing together.
- **`londonDetail` would switch the tower off.** Marking a material `userData.london` skips the block in `architecture.js` that
  holds every lamp, the tower's curfew and the sparkle. London puts its own lamps back, with the Palace's and the
  Abbey's coordinates in them.
- **`lampMap`** skips lamps whose red is under 4. Paris's are 3.6, 3 and 2.3, so none would count. Its window (x from -2304 to
  -256, z from -512 to 1536) cuts off the right bank.
- **`WideShadow`** draws the buildings and the far towers only. The Eiffel Tower is an instanced detail, so its long shadow would
  stop at the edge of the near map.
- **The volume's settings** (centre, span, step) are per city. Its roof heights do not include the tower. For an open lattice
  that may be right; decide it.
- **Fitted numbers.** `londonExposure`, `londonBalance`, `londonContrast` and the horizon's brightening were fitted to London's
  photographs. Refit them; do not assume them.

Replace name checks with settings where two cities now share a behaviour. Do not add a third copy.

### Suspected, not checked

The river may be blue because it mirrors the painted sky's upper colour. The black slabs may be dark glass with no sky or
neighbour to reflect. The rust stains may be the brick among `STONE` in `paris.js` chosen by a seed that varies along a
wall. The black pixel may be an invalid value in the shader. Isolate the cause before
changing a number.

## 5. How to work

**Fix causes in this order,** because each step changes what the next one should be:

1. Reference photographs and measurements.
2. The balance of sun, sky and bounce in linear light, with the grade off. The visible sky must agree with it.
3. Shadows: the foreground and the tower first, then the far city.
4. Occlusion and light between buildings.
5. Material response: painted iron, limestone, zinc, slate, foliage, glass, then the river.
6. Haze, light shafts and weather.
7. Night and twilight, the tower as a light source first.
8. Exposure, tone curve and grade, last and lightly.

A grade that hides a lighting fault is not a fix. When a physical term goes in, remove the multiplier it replaces.

**One light for everything.** Buildings, stone trim, the tower, trees, ground and surroundings take the same sun, shadow,
sky and bounce. Test it where a cornice meets its wall, where the tower's feet meet the ground, and where a tree meets
the quay.

**References.** `docs/paris/reference/` is not on this machine. Download the photographs in [reference.md](reference.md) from
their Commons pages, a few seconds apart because the API returns 429 otherwise. They were chosen for an older camera 9 km
away. Add matches for this one: the tower and the Seine from the air or a height near Passy or the Trocadéro, in clear
noon light, at golden hour, against a low sun, at dusk, lit at night, after the lights go out, in snow and in fog. Credit
them in the same table. They stay local and are never shipped.

**One change at a time.** Capture before and after, open both at full size, crop to 100%, and say what is better and what
is worse. Keep it only if it is better beside the photograph. Record rejected attempts and why.

**Debug views.** Extend the dev-only `?view=` to Paris, tower and trees included. It must not work in a build.

**Techniques worth considering.** Options, not a checklist:

- The tower as a few area or line lights: on the ground, trees, facades and river near it, and on the haze.
- Inside the lattice, light that comes from below and within: bright inner faces, darker outer ones, falloff between lamps.
- Coverage-aware shading for braces under a pixel, so the lattice does not shimmer or turn solid.
- Specular on painted iron from a rough dielectric. The paint is not bare metal.
- Light through leaves, with a darker, cooler underside to each crown.
- For the Seine: olive body colour under a Fresnel reflection of the real sky, with filtered wave slopes.

**Already tried and removed** in [London](../london/lighting.md#tried-and-removed) and
[New York](../new-york/lighting.md#tried-and-removed). Read both first. The likeliest to be repeated: the raw sky cube as the
visible sky, one warm colour all round the horizon (pink sky), and a single resolved ray for the river (leopard spots).

## 6. What each condition must show

- **Noon:** low winter sun over the right shoulder. Cream limestone, blue-grey zinc with a sheen where it faces the sky,
  readable blue shade. The tower brown and modelled, with lit and shaded faces. An olive river. The tower's shadow.
- **Golden hour:** warm stone and iron facing the lens, cool shade climbing the foreground, a cooler blue sky behind.
- **Sunrise, November:** light from the right, bright right-hand edges, cool faces toward the lens, mist brighter toward the
  sun. Clearly different from golden hour.
- **Sunrise, June:** the sun beside the summit, the tower a dark lattice with light spilling through it, a glitter path on the
  river, layers of lit haze. No straight edges, no blue stains, no grey disc.
- **Twilight:** deep blue ambient against the newly lit tower. No purple.
- **Night:** a tower lit from within that visibly lights its surroundings. Lamps that pool on quays and bridges, avenues as lines
  of light, unlit roofs faintly visible, reflections joined to their sources. The sparkle still works (20:02 UTC).
- **Late night:** the tower dark but still an open lattice against the sky's glow, fewer windows, streets still lit. If monuments
  stay floodlit, say what that is based on; do not invent a schedule.
- **Overcast:** soft and directionless, form from occlusion in courts and under trees, a lead-grey river.
- **Rain:** dark wet zinc and paving that reflect the sky without hard-edged patches, cooler stone, contrast falling with distance.
- **Snow:** roofs, squares and quays brighter than the walls, the far city paler and not darker.
- **Fog:** layers that fade from the foreground on. At a true 650 m visibility the tower would be gone; keep it a faint shape,
  paler with distance and height, and record that as a choice.
- **Phone:** the same light with fewer samples. The portrait frame is checked by itself.

## 7. Done means all of this

**Picture**

- [ ] For each of these, before, after and reference opened side by side and judged, with one sentence on what still differs:
      noon, golden hour, November sunrise, June sunrise, twilight, night, late night, overcast, rain, snow, fog, phone noon, phone night.
- [ ] Tones for reference, before and after at noon and golden hour, with the interface and the sky masked.
- [ ] Sunlit-to-shaded ratios in linear light, and the blue-to-red ratio of the shade, at noon and golden hour, on limestone, a
      zinc roof and the tower's iron. Compare the same material in sun and in shadow. Photographs are tone-mapped, so treat theirs as
      approximate.
- [ ] The river's colour in reference, before and after, at noon and under cloud.
- [ ] No clipped facades or iron from sunrise to sunset, at least every 20 minutes, on 22 November and 21 June. The sun's disc and
      its reflection on water may clip.
- [ ] No straight edge at the horizon and no black pixels in the same sweep.
- [ ] At 100% crop shadows meet buildings, tower and trees, with no acne, no gaps, no visible change between maps and no edge at the
      plinth's boundary.
- [ ] No crawling, flicker or ghosting over 10 seconds of drift, day and night. Watch the lattice, the balconies and the river. Give
      the share of pixels that pop, before and after.
- [ ] Changes of sun and weather still ease in, the tower still switches at its hours, and shadows do not pop as the sun moves.

**Engineering**

- [ ] `npm test` and `npm run build` pass. New tests cover the new calculations. The baseline is 74 passing.
- [ ] `scripts/smoke.mjs` passes against the dev server, including GPU resource counts after repeated city changes.
- [ ] New York, London, Tokyo, Sydney, Mecca and the plaster studio match their baseline captures. Two baseline runs define the
      noise. The five photographic cities matched byte for byte in London's turn, so expect that.
- [ ] Full quality at 1920 x 1080 on this M5, plugged in and cool: median at most 15 ms at noon, golden hour, night and rain. The
      [river study](../river-views.md) recorded 14.9, 14.1 and 14.2 ms at noon, night and rain, so there is little room. Lite: at
      most 10% slower than its baseline.
- [ ] Performance is measured in alternating before and after pairs, at least two each way, with nothing else on the GPU.
- [ ] If the 15 ms limit costs a clearly better picture, meet the limit and report the alternative with its cost.

**Record**

- [ ] `docs/paris/lighting.md`: causes found, changes kept, attempts rejected, measurements, remaining limits.
- [ ] A dated entry in `DECISIONS.md`, and CLAUDE.md updated where it is no longer true.
- [ ] A local gallery at `review/paris-light/index.html`. It holds the photographs, so it is never published.

## 8. Practical notes

- **Baseline.** Copy the working tree to a temporary directory before the first change. While London's work is uncommitted,
  `git archive HEAD` misses it, including the untracked `cityLight.js`.
- **Power.** The Mac was on battery when this was written, so nothing here was timed. Time New York's noon first: London's turn had
  12.9 ms at its start and 16.2 after an hour of tests. If it is far from 13, let the machine cool.
- **Resolution.** The site lowers its own resolution on a slow machine. Check the canvas is 1920 x 1080 before comparing.
- **Other checks running** at the same time changed two studio captures in London's turn. Take regression captures alone.
- Playwright is not in the project. Set `NODE_PATH=/Users/keith/.npm/_npx/e41f203b7505f1fb/node_modules` and `CHROME_CHANNEL=chrome`. If
  that cache is gone, install Playwright in a temporary directory.
- Headless Chrome here renders on the M5's GPU through Metal, so its frame times are real. Check the renderer string.
- Capture with `scripts/shots.mjs --city paris --settle 2500`, up to three processes at once. Sunrise, twilight, late-night, snow and
  fog run only when named in `--only`. For the phone use `--size 390x844 --query lite`. June and the sparkle need their own moments:
  import `fixClock` and `fixtureRoutes` from that file.
- Run `scripts/bench.mjs` alone. Put timeouts on both. Use your own port: 5173 is the user's server, and 5811 to 5815 are left from
  London's turn.
- `?at=`, `?wx=`, `?cam=` and `?still` work on the dev server only. `window.__real` exposes the live scene there.
- Leave `AGENTS.md` alone. Do not commit, push or deploy.
