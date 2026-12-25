# Mecca: light, shadow and shading

The brief for making the photographic Mecca (`src/city/real/`) read as a photograph through its light alone. Written
2026-12-24, as the last of six, after New York ([study](../new-york/lighting.md)), London
([study](../london/lighting.md)), Paris ([study](../paris/lighting.md)), Tokyo ([study](../tokyo/lighting.md)) and
Sydney ([brief](../sydney/lighting-goal.md), [study](../sydney/lighting.md)). It rests on this evening's noon and night
captures at 1920 x 1080, the review set of 17 December, the reference photographs and a reading of the renderer.
Mecca has not changed since that set: its pixels match in every regression run. Nothing here was tried in a scratch
copy, so causes marked "from reading" are leads and not findings.

The code described is commit `af7be2a`, which has Sydney's light. Start from the working tree as you find it.

## 1. The target

Someone who knows Mecca sees the page and takes it for a photograph from a high floor north of the mosque. After dark
it holds up beside a current game (Cyberpunk 2077, GTA VI): a white court that lights the galleries round it, a green
clock over the valley, lit streets climbing between dark granite ridges. One thing that looks slightly wrong breaks it.

White marble fills most of the lower half of the frame. If it has no form, nothing else saves the picture.

Each time of day should be recognisable from its light with the interface hidden.

## 2. Scope

In scope: sun, sky and ambient light, bounce, shadows, occlusion, how materials respond to light, haze as it affects
light, the colour and brightness of sky and clouds, night lighting, exposure, grade and tone curve. Desktop and the lite
(phone) version.

Fixed:

- **No people, in any mode:** no figures, crowds, silhouettes, or particles or dots that stand for them. Many
  photographs of the court are full of people, and the court's texture in them is a crowd. Take marble and light from
  them, never that texture. Lamps, sparkle and noise on the court must not read as a crowd either.
- Camera, framing, drift, geometry (precinct, tower, hotels, relief, buildings, trees), map data, the interface and its layout.
- No lettering or imitation of it on the Kiswah's band or the clock's tympana. The Kaaba stays dark and plain, and
  nothing is projected on it or on the tower.
- The clock's hands, faces and green night light, the minarets' green lanterns, and where the lamps are. How bright and
  how coloured a lamp looks may change.
- The plaster studio (`?real=0`), which shares the precinct and the tower, and the other five cities. They must look
  the same afterwards.
- The rules in CLAUDE.md, above all: no invented data, no AI-generated images, no real brand on a sign, one weather
  reading, no hard cuts, no per-frame React state, a static scene whose shadow map is redrawn only when the sun or the
  city changes, phones get a lighter version and never a broken one, credits (the Copernicus DEM included) stay on screen.
- The existing dependencies. No post-processing library.

Procedural colour and pattern on rock, marble and facades may change where they stop the light from reading. Shapes may
not. If something out of scope holds the picture back, write it in the final report and carry on.

## 3. How Mecca differs from Sydney

| | Sydney | Mecca |
| --- | --- | --- |
| Lens bearing, desktop and phone | 279, 314 | 168, 177 |
| Vertical field | 43.5°, phone 57° | 59°, phone 84° |
| Camera height above the court | 100 m, phone 205 m | 189 m, looking 1° down |
| Subject | Shells 0.63 km away | The Kaaba 0.63 km away, the clock 1.10 km, its crescent 601 m up |
| Midday sun | Behind the lens | In front of it, behind the tower, from autumn to spring |
| Ground | Hills to 93 m | Ridges to 649 m above the court, and valleys to 110 m below it |
| Largest surface | Water | White marble and pale roofs. There is almost no water |

Coordinates are metres east (x) and south (z) of the Kaaba. The camera stands at (-154, -586).

**Where the sun stands.** Altitude and azimuth in degrees. The lens looks along 168.

