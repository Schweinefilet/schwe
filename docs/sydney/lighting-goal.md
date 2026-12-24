# Sydney: light, shadow and shading

The brief for making the photographic Sydney (`src/city/real/`) read as a photograph through its light alone. Written
2026-12-24, after New York ([study](../new-york/lighting.md)), London ([study](../london/lighting.md)), Paris
([study](../paris/lighting.md)) and Tokyo ([brief](../tokyo/lighting-goal.md), [study](../tokyo/lighting.md)), from
nineteen captures of Sydney, the photographs in [reference.md](reference.md), a reading of the renderer, and trials in
a scratch copy. The code described is commit `7569e35`.

## 1. The target

Someone who knows Sydney sees the page and takes it for a photograph from a helicopter low over Farm Cove. After dark
it holds up beside a current game (Cyberpunk 2077, GTA VI): shells lit by lamps that also light the ground they stand
on, amber pylons, a black harbour that carries every light in broken columns. One thing that looks slightly wrong
breaks it.

Water is the largest thing in the frame below the horizon. If the harbour is wrong, nothing else saves the picture.

Each time of day should be recognisable from its light with the interface hidden.

## 2. Scope

In scope: sun, sky and ambient light, bounce, shadows, occlusion, how materials respond to light, the harbour's colour
and reflections, haze as it affects light, the colour and brightness of sky and clouds, night lighting, exposure,
grade and tone curve. Desktop and the lite (phone) version.

Fixed:

- Camera, framing (`hold` included), drift, geometry (shells, podium, bridge, relief, buildings, trees, vessels), map
  data, the interface and its layout.
- The plaster studio (`?real=0`), which shares the shells and the bridge, and the other five cities. They must look
  the same afterwards.
- Where the vessels and the bridge's cars go (`fleet.js`, `harbour.js`), the wakes' shape, and where the lamps are.
  How bright and how coloured a lamp looks may change.
- No projections, colour shows or event lighting on the shells. They keep the same light all night, as now. If a
  source gives real hours, report it and do not add them.
- The rules in CLAUDE.md, above all: no invented data, no AI-generated images, no real brand on a sign, one weather
  reading, no hard cuts, no per-frame React state, a static scene whose shadow map is redrawn only when the sun or
  city changes, phones get a lighter version and never a broken one, credits (NSW Spatial Services included) stay on
  screen.
- The existing dependencies. No post-processing library.

Procedural colour and pattern on facades, tiles, granite and foliage may change where they stop the light from
reading. Shapes may not. If something out of scope holds the picture back, write it in the final report and carry on.

## 3. How Sydney differs from Tokyo

| | Tokyo | Sydney |
| --- | --- | --- |
| Lens bearing, desktop and phone | 57, 78 | 279, 314 |
| Camera height | 222 m, phone 280 m | 100 m, phone 205 m |
| Vertical field | 31.5°, phone 42° | 43.5°, phone 57° |
| Sky in the frame | 42%, to 13° up | 39%, to 17° up (phone 34%, to 18.5°) |
| Subject | Skytree, 2.08 km away | Shells 0.63 km away, the arch 1.16 km, towers from about 1.5 km |
| A pixel at the subject, 1080p | 1.1 m | 0.46 m at the shells, 0.85 m at the arch |
| Midday sun | Behind the lens, 34° up in November | In the north, 79.5° up in December, 33° in June |
| Setting sun | Behind the lens | Inside the frame on 315 evenings a year |
| Ground | Flat | Hills to 93 m |
| Landmarks | A lattice | White curved tile, dark steel, pale granite |

Coordinates are metres east (x) and south (z) of the model's centre at Bennelong Point. The camera stands at (605,
19), the phone's at (557, 497). The frame covers bearings 244 to 314 on desktop and 300 to 328 on a phone. The horizon
is at row 417 of 1080 (285 of 844 on the phone). The lens is lower than the towers and the arch's crown, so both stand
against the sky.

**Where the sun stands.**

