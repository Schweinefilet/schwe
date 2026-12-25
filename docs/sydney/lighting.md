# Sydney's light

How the photographic Sydney is lit, what was wrong with it, and what was measured. Work done on 24 December 2026 on top of
commit 7569e35, following [the brief](lighting-goal.md). The settings are `LIGHTS.sydney` in src/city/real/cityLight.js, which
New York, London, Paris and Tokyo share. The rest is in sydney.js, quays.js, opera.js, horizon.js, materials.js, detail.js, pipeline.js
and RealCity.jsx. The before, after and reference pictures are in review/sydney-light/index.html, which is local only because
it holds the photographs. It replaces what [rendering-research.md](rendering-research.md) said about light.

## Causes and changes

| Fault | Cause, as confirmed | Change |
| --- | --- | --- |
| A pale arch and glowing towers against a low sun | Haze began at the lens, in front of subjects 0.6 to 1.6 km away | Haze starts at 2,300 m. The arch is darker than the sky behind it in all 129 frames of three days |
| Red gardens at golden hour | The light shafts took their loss from the finished colour | The near cities' path: the loss comes from the beam |
| Straight bands at the horizon | Land and sky were coloured separately, and the veil thinned after dark | One sky for both, meeting from 300 m on |
| A blue harbour in all weather | A body with almost no red under a hand-set blue reflection | A green-grey body, (.013, .050, .060), under the real sky. The tint is gone |
| Water a single flat mirror | The surface was shaded as if level on average | Waves lean toward the lens on average (Cox and Munk 1954), so the sea mirrors the darker sky higher up, and less of it |
| Dark grains on bright water | One scattered ray a pixel flipped between sky and bank. Shadow edges and thin wave troughs did the same | The ray is spread by the waves' real slopes, up and down more than sideways. The shadow's noise turns each frame. Waves fade at three to eight pixels, not two |
| Glitter as a flat white sheet | The sun's lobe was even across the path | Its strength follows crests at least two pixels long, under a low sun only |
| Half-strength shadows over the water | The two shadow maps changed over across 120 m, where the harbour lies | The margin is a setting. Sydney's is 18 m |
| Coarse shadows | One map spread over the whole model | One fitted to the near view and a second for the rest. The hills cast into both |
| Shells, podium, bridge, vessels, cars and trees lit apart from the city | Each had its own light and multipliers | All take the same sun, shadow, sky, bounce and lamps. The shells' 1.42 and 3.2 gains and brown springing are gone |
| The volume thought Sydney was flat | Heights were counted from the sea | Heights are counted from the land, up to 93 m |
| Purple twilight | The atmosphere's three wavelengths were shown as red, green and blue, and the night sky was multiplied by up to 6 | The shared conversion to sRGB. The multiplier is gone |
| Shells, lamps and bridge lights lit nothing | They were colours on their own surfaces | Four wide sources stand for the floodlit shells and foyers, in the light volume. One map of lamp pools is baked from the lamps that are drawn |
| Lamp reflections in blotches | A search along the bank for each pixel of water | Each lamp near the water draws one narrow column that follows it, vessels included (quays.js) |
| Fog clear at sea level, dark above | The clear day's haze and gradient were still drawn | An even sky. The scene fades from 350 to 2,700 m |
| Exposure followed a frame that is mostly sky and water | It was metered from the frame's mean | It is metered from the light, with fixed offsets for low sun, dusk and weather |

What the shared code assumed about Tokyo's open sky, its lamp map, the edge between shadow maps and flat ground is now a setting
(`sky`, `lamps`, `near.edge`, `relief`, `smear`, `tower.points`). Each default leaves the other cities as they were.
In development `?view=` shows one term of the light at a time, with the shells, bridge, trees and vessels included.

The grade came last. The old exposure, day exposure and white balance are gone. Contrast is 1.17 and saturation 1.05.

## Choices