| Shot (UTC) | Altitude | Azimuth | Against the lens |
| --- | --- | --- | --- |
| Sunrise, 17 Dec 03:53 | -0.1 | 115 | Not up yet, and the ridges hide it for longer |
| Morning, 17 Dec 05:36 | 20.1 | 127 | In the frame, in the top left corner beside the site's name |
| Noon, 17 Dec 09:16 | 45.2 | 180 | Ahead and above: walls that face the lens are in shade |
| Afternoon, 17 Dec 11:40 | 33.3 | 220 | From the right, ahead |
| Golden hour, 17 Dec 14:14 | 5.1 | 243 | From the right |
| Sunset, 17 Dec 14:42 | -0.4 | 245 | Just set |
| Twilight, 17 Dec 15:02 | -4.6 | 247 | The glow is outside the right edge |
| Summer noon, 21 Jun 09:24 | 88.0 | 350 | Straight up |
| Summer golden hour, 21 Jun 15:28 | 7.3 | 292 | Behind the right shoulder: the one shot here in which the tower's near face takes the sun |

- **On 28 May and 15 July the noon sun comes within 0.1° of straight overhead,** and the Kaaba casts no shadow. It is
  the famous fact about this place's light. Test 28 May at 09:18 UTC: walls take only sky and bounce, and shadows
  shrink to what overhangs. A shadow camera pointing straight down must not flip or lose its up vector.
- **The sun's disc is in the desktop frame on 58 mornings a year,** from 22 November to 20 January, about 05:10 to
  05:50 UTC, high at the left edge. It never enters the phone's frame. The interface darkens that corner, so look at the canvas alone too.
- **The ridges decide when light arrives.** At the sunrise and sunset shots nothing is lit by the sun. Move them to the first and last
  minutes in which it reaches the clock, find those by casting against the relief, and take the baseline at the same times.
  The tower catches light while the court is still in shade, and that is worth a picture.
- `scripts/shots.mjs` gives Mecca no snow and no late night, and no overhead sun. Add `snow`, `late-night` (16 Dec 23:00, 02:00
  local) and `zenith` (28 May 09:18), all opt-in.

## 4. What is wrong now

### Seen in the captures

Tones are display luma from 0 to 1 at percentiles 1, 10, 50, 90 and 99. Noon and night are over rows 560 to 1080 at 1920 x
1080. The others are over the same part of the 1440 x 900 review set, whose dark interface gradient lowers them, so use them only
to compare with each other. Take a proper baseline first.

| Condition | Tones | What it looks like |
| --- | --- | --- |
| Noon | `.15 .22 .42 .81 .83` | A flat cyan sky. Roofs, court and minarets are one pale grey-white with no lit and shaded side, and the brightest tenth is all within .02. Hotels are flat brown-grey. Slopes look like smooth sand dunes. |
| Summer noon | `.13 .19 .32 .59 .79` | As noon, with the tower darker still. |
| Morning | `.18 .28 .44 .69 .82` | The sun's disc is a small grey smudge in the top left corner, duller than the cloud beside it. A cream veil hides the left ridges and stops dead at their outline, against saturated blue sky. The roof and tower are grey. |
| Golden hour | `.27 .38 .53 .71 .83` | A pink and grey veil over everything from the near roofs out. The tower, 1.1 km away, is as pale as the ridges. |
| Summer golden hour | `.23 .35 .53 .76 .88` | The best by day: warm hotel fronts. The same veil in front of the tower. |
| Sunrise, sunset | `.32 .44 .61 .75 .87`, `.31 .43 .59 .73 .86` | Mauve milk, hardly any shade anywhere, and a tower that looks transparent. |
| Twilight | `.08 .10 .21 .55 .74` | A saturated royal blue sky (25, 54, 121), brown-black hotels, and a grey roof as if by day. |
| Night | `.03 .03 .21 .65 .82` | The whole mosque roof glows one even grey (169, 162, 153), lit by nothing. The forecourt glows with its grid showing. The hills are flat (8, 8, 8). Hotels are outlined in brown lines. |
| Night rain | `.05 .06 .13 .43 .62` | A purple horizon. Roof and forecourt look dry. |
| Overcast | `.25 .33 .46 .63 .79` | Grey and thin, with little occlusion under arches and balconies. |
| Rain | `.18 .24 .36 .56 .73` | Darker, but roofs reflect nothing. |
| Fog | `.25 .35 .46 .59 .70` | The sky is darker above than at the horizon, and in bands. The tower stays as plain as in haze. |
| Phone | not measured | The same faults, with the court and Kaaba larger and the roof smaller. Check it by itself. |