| Shot (UTC) | Altitude | Azimuth | Against the lens |
| --- | --- | --- | --- |
| Noon, 16 Dec 01:00 | 74.7 | 50 | Almost overhead, behind the right shoulder |
| Winter noon, 21 Jun 02:00 | 32.7 | 359 | From the right |
| Sunrise, 15 Dec 18:55 | 2.4 | 117 | Behind, over the left shoulder |
| Winter sunrise, 20 Jun 21:30 | 4.7 | 58 | Behind, over the right shoulder |
| Golden hour, 16 Dec 08:36 | 4.2 | 245 | At the frame's left edge, behind the towers |
| Equinox sunset, 20 Mar 07:45 | 3.9 | 272 | In the frame, above the shells |
| Winter sunset, 21 Jun 06:40 | 2.0 | 300 | In the frame, touching the arch's crown |
| Twilight, 16 Dec 09:21 | -3.7 | 238 | The glow is just outside the left edge |

- From about 20 April to 23 August the sun goes down behind the bridge. In June it sinks through the truss itself: the
  crown is on bearing 296.6, 1.7° up. It is the best light of the year here. Check 21 June from 06:10 to 07:00 UTC
  every five minutes.
- At the winter and equinox sunsets the shells, the pylons' near faces and most of the towers are in their own shade.
  The water is the brightest thing after the sky.
- Shadows to find in the picture: the arch and deck on the water at noon, one shell on the next in winter, and the
  arch's shadow reaching toward the lens at the winter sunset.
- `scripts/shots.mjs` takes Sydney's sunrise at 18:47, with the sun 1.1° up. Move it to 18:55, and take the baseline
  with the same time. Add `winter-sunset` (21 Jun 06:40), `equinox` (20 Mar 07:45) and `late-night` (15 Dec 16:00,
  03:00 local), all opt-in.

## 4. What is wrong now

### Seen in the captures (1920 x 1080, `?lite=0`)

Tones are display luma from 0 to 1 at percentiles 1, 10, 50, 90 and 99 over image rows 440 to 930, below the horizon
and above the city buttons. Most of that area is water, so measure land and water apart as well.

| Condition | Tones | What it looks like |
| --- | --- | --- |
| Noon | `.10 .19 .26 .36 .77` | Saturated teal and navy water with hardly any red in it. City and shore are heavy and dark. The shells read well. |
| Winter noon | `.15 .23 .32 .46 .71` | The best of the set. Shells shade each other, though the shadow edges are stepped. |
| Golden hour | `.22 .40 .56 .86 .94` | The towers dissolve in a yellow glow laid in front of them. The gardens at the left are dark red. |
| Sunrise | `.35 .48 .61 .73 .89` | A pink and mauve veil. Hardly any shade side anywhere. |
| Winter sunset | `.27 .42 .65 .90 .97` | The arch glows orange, lighter than parts of the sky behind it. The shells are white although the sun is behind them. |
| Equinox sunset | `.33 .46 .69 .90 .96` | A straight bright band along the horizon and a grey glow round the sun. |
| Twilight | `.10 .15 .24 .34 .70` | Purple water (47, 41, 68) and violet haze. |
| Night | `.03 .04 .05 .17 .68` | Shells evenly grey, like unlit plaster. The forecourt and broadwalk beside them are black. A hard black band runs along the horizon. |
| Late night | `.03 .04 .05 .16 .66` | As night, with fewer windows. |
| Overcast | `.30 .37 .44 .58 .78` | A grey sky over blue-green water. Soft form on the shells. |
| Rain | `.23 .28 .34 .45 .70` | Deeper blue-green water still. Roofs and paving look dry. |
| Night rain | `.04 .05 .07 .16 .62` | A mauve sky and the same dry, black land. It should be the most striking picture in the set. |
| Snow | `.30 .33 .39 .53 .72` | Roofs and gardens take snow, the far city stays a dark band, the water stays blue. |
| Fog | `.29 .32 .41 .58 .76` | The sky is darker and bluer at the top than at the horizon, with streaks. The arch, 1.2 km away, is as clear as in haze. |
| Phone, noon | not comparable | Teal water in bands from navy to green. |
| Phone, night | not comparable | The lower half is black. |
| Phone, winter sunset | not comparable | A straight edge at the horizon, and the left third washes out to cream. |

Measured, sRGB medians:

| | Now | Photographs |
| --- | --- | --- |
| Water near the lens, noon | (3, 63, 91) | 0-0 (38, 77, 92); 0-2 (49, 106, 138); 8-2 (73, 115, 125) |
| Water in mid-channel, noon | (22, 83, 106) | 0-0 (61, 94, 119); 0-2 (64, 112, 152) |
| Water near the lens, overcast | (72, 105, 126) | 20-0 (111, 125, 139); 20-1 (92, 103, 113) |
| Water at night | (8, 10, 14) | 13-1 (9, 13, 19) |
| Forecourt at night | (7, 7, 7) | 13-1 shows lit paving |
| A shell's back at night | (202, 195, 181) | 13-1 (211, 212, 211) |

