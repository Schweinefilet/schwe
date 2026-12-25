# Mecca's light

How the photographic Mecca is lit, what was wrong with it, and what was measured. Work done on 24 December 2026 on top of
commit af7be2a, following [the brief](lighting-goal.md). The settings are `LIGHTS.mecca` in src/city/real/cityLight.js, which all six
cities now share. The rest is in mecca.js, haram.js, precinct.js, horizon.js, materials.js, detail.js and RealCity.jsx. The
before, after and reference pictures are in review/mecca-light/index.html, which is local only because it holds the photographs. It
replaces what [rendering-research.md](rendering-research.md) said about light.

## Causes and changes

| Fault | Cause, as confirmed | Change |
| --- | --- | --- |
| A see-through tower and a pink veil at golden hour and sunset | Haze began at the lens and was densest under a low sun | Haze starts at 2,300 m, behind the tower. In all 134 frames of the sweeps the tower is at most 0.29 times as bright as the sky beside it |
| Shaded walls lifted flat and grey | The ground's reflection was raised for Mecca alone (0.27) and the bounce multiplied by 1.55 | Both are gone. The bounce comes from the sunlit marble and ground in the light volume |
| Every surface lit its own way | The precinct, tower and hotels were painted with light of their own | They take the same sun, shadow, sky, bounce and lamps as the city. Paint gives way to light. Bulbs, the dial, the green lanterns and the windows keep theirs |
| A roof as bright at night as the court | A constant glow on every piece of the mosque | One map of lamplight is made from the lamps that are drawn: arcades, masts, minaret rings and road lamps (haram.js). Roofs are dark between them |
| Galleries, minarets and hotels unlit by the court | The court shone and lit nothing | The light volume reads that map, so the lit marble lights what stands round it |
| The clock lit nothing | It was a colour on its own face | Three faces and the crown are four green sources, with a halo in rain and fog |
| The valley and the ridges broke the height field | It ran from 0 to 510 m | Heights are kept in metres as half floats, from the lowest valley, 110 m below the court, to the highest ridge |
| Coarse, detached shadows | One map over the whole model | One map fitted to the near view, the clock's crescent and the valley, and a wide one for the ridges. It stays square under an overhead sun |
| Rock like smooth sand, or like snow in rain | Light and dark were painted on, and wet slopes were mirrors | Ridged relief in three sizes that takes the sun, darker gullies, darker granite. Rock seen against the sun is darker. Wet rock stays rough |
| A grey Kaaba at noon | The lens's bloom spread 3.5% of the white marble round it over the cloth | Bloom is a setting. Mecca's is 1.3% |
| Purple twilight, blue fog, violet rain at night | The atmosphere's three wavelengths were shown as red, green and blue | The shared conversion to sRGB, an even sky in fog, and a grey deck under rain |
| Dry-looking roofs in rain | Mirror images on the screen are the ground's alone | Wet roofs pond in patches. After dark they carry the minarets and the clock, worked out from where those stand |

New settings, each with a default that leaves the other cities as they were: `pools`, `near.low`, `halo.orb`, `halo.at`, `bloom` and
`sky.WASH`. In development `?view=` now works for Mecca too, with the precinct, tower, hotels and rock included.

The grade came last and was not changed: contrast 1.04, saturation 1.01. The old exposures and the night sky's multiplier are gone. The
balance under a low sun leans slightly to green, against violet marble.

## Choices

- **The clock's halo** is one round source. Its size is fitted by eye, because no photograph of the tower in rain was found.
- **In fog the tower stays a pale shape,** as in photograph 15. At the reading's visibility it would be gone.
- **Skylights are dark by day** and lit unevenly from the hall below by night, as in photographs 9 and 10.
- **The marble has weathering and a joint every fourth slab.** The pattern is regular, not surveyed.
- **The noon sky is fitted,** as Tokyo's is, but paler and dustier.
- **Fewer hotel windows are lit,** fewer still late at night, so that the floodlights carry the picture.

## Judgement by condition