**Photographs,** the lower 55% of each, luma at the same percentiles. Views differ, so they are a guide.

| | Tones |
| --- | --- |
| Noon, 9 and 10 | `.06 .16 .47 .88 .96`, `.03 .07 .25 .79 .91` |
| Hazy low sun, 15 | `.23 .29 .39 .52 .63` |
| Low sun, 17 | `.03 .17 .34 .60 .79` |
| Dusk, 4 and 20 | `.06 .11 .19 .58 .82`, `.08 .12 .19 .45 .68` |
| Night, 19 | `.01 .04 .13 .33 .60` |

What they show and the render does not:

- By day (8, 9, 10, 12) marble is near white in the sun and falls to a cool mid-grey in shade, with black under the
  arches. Hotels are deep brown in shade. Shadows are hard and nearly black.
- After dark (1, 4, 6, 7, 19, 20) the court is the brightest thing, the open halls glow from inside, warm and cool
  lamps are mixed, light falls off across the roofs, and there are dark roofs between lit ones. The city beyond is dim blue and brown.
- The clock's green reaches its own crown and little else. The tower's shaft is dark (3, 7, 20), not a wall of lit windows.
- In haze (15, 16) the ridges lose contrast in steps and the tower stays darker than the sky behind it.

### Found in the code, from reading

Places are given by name, because lines will move.

1. **The mosque's glow is paint.** Precinct pieces carry a `lamp` colour each (`wash` is .46, .43, .38), added as
   emission. The court adds `uNight` x (.78, .76, .72) and the forecourt `landC` x .37, in `MECCA.marble`. None of it
   comes from a lamp, falls off or lights its neighbour. This is why the roof is one grey at night.
2. **Mecca is the last city on the generic path.** `LIGHTS.mecca` does not exist. So it still has the wavelengths shown as
   colours (purple dusk), `skyglow` of up to 4.6 on the night sky, haze that starts at the lens, shaft loss taken out of the
   finished colour, occlusion on the finished pixel, and one shadow map over a 4.8 km square model.
3. **Bounce is faked three times:** a ground albedo of .27, .23, .18 in `look.js`, `bounce *= 1.55` in
   `materials.js`, and the `bounce` and `side` block beside it. The shared volume works out the same light. When it goes in, all
   three must come out, or the shaded hotels will be lit twice.
4. **The landmarks have their own light.** `architecture.js` tints their sky light and scales their sun, and
   `precinct.js` replaces those constants with its own (1.52, 1.55, 1.63 and .23).
5. **Hand-set numbers stand in for light:** `exposure` 1.13, `dayExposure` 1.11, `skyglow` and the balance in
   `STYLES.mecca`.
6. **Slopes read as dunes** because rock takes a broad, soft normal and one warm ramp, with no occlusion in the gullies. Judge this
   again after the shadows and the sky are right.

### Traps in the shared code

- **The precinct's shader is spliced in by exact text.** `precinct.js` replaces `lamp + diffuseColor.rgb`,
  `vec3(0.76,0.82,0.91)` and `uDirect * 0.25`. A shared detail material leaves that whole block out
  (`m.userData.shared` in `architecture.js`), so the replacements find nothing and fail silently. The clock would go dark, the hotel
  windows would vanish, and the Kaaba would lose the .025 that keeps its cloth black. Sydney's shells had
  the same trap: see `shellMaterial` and `SHELL_NIGHT`. The studio still needs the old route.
- **The volume is too low.** Its top layer is at 346 m. The clock is at 447 m, the crescent at 601 m and some ridges
  higher. Decide what lights a point above it, and make the join invisible.