Photograph 0-3 has deep teal in the cove itself (6, 97, 130), so clear shallow water may be strongly coloured. The
whole harbour may not.

Also seen:

- **Black grains on bright water** at every low sun, thickest near the left bank and in the shells' reflection: 5,075
  dark pixels per million at the winter sunset, 15,861 at golden hour and 20,379 at the equinox, in x 100 to 900, y
  690 to 1040, counting pixels 25 levels under a 5 x 5 median.
- **The horizon band.** At the equinox the mean of x 420 to 1020 jumps from .82 to .95 between rows 430 and 438. At
  night it falls from .29 to .09 over 12 rows.
- **The sun's surroundings** are a flat grey-white glow, roughly 130 px in radius, where the sky should turn warm and
  bright. It is worst at 21 Jun 06:10.
- **The left-hand tower** turns into a white sheet when it mirrors the low sun (21 Jun 06:10 and 06:40).
- **The towers' glass** is a pale blue patchwork by day, with neighbouring panels far apart in tone.
- **Pale smears** lie on the slope at Dawes Point at night, near (790 to 920, 512).

### Found in the code, and tested

Places are given by name, because lines will move. "Tested" means a capture with that one thing changed.

1. **The pale arch and the glowing towers are haze laid in front of them.** Tested: with `?fx=-aerial` the winter arch
   is a dark lattice against the sun, as in photograph 1-3, and the towers' median at golden hour goes from .82 to
   .46. Sydney's branch adds low-sun scattering from the lens on, though its subjects stand 0.6 to 1.6 km away.
2. **The red gardens are the light shafts.** Tested: the shore at golden hour is (25, 37, 22) with no air, (219, 168,
   99) with haze but no shafts, and (102, 67, 65) with both. `pipeline.js` takes the shaft's loss out of the finished
   colour. Near cities take it from the beam. Turning the shafts off is no answer: the towers get brighter still.
3. **The horizon bands are not the shafts.** Tested: they stay with the shafts off. They come from the generic branch
   of `skylineAir` (`horizon.js`), which colours land and sky separately, thins its veil after dark, and which Sydney
   changes further with `uCoastal`.
4. **The black grains are the traced reflections.** Tested: with `?fx=-ssr` they fall from 5,075 to 311 per million at
   the winter sunset. One scattered ray a pixel flips between bright sky and dark bank.
5. **The blue water has two causes.** Tested under cloud, near the lens, from (72, 105, 126): with the reflection's
   hand-set day tint, `vec3(0.6, 0.83, 0.98)` in `materials.js`, made neutral it is (82, 104, 119). With `WATER_BODY`
   set to black it is (70, 87, 103). At noon the body carries most of the colour: without it (3, 63, 91) becomes (9,
   23, 44). The body, (0.0135, 0.077, 0.096), has almost no red.
6. **Wavelengths are shown as colours.** Only cities in `LIGHTS` (`cityLight.js`) convert them. This was the confirmed
   cause of purple twilight in the other four.

From reading, not tested:

7. **Shadows are coarse.** `fitShadow` (`src/city/rig.js`) spreads one 4096 map over the 4.2 x 5 km plinth: 1.6 m a
   texel along its longer side at noon, golden hour and both sunsets. A near fit that reaches 1,600 m and 280 m up
   gives 0.40 to 0.61 m from the same map; 2,200 m gives 0.55 to 0.83. A pixel at the shells is 0.46 m.
8. **Shells, podium, bridge, plant, trees and vessels have a separate light,** in `architecture.js` and `detail.js`:
   no sky occlusion, no bounce, and a tint on their sky light. The shells then add their own multipliers in
   `opera.js`: 1.42 on sky light, 3.2 on the sun's sheen, and a brown tint near the springing that stands in for
   occlusion and bounce.
9. **Occlusion darkens the finished pixel,** lamps and sun included (0.68 on desktop).
10. **Hand-set numbers stand in for light:** `exposure` 1.12, `dayExposure` 1.09, `skyglow` and the balance in
    `STYLES.sydney`, and the `bounce` and `side` block in `materials.js`.