Numbers are those in [reference.md](reference.md#reference-photographs). None was taken from this viewpoint, and the news pictures have raised contrast.

| Condition | Photograph | Verdict | What still differs |
| --- | --- | --- | --- |
| Noon | 9, 10 | Better. White marble with deep shade under the arches, a dark tower against a bright sky, and rock with form. | 9 has far more small detail on roofs and walls. The shade between the hotels is lighter than in 10. |
| Overhead sun | 8 | Better. Marble is the brightest thing, the arcades are dark, and shadows sit under their casters. | The hills are a warmer sand than the grey rock in 8. |
| Morning | 10 | Better. The sun burns in the corner, the ridges fade in layers and the tower is solid. | 10 is darker and cooler in shade. |
| Golden hour | 17 | Better, and a large change. The pink veil is gone, hotels and minarets are gold, and the shade between them is dark. | 17 looks into the sun and is far more orange. |
| Sunrise | 17 | Better. Gold behind the ridge, light on the eastern hotels, the court in shade. | The glow is smooth. 17 has burning cloud. |
| Sunset | 18 | Better. Last light on the hills and the minarets, a clear sky, no veil. | Shaded marble is still faintly lilac. In 18 the lamps are already lit. |
| Twilight | 4 | Better. Blue without purple, with the court the brightest thing. | In 4 the whole mosque is lit, roofs included. |
| Night | 1, 7 | Better, and the largest change. The court lights the arcades, minarets and hotel fronts, and roofs are dark with pools of light. | In 1 and 7 many more lamps light the roofs, and they are long exposures. |
| Night rain | none found | Better. A green halo, a grey deck, and the clock lying across the wet roof. | The halo's size is a guess. |
| Late night | 7 | Better. The same light with fewer windows. | 7 does not say at what hour it was taken. |
| Overcast | 16 | Better. Dark arches and dull rock give form without shadows. | The nearest picture is of dusk in haze. The sky has little structure. |
| Rain | none found | Better. Dark rock and wet roofs that carry the sky. | The roofs are still pale, close to the brightness of the sky. |
| Snow | none | Slightly better. The tower is solid and the sky even. | It does not snow here. The ground is hardly white. |
| Fog | 15 | Better. An even sky, where it was dark blue above. | 15 is warm dust at a low sun, not fog. |
| Phone, noon | 10 | Better. The desktop's light, with a dark tower. | The sky near the sun is pale and nearly empty. |
| Phone, night | 4 | Better. The court lights the galleries, and the roofs are dark. | As at night. |

None is worse than before.

## Measurements

**Tones,** display luma at percentiles 1, 5, 25, 50, 75, 95 and 99, over rows 540 to 1080. Photographs: the whole frame, or below the
horizon in 17 and 14. They frame different things, so they are a guide.

| | Photograph | Before | After |
| --- | --- | --- | --- |
| Noon | 9: 19 33 68 105 155 230 242; 10: 7 13 29 49 90 205 227 | 39 47 73 107 162 208 211 | 32 43 73 118 209 234 235 |
| Golden hour | 17: 9 33 66 87 117 168 198; 14: 3 18 63 96 152 218 238 | 86 105 131 155 200 212 225 | 28 38 72 108 153 181 217 |
| Night | 7: 1 3 21 65 119 191 228; 1: 0 5 34 60 95 172 215 | 6 7 12 51 152 170 209 | 12 13 20 30 68 189 231 |

Highlights rose and the middle of golden hour fell, both toward the photographs. The darkest 1% at noon is 32 and should be nearer 10 to 20. At
night the middle is darker than in the photographs, which are long exposures.

**Sunlit to shaded,** the same material in sun and shade as the sun-only view sorts them, medians with the sRGB curve undone. "Shade" is
sRGB, and b/g its blue over its green.

| | Before | Shade | b/g | After | Shade | b/g |
| --- | --- | --- | --- | --- | --- | --- |
| Noon, marble | 3.1 | 129 124 132 | 1.06 | 3.5 | 137 135 138 | 1.02 |
| Noon, limestone | 6.0 | 67 64 67 | 1.05 | 7.7 | 76 73 76 | 1.04 |
| Noon, rock | 4.1 | 58 60 72 | 1.20 | 7.7 | 55 57 63 | 1.11 |
| Golden hour, marble | 1.1 | 206 198 199 | 1.01 | 1.2 | 170 165 164 | 0.99 |
| Golden hour, limestone | 1.1 | 202 187 181 | 0.97 | 2.3 | 142 133 129 | 0.97 |
| Golden hour, rock | 2.0 | 141 125 126 | 1.01 | 11.2 | 55 51 53 | 1.04 |
| Summer golden hour, marble | 1.6 | 199 191 190 | 0.99 | 3.6 | 125 124 126 | 1.02 |
| Summer golden hour, limestone | 2.2 | 175 149 136 | 0.91 | 6.7 | 100 86 74 | 0.86 |
| Summer golden hour, rock | 2.6 | 139 126 126 | 1.00 | 24.1 | 44 40 41 | 1.02 |

In photograph 9 the marble roof is 242 241 237 and shaded marble walls are 98 100 110 and 117 115 120: 6.8 and 5.1. The same two surfaces here,
roof and gallery wall, went from 3.1 to 5.7. The marble rows above are lower because sunlit marble also lights the shaded roofs beside it. A
red-brown hotel in 9 is 167 157 146 in sun and 111 102 101 in shade. No photograph gave a usable pair at golden hour.

**The lamps, on and off,** at 18:38 UTC on 17 December. Linear light, white being 100. "Off" leaves the bulbs drawn and takes away the light they throw.

| | Dry: on | off | times | Rain: on | off | times |
| --- | --- | --- | --- | --- | --- | --- |
| **Court, galleries and minarets** | | | | | | |
| Court arcade | 63.91 | 0.76 | 84.34 | 42.51 | 1.02 | 41.76 |
| Kaaba, near face | 3.91 | 0.40 | 9.86 | 2.72 | 0.67 | 4.08 |
| Minaret, foot of a tier | 20.60 | 0.66 | 31.17 | 11.15 | 0.71 | 15.68 |
| Minaret, top of a tier | 9.04 | 0.65 | 13.98 | 5.42 | 0.93 | 5.86 |
| Roof 15 m from the court | 7.36 | 0.82 | 8.96 | 3.88 | 0.88 | 4.43 |
| Roof 60 m | 1.29 | 0.71 | 1.83 | 1.07 | 0.73 | 1.47 |
| Dome of the north hall | 1.54 | 0.70 | 2.19 | 1.20 | 0.76 | 1.57 |
| Hotel front, west | 6.08 | 1.41 | 4.31 | 3.21 | 1.33 | 2.41 |
| Far block (control) | 4.82 | 4.60 | 1.05 | 3.57 | 3.47 | 1.03 |
| **Clock** | | | | | | |
| Ledge under the dial | 1.78 | 1.46 | 1.22 | 6.96 | 1.46 | 4.75 |
| Tower front, 60 m below | 2.12 | 2.03 | 1.04 | 4.19 | 1.60 | 2.62 |
| Tower front, 200 m below | 1.75 | 1.73 | 1.01 | 2.03 | 1.50 | 1.35 |
| Hotel tops beside | 1.67 | 1.65 | 1.01 | 3.06 | 2.62 | 1.17 |
| Roof | 7.36 | 6.86 | 1.07 | 3.88 | 3.64 | 1.07 |
| Far block (control) | 4.82 | 4.78 | 1.01 | 3.57 | 3.51 | 1.02 |
| **Street lamps** | | | | | | |
| Lit road, east | 1.54 | 1.11 | 1.39 | 1.49 | 1.15 | 1.29 |
| Hotel over the road | 7.61 | 7.61 | 1.00 | 3.69 | 3.68 | 1.00 |
| Road by the hotels | 2.19 | 1.12 | 1.96 | 1.92 | 1.37 | 1.40 |
| Court (control) | 63.65 | 63.64 | 1.00 | 50.75 | 50.75 | 1.00 |

**Sunrise to sunset,** every 20 minutes on 17 December, 20 March and 21 June, every 5 from 05:00 to 06:00 UTC on 17 December, and every 5
from 09:00 to 09:40 on 28 May: 134 frames.

| Check | Worst frame |
| --- | --- |
| Marble at white | none |
| Pixels at 1 of 255 or below | none. Two frames had one such pixel 64 frames after the clock was moved, and none when read again at 96 |
| Step between rows of open sky | 1.0 of 255 |
| Violet: how far green falls below both red and blue | 6 of 255, on shaded marble |
| Tower against the sky beside it | 0.29 times as bright |
| The sun crossing overhead, change in any 20-pixel block in 5 minutes | 29 of 255, where the shadow behind a minaret's base lengthened. The other steps are 13 to 19 |
| The Kaaba | the darkest thing round the court in every frame, by at least 14 of 255 (37 against 51, on a June evening). Its own luma runs from 5 to 39 |

After dark the dark hills are darker than the Kaaba, and in night rain so are the unlit roofs (28 against 33).

**Shadows,** in the sun-only view and at 100%: they meet the Kaaba, arcades, minarets, domes, tower and hotels. No acne, gap, terrace, change
between the two maps or edge at the model's boundary was seen.

**Drift, 10 seconds.** A pixel pops when its luma jumps by 16 levels and returns in consecutive frames. Pixels per million:

| | Louvres | Hotels | Marble joints | Court | Minarets | Town |
| --- | --- | --- | --- | --- | --- | --- |
| Noon, before | 219, 204 | 103, 99 | 82, 95 | 782, 767 | 281, 265 | 89, 84 |
| Noon, after | 54 | 127 | 27 | 401 | 415 | 165 |
| Night, before | 68, 66 | 909, 884 | 18, 17 | 1,452, 1,471 | 1,156, 1,144 | 1,915, 1,857 |
| Night, after | 0 | 154 | 0 | 222 | 99 | 377 |

**At noon the minarets, the hotels and the town pop slightly more than before.** Their edges now stand against brighter marble and darker shade, so the
same half-pixel movement crosses 16 levels more often. It is at most 0.04% of those pixels, and it is not visible at normal size.

**Weather easing in.** When the reading changes from clear to rain or fog, 90% of the change in brightness is over in 0.3 to 2.7 seconds, spread over many
frames. The largest step in mean luma between two frames at noon is 8 to 11 for rain, where it was 21, and 14 to 17 for fog, where it was 15.

**Frame time: preliminary.** One pair of runs for each condition on an Apple M5 on mains, 1920 × 1080, median milliseconds. They were taken before the mirror images
on wet roofs were added, so the formal run of alternating pairs on the final code is still to be done. The limits are 13 ms, and 7.5 ms for lite.

| | Before | After | Lite, before | Lite, after |
| --- | ---: | ---: | ---: | ---: |
| Noon | 8.2 | 8.3 | 5.3 | 5.7 |
| Golden hour | 8.5 | 8.6 | 5.4 | 5.9 |
| Night | 7.8 | 8.0 | 5.2 | 5.7 |
| Rain | 8.5 | 8.0 | 5.1 | 5.4 |
| Night rain | 8.4 | 8.5 | 5.1 | 5.7 |

**The rest of the site.** New York, London, Paris, Tokyo and Sydney, and the plaster studio for all six cities, at noon, golden hour, night and
rain: 44 scenes, two baseline runs and one of this work. All 20 photographic scenes are the same in every pixel, and so are 17 of the
plaster ones. The plaster New York at night differs by 0.0003 of 255, and by 0.0004 between the two baseline runs. The six plaster scenes in
rain have random drops. With the drops seeded and the clock stepped by frame, runs of this work and of the baseline matched exactly in
New York, London, Tokyo and Mecca, and lay within the baseline's own spread in Paris and Sydney.

`npm test` runs 108 tests, ten of them new. `npm run build` and the browser checks in scripts/smoke.mjs pass.

## Tried and removed

- **Lamps half as strong again.** The court went to a flat white and lost its form.
- **Sharp ridges in the rock.** Under a low sun they read as zebra stripes, and in rain as snow.
- **A wide wash of glare round the sun,** as in Tokyo. On a phone it turned the whole noon sky grey.
- **A halo twice as strong.** It hid the dial.
- **A darker cloth for the Kaaba at noon.** It changed almost nothing, because the grey came from the bloom.
- **Glossy wet rock and paving.** Slopes flashed white.
- **Mirror images on the domes.** The clock appeared on their caps as if they were flat.
- **The old multipliers** on exposure, ground reflection, bounce and night sky.

## What is still off

- Roofs and walls lack the small things photographs are full of: plant, rails, drains and stains.
- Shaded marble is faintly lilac at sunset.
- Wet roofs by day are too pale, and an overcast sky has little structure.
- Lamp pools carry no shadow of what stands beside them. The mirror images on wet roofs ignore anything in between.
- The clock's light is weak in dry air: 22% on the ledge under the dial, 7% on the roof. Its brightness is not published.
- No photograph was found of this view in rain, in night rain, in snow or under plain cloud. Wikimedia Commons was searched on 24 December and
  returned none, then refused more requests.
- The old path for cities without an entry in `LIGHTS` is now unused. It was left in place.