- **The height texture cannot hold this relief.** `landField` in `detail.js` stores roofs and land in 8 bits at 2 m a step,
  so 510 m is the most it holds, and a height below zero wraps round to a tall one. Mecca's grid runs from -110 to +649 m. The land channel is
  divided by `relief`, 102 for Sydney: at 650 each step is 2.5 m, which will show as terraces in the shading of a flat
  valley floor. It needs an offset and more bits, or its own texture.
- **The field is 8.2 km across and the ridges in view go on to 12.** Fade its edge.
- **The volume does not know the landmarks.** `roofField` reads the city's mesh only. The mosque, minarets, Kaaba and seven
  towers are separate geometry. Rasterise the halls, hotels and the tower into the field. Leave the court open, and do not
  fill the arcades solid.
- **Shadows.** `near.top` must hold 601 m. At golden hour the tower's shadow is 6.7 km long. The ridges must cast, as Sydney's
  hills do (`land`), or they stay lit after the sun has gone behind them. `shadow-normalBias` is .7 here and 2.5 elsewhere.
- **Tower-top lamps.** `lampMap` skips lamps under 6 m and `pool()` ends at 26 m, both counted from the ground. The
  arcades' lamps stand on three floors, up to 21.5 m, and the clock at 447 m needs a source of its own, as Skytree has.
- **`uCoastal` and `openSky`.** Mecca sets both. Tokyo's sky settings are now in `OPEN_SKY`, and a city's `sky` overrides them. Fit
  Mecca's to its own photographs: a desert sky is paler and dustier than Tokyo's in winter.
- **The court is drawn in the ground pass** so that wet slabs can reflect the architecture. Keep that. The halls and galleries are in
  the buildings pass, and the two must meet in the same light at the foot of the arcade.
- **Sheen after rain** (`st.sheen` in `RealCity.jsx`) is Mecca's own and feeds `uWetness`. Keep it working.
- **Tests hold today's state:** `test/mecca.test.js` finds shapes by `customProgramCacheKey` and reads the dial's shader,
  `test/tokyo-light.test.js` asserts that Mecca is not near, and `test/tokyo.test.js` pins which cities have `openSky`. Change them on
  purpose, for what is now true.
- **Dead code.** Once Mecca moves, no city is left on the generic branch. Remove what is dead only if every
  other city stays the same to the pixel. Otherwise leave it and say so.

Replace name checks with settings where two cities now share a behaviour. Do not add another copy.

## 5. How to work

**Fix causes in this order,** because each step changes what the next one should be:

1. Reference photographs and measurements.
2. The balance of sun, sky and bounce in linear light, with the grade off. The visible sky must agree with it.
3. Marble and pale stone: how bright in the sun, how cool in shade, and what they throw up on the arcades, the minarets and the hotels.
4. Shadows: the galleries, the Kaaba and the minarets first, then the tower, then the ridges.
5. Occlusion and bounce: under the arches, inside the galleries, between the hotels, in the gullies.
6. Material response: polished marble, rough cloth, gilt, limestone, tinted glass, granite.
7. Haze, light shafts and weather.
8. Night and twilight: the court's and galleries' lamps as light that falls off, then the clock, the minarets, streets and
   windows.
9. Exposure, tone curve and grade, last and lightly.

A grade that hides a lighting fault is not a fix. When a physical term goes in, remove the multiplier it replaces.

**One light for everything.** Buildings, mosque, Kaaba, minarets, tower, hotels, trees, rock and ground take the same
sun, shadow, sky, bounce and lamps. Test it where the arcade meets the court, where a minaret meets the roof, where a hotel
meets its slope, and where the near model meets the surroundings.

**The Kaaba** is the darkest thing in the brightest place. It must stay black cloth and still have a lit and a shaded side,
a soft shadow or contact on the marble, and a gold band that catches light. Check it at 100% in every condition.