11. **By day most of the exposure follows the frame's own mean,** and most of this frame is sky and water.
12. **The floodlight on shells and pylons is a colour on their own surface** (`NIGHT` in `opera.js`). No other surface
    knows it is on. The forecourt lamps, the podium's parapet lamps and the bridge's lamp posts light nothing either.

### Traps in the shared code

`LIGHTS` and `isNear` switch most of the shared path on together. Adding `sydney` with a `near` entry is the start,
not the job. I tried it in a scratch copy with Paris's meter and the smallest stubs that compile. The winter sunset
improved at once: a dark arch on a gold sky, no grains (11 per million), an even horizon. Noon washed out (`.31 .47
.55 .68 .92`), and night broke completely. Read these before you do it.

- **Night turns royal blue** (seen: sky median (13, 47, 116), water near the lens (11, 25, 63)). `skyglow` in
  `STYLES.sydney` multiplies the shared night sky by up to 6. Remove it when the shared sky goes in.
- **The shells and pylons lose all their shading by lamp** (seen: flat white). `shellMaterial` in `opera.js` splices
  its night code, and the glaze's daytime multipliers, into the text `totalEmissiveRadiance = uNight`. `sharedDetail`
  makes `architecture.js` leave that block out, so the replacement finds nothing and fails silently. The studio still
  needs the old route.
- **`CITY_GLSL.sydney` has no `light`, `detail` or `mirror`,** which `contactShade`, `sharedDetail` and the near-city
  water expect.
- **`uOpenSky` now means Tokyo.** In the near branch it carries a winter azure fitted to photograph c08, Tokyo's dusk
  band, Tokyo's light in the night air and a lower roll-off for the glow. Sydney already has `openSky: true`, so it
  would inherit all of it. Make those values settings, keep Tokyo and Mecca the same to the pixel, and fit Sydney's to
  its own photographs. Summer air here is clearer and bluer.
- **The volume knows nothing of the landmarks.** `roofField` in `detail.js` reads the city's mesh only, and the
  shells, podium, bridge and pylons are separate geometry. The forecourt would see a full sky where the shells stand.
  Rasterise the podium and shells into the field, as Tokyo did for Skytree. Do not add the deck as a solid block: it
  hangs 50 m over open water.
- **The volume thinks the ground is flat.** Its rays stop at height zero, `roof()` returns zero wherever there is no
  building, and street light falls off from sea level. Sydney's streets climb to 93 m. `pool()` also ends at 26 m
  above the sea, so a lamp on the hill lights nothing and the bridge's deck, at 54 m, stays dark. Work from height
  above the ground.
- **`lampMap` would light the wrong place.** It skips lamps lower than 6 m, which drops the broadwalk's (2.75 m), and
  it reads instance positions but not the mesh's own. Vessels are moved by their mesh, so their mast lamps would leave
  false pools at the model's centre, inside the Opera House.
- **Vessels would be lit as if they stood at Bennelong Point.** `sharedDetail` takes the shaded point from the
  instance matrix alone (`vPiece`) and ignores the mesh's movement. Use the real place for shadow, volume and lamps.
- **Shafts stop at the horizon.** The near branch eases them in only below it, for lenses above their city. Here
  towers and arch stand above it (`uCoastal` handles this today). Without care the glow in front of the towers comes
  back. In the trial a hard diagonal wedge also lay on the water to the right of the glitter, near (1590, 600).
- **The relief casts but is not in the second map.** `WideShadow` takes the buildings, far towers and `tall`. Add the
  bridge through `tall`, or its long winter shadow stops at the near map's edge, and decide on the land.
- **The shells are double-sided** and draw their back face into the shadow map. Check acne, light leaking at the
  springing, and the thin rims against the finer map's smaller offset.
- **`LIGHTS.haze.from` and `haze.low`** decide where low-sun haze starts. Start it beyond the arch and the towers, not
  at the camera's 620 m.
- **Phones do trace reflections here,** at half resolution (`smallReflection`, `uSsr` 0.75), although [the
  study](rendering-research.md) says they do not. The near path multiplies some night terms by `1 - 0.83 * uSsr`.
- **Tests encode today's state:** `test/paris-light.test.js` and `test/tokyo-light.test.js` assert that Sydney is not
  near, `test/tokyo.test.js` pins which cities have `openSky`, and `test/sydney.test.js` checks that Sydney's shaders
  stay out of the others. Change them on purpose, for what is now true.