- **The shells stay white at night.** Their light comes from the floodlights they already had. No projection or event light is shown.
- **In fog the arch stays a pale shape,** as in photograph 14-1. At the reading's true visibility of 650 m it would be gone.
- **The noon sky is fitted,** as Tokyo's is. Its hue and pale horizon come from the photographs. The city is still lit by the computed sky.
- **The evening glow reaches higher toward the sun** than the computed sky gives, because the low sky cube ended it in a hard rim.
- **A small constant stands in for stray light in the lens by day.** Without it, windows in deep shade printed at zero.
- **Phones keep steeper waves, and keep them farther out.** The limits that stop grains at 1080p left a phone's near water smooth.

## Judgement by condition

Photograph numbers are those in [reference.md](reference.md). Most were taken from the water or the ground, not from this viewpoint.

| Condition | Photograph | Verdict | What still differs |
| --- | --- | --- | --- |
| Noon | 0-0, 0-2 | Better. The harbour has red in it, sandstone and paving are bright, the towers are separate buildings and not a blue patchwork, and the bridge's shadow lies on the water. | Shade is lighter than in 0-0, distant water is greener, and the surface is smoother. |
| Winter noon | 0-2 | Better. One shell shades the next, granite is grey, and the towers have a lit and a shaded side. | The water is greener and darker than in 0-2. |
| Golden hour | 19-1 | Better. The veil is gone, the gardens are green, and towers and arch stand dark against a warm sky. | 19-1 has the sun behind the lens. The glow is wide and smooth, and the thin clouds vanish in it. |
| Sunrise | none from here | Better. Warm light on shells, pylons and the towers' edges against cool shade, unlike golden hour. | The near water is darker and greyer than the sky suggests. |
| Winter sunset | 10-3, 10-0 | Better, and the largest change. The arch is a dark lattice, the sun sits on its crown, and the glitter breaks up toward the lens. | 10-3 has burning cloud; this sky is almost bare. The pylons have little bright rim. |
| Twilight | 12-1, 12-2 | Better. Blue without purple, with the shells, the forecourt and the pylons newly lit. | 12-1 is violet, under cloud lit from below. The sky here is more even. |
| Night | 13-1 | Better. The forecourt and broadwalk are lit, the steel is dark, and the far shore is visible. | In 13-1, a long exposure, the water carries far more light. Here the near water is almost black. |
| Night rain | none found | Better. Wet paving carries the shells' light under a grey deck. | The water is nearly black, and the reflections are short. |
| Late night | none found | Better. Fewer windows, with the shells, streets and roofs still visible. | The sky is a shade bluer than at eleven. |
| Overcast | 20-1, 21-0 | Better. A grey harbour, form from occlusion, no haze over the city. | The water is darker than in both, and the sky has none of their structure. |
| Rain | 21-0, 21-1 | Better. Dark grey-green water, dull shells and wet paving, as in 21-1. | The sky is even. Puddles on the forecourt still have fairly clear edges. |
| Snow | none | Better. Roofs and gardens are brighter than walls, over grey water. | It never comes here, so nothing could be compared. |
| Fog | 14-1, 14-3 | Better. An even sky, and layers that fade from the foreground. | 14-1 is greener. The near water is dark for so bright a fog. |
| Phone, noon | 0-2 | Better. The desktop's light, with ripples kept. | Its near water has less texture than before. |
| Phone, night | 13-1 | Better. The forecourt, the seawall's lamps and the pylons are lit. | The lower third is almost black. |
| Phone, winter sunset | 10-3 | Better. A dark arch on a gold sky, where it was pink on blue. | The sun is just outside the frame, so the glitter runs down the edge. |

None is worse than before.

## Measurements

**Tones,** display luma at percentiles 1, 5, 25, 50, 75, 95 and 99, over rows 440 to 930. Photographs: everything below their horizon. They
frame different things, so they are a guide.