**References.** They are in `review/mecca/ref/` on this machine, with addresses in `sources`. They are press and agency
pictures under copyright: look at them, measure them, never ship them, and keep any gallery that shows them local.
[reference.md](reference.md) credits none by number, so add a table for those you use. The nearest matches: 9 and 10 for
noon from the north; 8 and 12 for marble in full sun; 14 for the ridges; 15 and 16 for haze; 17 for a low sun; 4, 18, 20
and 21 for dusk; 1, 3, 6, 7 and 19 for night; 26 and 28 for the clock by day. Many are contrast-stretched by their
papers, and 8, 9, 10 and 12 show construction that is over, so take light from them and not form. Look on Wikimedia Commons, a
few seconds apart because it returns 429 and "too busy", for: this view at noon, the court wet with rain, overcast, and
the city late at night. Credit additions in the same table.

**One change at a time.** Capture before and after, open both at full size, crop to 100%, and say what is better and
what is worse. Keep it only if it is better beside the photograph. Record rejected attempts and why.

**Debug views.** Extend the dev-only `?view=` to Mecca, with the precinct, the tower, the hotels and the rock included. It must
not work in a build.

**Techniques worth considering.** Options, not a checklist:

- The court and galleries as a few wide sources in the volume, as Sydney's shells are, with a map of lamp pools for what
  stands close to them.
- Sunlit marble as a source of bounce of its own. At noon from autumn to spring it is what lights every face in view.
- The clock's faces as wide green sources above the volume, weak at the ground and stronger in rain and fog. `halo`
  does this for Skytree.
- Windows lit fewer and dimmer, with the floodlights carrying the form.
- Rock shaded by its curvature and by the sky it sees.

**Already tried and removed** elsewhere is listed at the end of each city's study. Read all five first. The likeliest to be repeated: the raw
sky cube as the visible sky, haze that begins before the subject, wide glows round the sun in all directions, a constant fill on a lit
landmark, very smooth wet films, and more than one lamp sample on phones.

## 6. What each condition must show

- **Noon:** hard light from ahead. White roofs with crisp dark shadows falling toward the lens, bright marble that keeps
  its joints, hotels in warm brown shade lifted by the floor, a pale sky that deepens upward.
- **Overhead sun:** hardly any shadow, balconies and cornices striping the walls beneath them, the Kaaba with none at all.
- **Morning:** a sun too bright to look at in the top left corner, rims on the minarets, shadows falling toward the lens, ridges
  in haze that thickens with distance.
- **Golden hour:** warm light from the right across hotels, domes and minarets, blue shade between them, the tower
  solid and darker or lighter than its sky but never transparent.
- **Sunrise and sunset:** the clock in the sun and the court in shade, clearly unlike each other.
- **Twilight:** deep blue without purple, the court newly the brightest thing, ridges still readable.
- **Night:** a white court that lights its arcades and the Kaaba's edges, dark roofs with pools of light, a green clock, streets
  climbing the slopes, ridges just separate from the sky.
- **Night rain:** wet marble that carries the arcades, minarets and clock in long reflections. The most striking of the set.
- **Late night:** fewer windows, the court still lit.
- **Overcast:** soft and directionless, with form from occlusion in the arches.
- **Rain:** dark wet stone and polished marble that mirrors the sky, runoff-dark rock.
- **Snow:** roofs and ridges brighter than walls. It never comes here. It must only be right.
- **Fog:** an even sky and layers that fade. At the reading's true visibility the tower may be gone. If you keep a faint
  shape, record that as a choice.
- **Phone:** the same light with fewer samples. The court and the Kaaba are large here, so their faults are too.

## 7. Done means all of this

**Picture**

- [ ] For each of these sixteen, before, after and reference opened side by side and judged, with one sentence on what
  still differs: noon, overhead sun, morning, golden hour, sunrise, sunset, twilight, night, night rain, late night, overcast, rain,
  snow, fog, phone noon, phone night. Where no reference can be found, say so.
- [ ] Tones for reference, before and after at noon, golden hour and night, with the interface and the sky masked.
- [ ] Sunlit-to-shaded ratios in linear light, and the shade's blue over green, at noon, golden hour and summer golden hour, on marble,
  limestone and rock. Compare the same material in sun and in shadow. Photographs are tone-mapped, so theirs are approximate.