- **Fitted numbers.** `meter`, `haze`, `balance`, `film`, `waves`, `stray` and `veil` were fitted to other cities.
  Refit them against Sydney's photographs.

Replace name checks with settings where two cities now share a behaviour. Do not add another copy.

### Suspected, not checked

The grey glow round the sun may be a cloud-white glow added over a blue sky. The patchwork glass may be panel noise
with too large a range for how much sky it mirrors. The smears at Dawes Point may be the 24 m lamp grid stretched over
the slope. Fog may use the haze distance fitted for clear air. Isolate the cause before changing a number.

## 5. How to work

**Fix causes in this order,** because each step changes what the next one should be:

1. Reference photographs and measurements.
2. The balance of sun, sky and bounce in linear light, with the grade off. The visible sky must agree with it.
3. The harbour's body and reflection. It is most of the picture and it mirrors step 2.
4. Shadows: shells and podium first, then the bridge, the gardens and the towers.
5. Occlusion and bounce: between the shells, under their rims, under the deck and along the quays. Sunlit paving and
   water throw light up into the vaults.
6. Material response: glazed and matte tile, granite, grey steel, curtain-wall glass, sandstone, foliage.
7. Haze, light shafts and weather.
8. Night and twilight: the shells and pylons as light that reaches the ground and the water, then street, deck and
   quay lamps, then vessels.
9. Exposure, tone curve and grade, last and lightly.

A grade that hides a lighting fault is not a fix. When a physical term goes in, remove the multiplier it replaces.

**One light for everything.** Buildings, shells, podium, bridge, vessels, cars, trees, ground and surroundings take
the same sun, shadow, sky and bounce. Test it where a shell springs from the podium, where a pylon meets its shore,
where the gardens meet the seawall, and on the ferry as it passes under the arch.

**References.** The photographs are in `review/sydney/ref/` on this machine, 960 px wide, and are credited by number
in [reference.md](reference.md). The nearest matches: 0-0 for this height by day; 0-2 and 0-3 for the bridge's shadow
and the water; 8-2 for the towers from Farm Cove; 19-0 and 19-1 for shells and podium in warm side light; 2-0 for
tile, dark podium and foliage under a broken sky; 1-3 for the arch and shells against the sun; 10-3 for a burning sky;
12-1 and 12-2 for dusk; 13-0 and 13-1 for night; 14-1 and 14-3 for mist and fog; 20-0 and 20-1 for grey water.
Photograph 1-3 has a green cast and 13-0 and 13-1 are long exposures, so take form from them and not colour or tone.
Look for: the harbour in rain, wet paving at night, the sun setting behind the arch in colour, and this view at
sunrise. Search Commons a few seconds apart, because it returns 429 otherwise. Credit additions in the same table.
They stay local and are never shipped.

**One change at a time.** Capture before and after, open both at full size, crop to 100%, and say what is better and
what is worse. Keep it only if it is better beside the photograph. Record rejected attempts and why.

**Debug views.** Extend the dev-only `?view=` to Sydney, with shells, bridge, trees and vessels included. It must not
work in a build.

**Techniques worth considering.** Options, not a checklist:

- The harbour as a green-grey body under a Fresnel reflection of the real sky, with filtered wave slopes, a stable
  reflection of the bank, and glitter that breaks into points near the lens as in 1-3.
- Shells as a soft glaze: a broad, dim highlight that moves round the curve, and blue shade against warm bounce from
  the podium.
- The floodlit shells as a few wide sources for the podium, broadwalk and water near them, through the volume Skytree
  uses.
- Coverage-aware shading for hangers and lattice under a pixel, so they neither bead nor shimmer.
- A cheap contact shadow under each vessel, worked out in the water shader, because the shadow map is static.
- Wet granite and asphalt as a rough film over a darker base, with stretched reflections under each lamp.

