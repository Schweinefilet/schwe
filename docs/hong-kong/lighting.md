# Hong Kong's light

How the photographic Hong Kong is lit, compared and measured. 25 December 2026, following [the brief](goal.md). The settings are
`LIGHTS['hong-kong']` in src/city/real/cityLight.js. The rest is in hongKong.js, waterfront.js, starFerry.js, harbourCraft.js and lowCloud.js beside it, and in
src/city/hongKong.js for the night. The picture and the data are in [rendering-research.md](rendering-research.md) and [reference.md](reference.md).

Hong Kong went straight onto the path the other cities share: one sun with two shadow maps, the computed sky, a volume that holds sky, bounce and lamplight
between the buildings, one exposure for each moment, and no light painted on by hand except bulbs, windows and floodlights.

## By day

**The sun is ahead of the lens for most of the year.** At midwinter noon it stands 44° up, almost over the Peak, and every wall that faces us is in shade. Three things carry that picture:
haze that starts 1,500 m out and separates the harbour front, the slope and the ridge; glitter on the water; and light thrown back from the streets and the sunlit backs of
the towers. At the June solstice the sun rises and sets behind the lens, and the whole front is lit.

**Glitter** is worked out per wave facet: how many of the facets in a pixel would mirror the sun, and then a chance for each cell of a grid that is never finer than two pixels. Most flashes are faint and a
few are bright.

**Water** is dark green and slightly silty. A shadow on it goes green and not black. Wakes are weak and broken. Mirrored buildings come from the shared screen-space pass, on phones too.

**Forest** is darker than any leaf in it, because its crowns shade each other. Seen against the sun it is darker still.

**The sky** is fitted to the winter photographs: a deeper blue than Sydney's above, paler toward the horizon. A thin cloud used to be lifted to the sky's brightness one colour at a time, so white took the sky's
blue and turned violet at its edge. Here it is lifted as a whole (`whiteCloud`). The other cities keep the old formula, so that they do not change.

## After dark

**Windows.** Offices are mostly warm white with a cooler third. Homes are warm bulbs, white tubes and a greenish few. Fewer are lit late at night.

**Lamps.** White along the new roads and the harbour, sodium in the older streets. Those on the seawall and the mapped roads are gathered into one map of lamplight, and the volume reads it, so they light the walls and
trees beside them. The cars are points that move along the mapped streets.

**Landmarks.** The IFC's crown is floodlit, the Bank of China's bracing is outlined, The Center has bands and the Convention Centre glows from inside. One tall office in four wears a line of light round its top and a wash down the wall. All of it is slow or
still. The colours are illustrative. There is no light show, no laser, no sign and no letter.

**The water carries long columns of light,** one under each lamp and each bright tower, and rain makes them longer and rougher. In rain the exposure is set for the lights and their reflections,
not for the lit cloud above them.

**Cloud at night is a warm grey.** It was mauve until it was set beside photograph `dim06094-15-36-03-46770855005.jpg`.

**Antialiasing.** The night holds thousands of lit windows two or three pixels across, and their edges flickered with the jitter of the temporal antialiasing. A setting for Hong Kong (`steady`) shortens the jitter and keeps more of the
earlier frames. It more than halved the flicker (below) and cost no sharpness.

### Late at night