- [ ] Luminance with the court's and galleries' lights on and off, on the arcade, the Kaaba, the nearest minaret, the roof
  and a hotel front, with a far block as a control. The same with the clock's light, dry and in rain.
- [ ] From sunrise to sunset at least every 20 minutes on 17 December, 20 March and 21 June, every 5 from 05:00 to 06:00 UTC on 17
  December, and every 5 from 09:00 to 09:40 on 28 May: marble clipped in at most 0.5% of the mosque's pixels, no black
  pixels, no straight edge at the horizon, no violet stain, no jump in the shadows as the sun crosses overhead, and the tower's
  shaded faces darker than the sky behind them. The sun's disc and its glints may clip.
- [ ] The Kaaba darker than everything round it in every one of those frames, and never flat black.
- [ ] At 100% crop shadows meet the Kaaba, arcades, minarets, domes, tower and hotels, with no acne, gaps or steps, no
  visible change between maps, no terraces in the valley floor and no edge at the model's boundary or the volume's top.
- [ ] No crawling, flicker or ghosting over 10 seconds of drift, day and night. Watch the roof's louvres, the hotels' fins, the marble joints,
  the lamps and the minarets' galleries. Give the share of pixels that pop, before and after.
- [ ] No people and nothing that suggests them, checked at 100% on the court, galleries and forecourts in every condition.
- [ ] Changes of sun and weather still ease in.

**Engineering**

- [ ] `npm test` and `npm run build` pass. New tests cover the new calculations: relief below zero and above 510 m, light above
  the volume's top, and the clock and cloth surviving the shared material.
- [ ] `scripts/smoke.mjs` passes against the dev server, including GPU resource counts after repeated city changes.
- [ ] New York, London, Paris, Tokyo, Sydney and the plaster studio (Mecca's included) match their baseline captures at noon, golden
  hour, night and rain. Two baseline runs define the noise. In Sydney's turn all 13 scenes compared matched in every pixel.
- [ ] Full quality at 1920 x 1080 on this M5, plugged in and cool: median at most 13 ms at noon, golden hour, night, rain and
  night rain. Lite: at most 7.5 ms. Mecca was the cheapest city on 17 December, 8.0 to 9.1 ms and 5.2 to 5.5 in lite, so it will get slower. Report by how
  much and say what the time bought.
- [ ] Performance is measured in alternating before and after pairs, at least two each way, with nothing else on the GPU.
- [ ] If a limit costs a clearly better picture, meet the limit and report the alternative with its cost.

**Record**

- [ ] `docs/mecca/lighting.md`: causes found, changes kept, attempts rejected, measurements, remaining limits.
- [ ] A dated entry in `DECISIONS.md`, and CLAUDE.md and `docs/mecca/rendering-research.md` updated where they are no longer true.
- [ ] A local gallery at `review/mecca-light/index.html`. It holds copyrighted photographs, so it is never published. Leave
  the older `review/mecca/` alone.

## 8. Practical notes

- **Baseline.** Copy the working tree to a temporary directory before the first change. Give it its own server and build.
- **Power and heat.** Time only on mains, with `caffeinate -is`. New York's noon is the control: 12.8 to 12.9 ms when cool. Rest 55 to 80 seconds
  between shots and reverse the order in every second pair. A p90 far above its median means the run was disturbed.
- **Captures.** At most two at once. With more, or with cold shaders, the site lowers its resolution: check the canvas is 1920 x 1080 and
  retake what is not. Compare cities one at a time.
- **Frame-lock them.** On the dev server set `window.__real.pipeline.frame = 0` and `pipeline.reset = true`, wait until `frame` reaches 96 (130 for New
  York and Paris), and read the canvas. Use `?still` and reduced motion. In a sweep that moves the clock inside one page, 48 frames were
  not always enough for Sydney: read a frame that fails again at 96 before believing it.
- **The clock's hands and the clouds depend on time,** so lock the clock before comparing Mecca with itself.
- **Close views** for judging materials are in `scripts/mecca-review.sh`.