| | Photograph | Before | After |
| --- | --- | --- | --- |
| Noon | 0-0: 2 18 64 75 96 201 251 | 26 43 57 66 76 119 195 | 31 53 77 85 97 166 227 |
| Golden hour | 19-1: 2 24 68 103 182 225 251 | 56 88 122 143 179 230 240 | 16 24 47 59 92 166 189 |
| Night | 13-1: 5 10 26 52 86 184 247 | 6 9 10 12 20 73 173 | 11 11 13 14 21 101 197 |
| Noon, water only | | 46 49 53 59 64 68 71 | 66 68 72 77 80 83 84 |
| Golden hour, water only | | 83 92 111 124 135 147 155 | 34 38 45 49 54 61 65 |
| Night, water only | | 9 9 9 9 10 15 25 | 11 11 12 13 13 14 15 |

Noon's middle and highlights moved toward 0-0, and its shade moved away: the darkest 1% is 31 and should be near 2.

**Sunlit to shaded,** the shells, as medians of the brightest 15% and of the 5th to 20th percentile, with the sRGB curve undone.

| | Photograph | Before | After |
| --- | --- | --- | --- |
| Noon | 63.5 (0-0) | 22.7, shade 45 51 60 | 12.6, shade 73 75 75 |
| Winter noon | none | 12.6, shade 61 68 79 | 11.5, shade 67 77 84 |
| Golden hour | 49.9 (19-1) | 4.9, shade 115 100 100 | 14.9, shade 43 40 40 |

At golden hour the ratio tripled. **At noon it fell, away from the photograph.** The shade here is mostly the glass in the shells' mouths, which
now mirrors a real sky and the sunlit podium. A camera's curve also deepens the photographs, so their ratios are too high.

**The harbour,** median sRGB near the lens and in mid-channel.

| | Photograph | Before | After |
| --- | --- | --- | --- |
| Noon | 35 74 92; 65 105 140 (0-0) | 0 58 86; 34 88 107 | 32 76 97; 60 108 122 |
| Overcast | 68 78 78; 99 110 120 (20-1, taken from the water) | 59 95 118; 101 124 137 | 41 53 62; 54 67 75 |

**Light from the shells at night,** mean luma at 11:00 UTC on 16 December. Before, they lit nothing but themselves and their reflection.

| | Lights on | Lights off | Shells removed too |
| --- | --- | --- | --- |
| Forecourt | 34.9 | 15.6 | 15.5 |
| Broadwalk | 136.6 | 100.3 | 99.4 |
| Water in front | 87.6 | 81.7 | 35.5 |
| A far block, a control | 48.6 | 48.1 | 47.3 |

So the shells brighten the forecourt 2.2 times and the broadwalk 1.4 times. The water in front is 2.5 times brighter for them, nearly all of it
their mirror image.

**Sunrise to sunset,** every 20 minutes on 16 December, 20 March and 21 June, and every 5 from 05:20 to 07:00 UTC in June: 129 frames.

| Check | Worst frame |
| --- | --- |
| Shells and granite at white | none |
| Towers at white | 0.2% of the box in one frame, 16 December 08:20 UTC, the sun's own disc |
| Pixels at 2 of 255 or below | none |
| Dark grains on the water, per million (limit 500) | 436, on 20 March at 07:20 UTC, where it was 18,264. About 140 of them are a vessel's own dark parts |
| Step between rows at the horizon | 9.1 of 255 |
| Arch against the sky | darker in every frame |

Frames were read 48 frames after the clock was moved. Seven did not pass then, six for grains and one for a single dark pixel. All seven passed
when read again at 96, because the reflections had not settled after the jump. The page's own clock never jumps.

**Shadows,** in the shadow view and at 100%: they meet the shells, podium, pylons, deck and trees. No acne, gap, change between the two maps or edge
at the model's boundary was seen.

**Drift, 10 seconds.** A pixel pops when its luma jumps by 16 levels and returns in consecutive frames. Pixels per million:

| | Hangers | Water | Shells |
| --- | --- | --- | --- |
| Noon, before | 2,931 | 16 | 1,758 |
| Noon, after | 375 | 4 | 0.2 |
| Noon, after, no vessels or cars | 357 | 4 | 0.1 |
| Night, before | 828 | 410 | 1,005 |
| Night, after | 504 | 0.3 | 36 |
| Night, after, no vessels or cars | 507 | 0.2 | 38 |

**Speed.** Headed Chrome's median frame at 1920 x 1080 on an Apple M5, plugged in and cool, two alternating pairs for each row. New York at noon,
the control, stayed between 12.9 and 13.0 ms. The phone version draws at 1686 x 948.

| | Before | After | Phone version, before | after |
| --- | --- | --- | --- | --- |
| Noon | 13.6, 13.7 | 12.9, 12.9 | 7.9, 7.9 | 8.2, 8.2 |
| Golden hour | 14.2, 14.2 | 13.1, 13.1 | 7.9, 8.0 | 8.2, 8.2 |
| Night | 15.8, 15.9 | 14.4, 14.4 | 8.1, 8.1 | 8.5, 8.5 |
| Rain | 13.6, 13.6 | 11.8, 11.8 | 7.8, 7.8 | 7.6, 7.6 |
| Night rain | 16.7, 16.6 | 14.8, 14.8 | 8.4, 8.4 | 8.7, 8.6 |

Night first measured 15.2 ms and night rain 15.5, over the limit of 15. Two changes that leave every capture as it was brought them under: a
mirrored ray is given up once it is higher than the tallest spire (`ceiling`), and the sun's glitter is not worked out without a sun. Night rain
has 0.2 ms to spare.

**The rest of the site.** New York, London, Paris, Tokyo and Mecca at noon, golden hour, night and rain, and the plaster Sydney at noon, golden
hour, night and rain: 27 scenes at 1920 x 1080, two baseline runs and one of this work. In 26 every pixel is the same in all three. The
plaster Sydney in rain has random drops: its mean difference is 0.48 of 255 against the baseline, and 0.73 between the two baseline runs.

`npm test` runs 98 tests, eight of them new. `npm run build` and the browser checks in scripts/smoke.mjs pass.

## Tried and removed

- **The shared 120 m margin between shadow maps.** A low sun's shadows stood at half strength over all the water.
- **Full-length strips for lamp columns.** Too slow, and drawn at noon until the list they were in was fixed. They are 95 m now, and only after dark.
- **Breaking up the glitter under a high sun.** It looked like scum.
- **Glitter from 0.24 to 8.7 times the lobe.** It left 764 dark grains per million in March. From 0.4 it leaves 436 and still breaks up.
- **Taller evening glow in every direction.** It greyed the sunrise.
- **Steeper waves, and troughs of two pixels, at 1080p.** Dark grains again. Phones, with coarser pixels, keep both.
- **Shallower waves against the last grains.** They hardly helped, and the water went flat.
- **A green colour for the shoals.** It drew the shore as a stain.
- **The bank search for lamp reflections.** Blotches.
- **The old multipliers** on exposure, sky and shells, once the light they stood in for was there.
- **A brown underside to the night cloud, and fog as thin as Tokyo's.**

## What is still off

- Shade at noon is lighter than in photographs, and the sunlit-to-shaded ratio on the shells fell.
- Distant water at noon is a little green. Under cloud and in fog the near water is too dark.
- At night the near water is almost black. The long exposures show far more, and no ordinary one was found to settle it.
- At golden hour the glow is wide and smooth, and hides the towers' detail and thin clouds.
- An overcast sky has no structure.
- Paired hangers stand under a pixel apart and look beaded in a still, as they did before. Their geometry was not to change.
- Pools of lamp light carry no shadow of what stands beside them, and the shells' light is as coarse as the volume.
- No photograph was found of this view at sunrise, in snow, in night rain or late at night.