The Government's Charter on External Lighting asks owners to switch decorative lights off at 22:00, 23:00 or midnight, until 07:00
([2016](https://www.info.gov.hk/gia/general/201601/11/P201601110426.htm), [2022](https://www.info.gov.hk/gia/general/202210/28/P2022102800229.htm)). It is voluntary, with about 5,200 participants in
[February 2024](https://www.info.gov.hk/gia/general/202402/21/P2024022100292.htm). Which tower signed for which hour was not found. So, as a guess:

- The named landmarks go out at midnight, the latest hour of the three.
- The Government's own offices go out at 22:00, as its guideline for departments says.
- Of the other decorated towers 28% go out at 22:00, 26% at 23:00, 26% at midnight, and one in five stays lit.

Each fades over about four minutes, within a few minutes of the hour. Windows, street lamps and red obstruction lights stay on.

## Weather

**Haze** follows the reading's visibility, as in every city. Fog is drawn thinner than its reading, so that the towers stay as shapes: at 650 m of visibility the whole shore would be gone.

**Cloud on the Peak** is an estimate. Rising air cools faster than its dew point falls, and the two meet about 125 m up for each degree between them (Lawrence, *Bulletin of the American Meteorological Society*, 2005). The reading's temperature and dew point give the base, and
the forecast's low cloud gives how much of the ridge is covered. Without all three readings there is no cloud. It is marched along each ray in ten steps, five on a phone, and never nearer than 1,250 m. It was tested on fixtures,
not against a dated photograph with its weather.

**Rain** wets roofs, roads and trees, darkens the water and hides the far slope. It does not make the hills shine.

**Snow** is drawn if a reading ever says so. It has never been photographed here.

## Beside photographs

Each capture was opened at full size beside the photograph named. None was taken from this exact spot, because the lens hangs 300 m over the water.

| Condition | Photograph | What still differs |
| --- | --- | --- |
| Sunrise `sunrise` | `hong-kong-island-9664562109.jpg` | The photograph's glass is darker and its contrast stronger. |
| Noon `noon` | `central-skyline-with-ifc-building-from-star-ferry-in-victori.jpg` | The photograph is a summer noon with sun on the walls. Ours is midwinter, against the light, and paler, with far less colour. |
| Overhead sun `overhead` | none of 10 July found; nearest `island-hong-kong-20130807-dsc04174.jpg` | The photograph has large white cumulus and deeper shade between towers. Our clouds are thin streaks, and the ground by the water is too bare. |
| Golden hour `golden` | `evening-over-hong-kong-38911980385.jpg` | The photograph's haze is much thicker and its towers are nearly silhouettes. |
| Summer golden hour `summer-golden` | `skyline-of-hong-kong-viewed-from-harbour-s-edge-in-tsim-sha-.jpg` | Real walls have balconies, plant and stains that catch the low sun. Ours are cleaner, and the water is too dark. |
| Sunset `sunset` | `evening-hong-kong-18915742936.jpg` | The photograph is orange haze with black silhouettes. Ours is a clear evening. |
| Blue hour `blue-hour` | `hong-kong-part-3-hongkong8643.jpg` | The photograph has red left in the sky, stronger coloured edges on towers and brighter water. It is a longer exposure. |
| Night `night` | `hong-kong-part-1-hongkong8675.jpg` | The photograph's sky is black and its colours are stronger, with more floodlit fronts and with signs, which are left out here on purpose. |
| Late night `late-night` | none found | Judged against the night photograph and the charter's hours. Which towers go dark is a guess. |
| Night rain `night-rain` | no heavy rain found; nearest `dim06094-15-36-03-46770855005.jpg` | The photograph's cloud glows most over the brightest towers. Ours glows evenly along the horizon. |
| Overcast `overcast` | `victoria-harbour-hong-kong-at-night-3360086503.jpg` | The photograph has greener, calmer water and dark glass. Our gold and blue glass is too saturated for so dull a light. |
| Rain `rain` | `panoramio-1.jpg` | The photograph's cloud sits on the towers' tops and some windows are lit by day. Our water is darker. |
| Fog `fog` | `dsc-230715889.jpg` | The photograph is thin sunlit mist, not fog. No photograph of dense fog from over the harbour was found. |
| Low cloud on the Peak `low-cloud` | `hong-kong-skyline-behind-low-flying-clouds-after-leaving-wes.jpg` | The photograph's cloud is torn into drifting banks in front of the towers. Ours is a deck with a soft, ragged edge on the hills. |
| Cloud on the Peak in sun `peak-cap` | none found | Judged by eye. The cloud is smooth and has little form of its own. |
| Phone, noon `noon-phone` | `central-skyline-with-ifc-building-from-star-ferry-in-victori.jpg` | As at noon. The water fills almost half the frame and the Convention Centre is not in it. |
| Phone, night `night-phone` | `hong-kong-part-1-hongkong8675.jpg` | As at night, with shorter and dimmer columns on the water. |

## Measurements

**Tones,** display luma at percentiles 1, 5, 25, 50, 75, 95 and 99 over the whole frame, and mean saturation. The photographs frame different things, so this is a guide.

| | Photograph | Ours |
| --- | --- | --- |
| Noon | 21 63 101 117 137 195 249, 0.58 | 58 77 100 130 203 218 222, 0.19 |
| Sunrise | 21 31 74 102 167 181 187, 0.23 | 38 44 65 99 189 214 218, 0.17 |
| Golden hour | 37 67 91 144 174 223 246, 0.24 | 27 32 50 83 166 213 219, 0.21 |
| Sunset | 0 3 46 68 160 162 228, 0.34 | 33 39 56 76 177 208 213, 0.19 |
| Blue hour | 6 22 46 101 132 159 234, 0.44 | 16 17 27 52 69 119 195, 0.40 |
| Night | 0 2 8 17 36 152 248, 0.41 | 12 12 17 27 38 101 191, 0.32 |
| Overcast | 43 54 73 87 106 153 157, 0.20 | 49 56 71 117 188 205 208, 0.09 |
| Rain | 13 32 70 107 170 201 205, 0.13 | 33 36 46 106 188 206 208, 0.15 |

Our blacks are too pale at noon and at sunset, and our night highlights are a little low.

**Drift, 10 seconds.** 600 frames of the camera's own drift at 60 steps a second, 1920 × 1080. A pixel pops when its luma jumps by at least 16 levels and returns in the next frame. Pixels per
million in each frame, by band of the picture:

| | Sky | Hills | Towers and shore | Water |
| --- | ---: | ---: | ---: | ---: |
| Noon, before `steady` | 0 | 17 | 90 | 152 |
| **Noon** | **0** | **1** | **30** | **66** |
| Night, before `steady` | 0 | 633 | 2,837 | 225 |
| **Night** | **0** | **220** | **1,123** | **82** |
| Tokyo at night, the same test | 0 | 2 | 1,399 | 586 |
| Sydney at night, the same test | 13 | 344 | 59 | 0 |

So at night about 0.11% of the pixels among the towers pop in a frame. They are the edges of lit windows, cars and lamps. On the water at noon the pops are the glitter. Nothing crawls: the
sky does not change, and the maps of pops show single points and no lines or patches.

**Weather easing in.** The reading was changed under a drawn city, and the mean luma of each frame recorded:

| Change | From, to | Largest step between frames | 90% done after |
| --- | --- | ---: | ---: |
| Noon, clear to rain | 144, 120 | 7.7 | 2.6 s |
| Noon, clear to fog | 144, 166 | 11.8 | 4.3 s |
| Noon, clear to low cloud | 144, 161 | 12.3 | 3.9 s |
| Night, clear to heavy rain | 37, 60 | 0.4 | 1.5 s |
| Night, clear to fog | 37, 51 | 1.5 | 1.8 s |

Mecca's steps at noon are 8 to 17.

TIMINGS

**The rest of the site.** New York, London, Paris, Tokyo, Sydney and Mecca, photographic and plaster, at noon, golden hour, night and rain: 48 scenes at 1920 × 1080, two runs of the version before Hong
Kong and one of this.

- All 24 photographic scenes are the same in every pixel.
- In plaster the row of city names has changed, because it has a seventh. Outside it, 15 of the 18 dry scenes are the same in every pixel. The other three are nights with moving or blinking lights (New York, London, Tokyo), and they differ in fewer pixels than the two earlier runs do from each other.
- The six plaster scenes in rain have random drops. Three to five runs of each version in Paris, Tokyo and Sydney differ by as much within one version as between the two: up to 1.74, 2.68 and 0.75 of 255
  within the old one, and 1.71, 2.69 and 0.76 between them.

**GPU resources** stay level: 73 geometries and 38 textures in Hong Kong after 7, 14 and 21 switches of city. New York, Sydney and Mecca are level too.

`npm test` runs 122 tests. `npm run build` and `scripts/smoke.mjs` pass.

## Tried and removed

- **A mauve cloud deck at night.** The photograph's is a warm grey.
- **Decorative light all night.** It was wrong after midnight.
- **A strong wash of glare round the sun.** It took the blue out of the whole noon sky.
- **Bright flashes for the noon glitter.** They looked like confetti.
- **Thicker haze in rain.** It was reduced twice (0.2, 0.1, now 0.02).

## What is still off

- Noon is pale. Walls against the light have little to show, and the darkest tones are too light.
- The evening haze of the photographs is thicker than ours. Haze follows the reading, and the fixtures are clear days.
- Clouds are thin streaks or a deck. There is no cumulus, which is most of Hong Kong's summer.
- Low cloud has little form.
- Lamplight casts no shadows of its own.
- Colours of floodlights, and the hours they go out, are guesses.