**Already tried and removed** in [Tokyo](../tokyo/lighting.md#tried-and-removed),
[Paris](../paris/lighting.md#tried-and-removed), [London](../london/lighting.md#tried-and-removed) and [New
York](../new-york/lighting.md#tried-and-removed). Read all four first. The likeliest to be repeated: the raw sky cube
as the visible sky, a blue worked out from Rayleigh scattering alone, haze that begins before the subject, a single
resolved ray for the water, wide smears of bank light, a constant fill on a lit landmark, very smooth wet films, and
more than five shaft samples or more than one lamp sample on phones.

## 6. What each condition must show

- **Noon:** hard, high summer sun. Short dark shadows under the shells' rims and the deck, bright paving, trees with
  lit crowns, the bridge's shadow on the water. Water blue-green near the shore and sky-blue beyond, with some red in
  it.
- **Winter noon:** the same place under a lower sun from the right. Each shell shades the next, with a clean soft edge
  and blue shade.
- **Golden hour:** the sun behind the towers. They are dark shapes with bright edges, light spills between them, long
  shadows cross the cove toward the lens, and the gardens stay green.
- **Sunrise:** warm light from behind the lens on shells, pylons and towers, cool shade between them, a paler sky over
  the arch. Clearly different from golden hour.
- **Winter sunset:** the picture to be proudest of by day. The arch a dark lattice with the sun in or beside it,
  shells and pylons in cool shade with bright rims, a glitter path that breaks up toward the lens. No straight edge,
  no grains, no orange steel.
- **Twilight:** deep blue sky and water against newly lit shells, pylons and windows. Violet only if clouds are lit
  from below, as in 12-1.
- **Night:** shells with form, warm mouths and a lit forecourt under them. Amber pylons, dark steel, towers behind the
  gardens' black trees, and each light's column joined to its light. The horizon melts into the sky's glow.
- **Night rain:** wet paving that carries the shells and lamps, a low deck lit by the city, contrast falling with
  distance.
- **Late night:** fewer windows, the shells and streets still lit, roofs faintly visible.
- **Overcast:** soft and directionless, form from occlusion under the rims and in the vaults, a pewter harbour close
  to 20-1.
- **Rain:** dark wet roofs and paving that reflect the sky without hard-edged patches, grey water with a dull, broken
  surface.
- **Snow:** roofs, gardens and paving brighter than walls, grey water, the far city paler and not darker. It never
  comes here. It must only be right.
- **Fog:** an even sky and layers that fade from the foreground on. In 14-1 the arch is a pale shape behind clear
  shells. At the reading's true visibility (650 m) it may be gone; if you keep a faint shape, record that as a choice.
- **Phone:** the same light with fewer samples. The portrait frame looks north-west from twice the height, with the
  shells stacked under the arch. Check it by itself, the winter sunset included.

## 7. Done means all of this

**Picture**

- [ ] For each of these sixteen, before, after and reference opened side by side and judged, with one sentence on what
  still differs: noon, winter noon, golden hour, sunrise, winter sunset, twilight, night, night rain, late night,
  overcast, rain, snow, fog, phone noon, phone night, phone winter sunset. Where no reference can be found, say so.
- [ ] Tones for reference, before and after at noon, golden hour and night, with the interface and the sky masked,
  land and water apart.
- [ ] Sunlit-to-shaded ratios in linear light, and the blue-to-green ratio of the shade, at noon, winter noon and
  golden hour, on shell tile, granite and paving. Compare the same material in sun and in shadow. Photographs are
  tone-mapped, so treat theirs as approximate.
- [ ] The harbour's colour in reference, before and after, near the lens and in mid-channel, at noon and under cloud.
- [ ] Luminance of the forecourt and broadwalk with the shells' lights on and off, before and after, with a far block
  as a control.
- [ ] No clipped shells, granite or towers from sunrise to sunset, at least every 20 minutes, on 16 December, 20 March
  and 21 June, and every 5 minutes from 06:10 to 07:00 UTC on 21 June. The sun's disc, its mirror image in glass and
  its reflection on water may clip.
- [ ] No straight edge at the horizon by day or night, no red or violet stain on the shore, no black pixels and no
  dark grains on the water in the same sweep: at most 500 per million by the measure in section 4.
- [ ] The arch is darker than the sky beside it whenever the sun is behind it.
- [ ] At 100% crop shadows meet the shells, podium, pylons, deck and trees, with no acne, no gaps, no steps, no
  visible change between maps and no edge at the plinth's boundary.
- [ ] No crawling, flicker or ghosting over 10 seconds of drift, day and night. Watch the hangers, the shells' rims,
  the windows, the water and the wakes. Give the share of pixels that pop, before and after, with vessels and cars and
  without.
- [ ] Changes of sun and weather still ease in, and shadows do not pop as the sun moves.

**Engineering**

- [ ] `npm test` and `npm run build` pass. New tests cover the new calculations. The baseline is 90 passing.
- [ ] `scripts/smoke.mjs` passes against the dev server, including GPU resource counts after repeated city changes.
- [ ] New York, London, Paris, Tokyo, Mecca and the plaster studio (Sydney's included) match their baseline captures
  at noon, golden hour, night and rain. Two baseline runs define the noise. In Tokyo's turn every city matched in
  every pixel once its light had settled, so expect that.
- [ ] Full quality at 1920 x 1080 on this M5, plugged in and cool: median at most 15 ms at noon, golden hour, night,
  rain and night rain. Lite: at most 10% slower than its baseline.
- [ ] Performance is measured in alternating before and after pairs, at least two each way, with nothing else on the
  GPU.
- [ ] If the 15 ms limit costs a clearly better picture, meet the limit and report the alternative with its cost.

**Night is probably over the limit already.** [The study](rendering-research.md#checks-and-timing) recorded 14.2,
16.4, 14.1 and 17.1 ms at noon, night, rain and night rain, on battery. A quick set on 24 December, on battery and a
hot machine, read 1.03, 1.13, 1.21 and 1.32 times New York's noon at noon, golden hour, night and night rain. New
York's noon is 12.9 ms when cool, which would put night near 15.6 and night rain near 17. So night must get cheaper,
not just stay level. The water covers more of the frame than anything on land, so count its noise lookups, its loop
over six vessels for every pixel, its walk to the bank and its second traced ray first.

**Record**

- [ ] `docs/sydney/lighting.md`: causes found, changes kept, attempts rejected, measurements, remaining limits.
- [ ] A dated entry in `DECISIONS.md`, and CLAUDE.md and `docs/sydney/rendering-research.md` updated where they are no
  longer true.
- [ ] A local gallery at `review/sydney-light/index.html`. It holds the photographs, so it is never published. Leave
  the older `review/sydney/` alone.

## 8. Practical notes

- **Baseline.** Copy the working tree, or archive `7569e35`, to a temporary directory before the first change. Give it
  its own server and its own build.
- **Power and sleep.** Time only on mains. Tokyo's timings were all taken on battery, and that check stayed unmet.
  Look at `pmset -g batt` early and ask for the charger then, not at the end. Put `caffeinate -is` in front of every
  measuring command.
- **Heat.** Time New York's noon first (12.8 to 12.9 ms when cool) and again between sets. If it reads much higher,
  wait. Rest 55 to 80 seconds before each shot, and reverse the order in every second pair. The user's own windows
  draw on the same GPU: a p90 far above its median means the run was disturbed, so repeat it.
- **Workers.** At most two captures at once. With three, the site lowers its own resolution. Check the canvas is 1920
  x 1080 before comparing. Compare cities one at a time: parallel captures disturb New York's and Paris's light at 40
  frames.
- **Regressions.** Free-running captures differ by thousands of pixels, because antialiasing depends on the frame. On
  the dev server set `window.__real.pipeline.frame = 0` and `pipeline.reset = true`, wait until `frame` reaches 96
  (130 for New York and Paris), and read the canvas. Use `?still` and reduced motion.
- **Sydney moves.** Vessels, wakes, cars and waves depend on time, so lock the clock as well as the frame before
  comparing Sydney with itself.
- Playwright is not in the project. Set `NODE_PATH=/Users/keith/.npm/_npx/e41f203b7505f1fb/node_modules` and
  `CHROME_CHANNEL=chrome`. If that cache is gone, install Playwright in a temporary directory.
- Headless Chrome here renders on the M5's GPU through Metal, so its frame times are real. Check the renderer string.
- Capture with `scripts/shots.mjs --city sydney --settle 2500`. For the phone use `--size 390x844 --query lite`. For
  other moments import `fixClock` and `fixtureRoutes` from that file. Sydney's clock is UTC+11 in December and March
  and UTC+10 in June.
- Run `scripts/bench.mjs` alone. Put timeouts on both (macOS has no `timeout` command). Use your own port: 5173 is the
  user's server, and 5811 to 5815 are left from London's turn.
- `?at=`, `?wx=`, `?cam=` and `?still` work on the dev server only. `scripts/sydney-review.sh` lists close views of
  shells, steps, arch, city and The Rocks.
- Leave `AGENTS.md` alone. Do not commit, push or deploy.
