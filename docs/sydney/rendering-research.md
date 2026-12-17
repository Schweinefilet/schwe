# Sydney from Farm Cove

16 December 2026 · [Photographs, credits and architecture](reference.md) · [Local gallery](../../review/sydney/index.html) · [Data licences](../assets.md)

![The harbour at midday](shots/noon.jpg)

## Looking for the picture

The Opera House, the Harbour Bridge and the city centre stand on three sides of Sydney Cove, and no two of them face the same way. I compared rendered views from six positions round the harbour at the same noon, before any final materials. [The contact sheet](shots/studies/viewpoints.jpg) shows one from each.

| Family | From | What happened |
| --- | --- | --- |
| A | South-east, over Mrs Macquarie's Point, bearing 300–311° | The postcard. The arch frames the shells, but Sydney's sun is in the north, so every shell faces the lens in its own shade, and the city centre is out of the picture to the left. |
| B | East, close, bearing 248–283° | The shells catch the sun. Nearer the south the arch is cut; nearer the bridge the city goes. |
| C | The north shore, bearing 150–180° | The best skyline. The shells are small against it and the arch is behind the lens. |
| D | East, 190–210 m up | All three subjects, but seen from this height the water fills the frame and the arch is cut. |
| E | Far east, 260–320 m up | A map more than a place. The landmarks shrink to a third of the width. |
| **F** | **East, low over Farm Cove** | **The city at the left edge, sunlit shells, the whole arch against the sky, and open water between and below them.** |

F was refined in six steps. The chosen eye is 100 m above the cove, about 605 m east of the Opera House, looking a little north of west. At that height the waterline of The Rocks clears the podium, and the arch stands wholly above the far shore.

In portrait the same bearing keeps either the shells or the arch. Moving south-east and up to 205 m stacks them: Dawes Point and the whole arch above, the shells in the middle, the cove below. From here the shells are whitest in the morning and lit across their backs at noon. [Both portrait rounds](shots/studies/portrait.jpg). Nothing was moved to make a picture.

| View | Aim in metres east, up, north | Bearing | Elevation | Range | Vertical field |
| --- | --- | --- | --- | --- | --- |
| Photograph, wide | −5, 44, 78 | 279° | 5.2° | 620 m | 43.5° |
| Photograph, tall | −10, 66, 50 | 314° | 10° | 800 m | 57° |
| Studio, wide | −260, 50, 210 | 291° | 12.5° | 7,050 m | 6.2° |
| Studio, tall | −183, 38, 224 | 320° | 17° | 7,400 m | 8.6° |

The arch spans most of the width, so a window squarer than 1.7:1 opens the lens to keep both pylons, and a window wider than a phone's closes it. `hold` in [camera.js](../../src/city/real/camera.js) does this for Sydney alone. A test projects every shell, the crown and the four pylon corners at 42 aspect ratios and six extremes of the drift, and the browser check confirms that no control or credit covers them at 18 window sizes.

## Geography

[Overture 2026-10-21.0 and OpenStreetMap](reference.md#reading-the-site) supply the footprints, bridges, water, streets and parks of a 4.2 × 5 km model centred on Bennelong Point. The long side runs north so that the city centre, the cove and Milsons Point all stand on it. The query returned 13,205 buildings and 662 parts. The build draws **11,353 solids**, 68 bridges and 237 piers in 329,526 triangles.

| Height from | Solids |
| --- | ---: |
| A height on the map | 2,914 |
| Mapped floors × 3.2 m | 5,098 |
| Mapped floors, because the mapped height was under 2 m a floor | 156 |
| The median of known heights in its own 1 km cell | 3,182 |
| The median of the whole model, 6.4 m | 3 |

So 28% stand at a median. Half the solids are 6.4 m or lower, a tenth are over 22 m and one in a hundred is over 109 m. Twenty-three outlines whose centre is on water were left out.

- **Floors against heights.** 156 buildings carry a height that cannot hold their own floors, such as 52 Martin Place, with 36 floors in 15 m. For Sydney alone the floors win.
- **Parts without heights.** Where a building is drawn as parts and none has a height, the usual rule drops the outline and then the parts, and the building disappears. Sydney draws the outline instead.
- **Quay Quarter Tower** has neither height nor floors on the map, so it stands at its cell's median and is much too short. I have not typed in a height. It belongs on the map.

The surroundings reach 17 km west and 7 km east: 397,979 building records, 444 of them boxes of 30 m and more. 111,197 took the median of their 1 km cell and 41,415 the median of the box, 4.5 m, so beyond the model the suburbs are a texture rather than a survey. Water covers 12%.

| File in public/models | Bytes |
| --- | ---: |
| sydney.glb | 1,469,804 |
| sydney-ground.png | 1,159,113 |
| sydney-cover.png | 81,806 |
| sydney-context.png | 2,616,568 |
| sydney-context.bin | 10,656 |
| sydney-context.json | 268 |
| **Total** | **5,338,215** |

A clean copy with no downloaded data fetched everything again, rebuilt all six files and the relief grid, and matched the shipped ones byte for byte. The changed build script still reproduces Tokyo's two files exactly.

### Relief

Sydney is the first city here that is not flat. [sydney.py](../../scripts/models/sydney.py) reads 3,331 [NSW contours](reference.md#reading-the-site) and the mapped shoreline, interpolates them on a 12.5 m grid, smooths them lightly and holds the harbour at zero. The highest ground on the model is 93 m. Buildings stand on their own ground with foundations down the slope and level roofs. The land, the trees and the studio slab read the same grid, which falls to zero over the last 200 m so the model meets its flat surroundings. That last strip is therefore lower than the real ground.

## The landmarks

**The Opera House** ([opera.js](../../src/city/real/opera.js)) is built the way its engineers solved it. Every shell is cut from one 75 m sphere. Two ridge ends and a footing fix where the cut falls, and a fan of great-circle ribs runs from the footing to the ridge. Ten shells in three groups stand on the mapped axes. Each has a tiled skin, a ribbed concrete underside 1.5 m below it, one unbroken rim, and dark faceted glass hung inside the mouth that steps out over the foyers. The podium follows the mapped outline, with its steps, its window bands and the broadwalk round it.

The tiles run in chevron lids between the ribs, glossy inside and matte at the edges. Every joint is integrated over the pixel, so from the site's distance they average into one warm white.

**The Harbour Bridge** ([harbourBridge.js](../../src/city/real/harbourBridge.js)) has two 28-panel trusses, 18 m deep at the crown and 57 m at the ends, paired hangers, sway bracing, a maintenance walk, stepped granite pylons with their lookouts, and both approaches on the mapped line, including the bend north of Milsons Point. The map makes each pair of pylons one solid 89 m wall across the road, so both are replaced.

The studio uses the same shapes in plaster. [By day](shots/noon-studio.jpg) · [after dark](shots/night-studio.jpg).

[Close views of both](shots/studies/close.jpg), nearer than the site ever goes. [The first working version beside this one](shots/studies/first-now.jpg).

## The harbour

The [water](../../src/city/real/sydney.js) keeps the shared waves and adds what the photographs show. Wind lanes hundreds of metres long decide how ruffled each stretch is. Three scales of chop ride on them, and each leaves the picture as it falls below a pixel. The body of the water is green near the walls and blue-green in the channel. Facets that lean towards the lens show that colour and the rest show the sky. The shore is drawn at the mapped line, one pixel wide, with a wet foot and a pale coping.

Reflections are traced on the screen at full quality and fall back to the sky's environment on a phone. After dark the near lamps leave broken columns, and the dark stretch of the gardens leaves none.

Six vessels move: a big Manly ferry, an inner-harbour ferry, a water taxi and three yachts. Each [path](../../src/city/real/fleet.js) is tested against the shipped water mask for forty minutes of its run. Wakes are drawn in the water shader from each vessel's speed. Fifty-two cars keep left on the bridge. None of this casts into the shadow map, which still draws only when the sun moves. With reduced motion everything holds still.

## Light

- The air is clear and a little blue, and the sky takes the open-sky branch made for Tokyo.
- Sun shafts used to skip rays that look up from below the haze layer. From this low camera that cut a hard line across the towers at sunset. The fix is gated to Sydney, so the other cities' pixels do not change.
- At night the shells are washed from the east and west and stay a soft grey-white with warm mouths, as in photograph 13-1. The pylons are amber at the foot and again over the road, fading as they rise. The steel takes only what the deck lamps give it. No projection, colour show or event lighting is imitated.
- The noon sun is 75° up in December and 33° in June. [Winter](shots/winter.jpg).

[Sunrise](shots/sunrise.jpg) · [Golden hour](shots/golden.jpg) · [Blue hour](shots/twilight.jpg) · [Night](shots/night.jpg) · [Overcast](shots/overcast.jpg) · [Rain](shots/rain.jpg) · [Night rain](shots/night-rain.jpg) · [Fog](shots/fog.jpg) · [Noon on a phone](shots/noon-phone.jpg) · [Night on a phone](shots/night-phone.jpg)

![Blue hour](shots/twilight.jpg)

## What is approximate

- The lower shells' heights, the bridge's member sizes, lamp spacing, tree positions and every facade are visual fits. Facade kinds are chosen by each building's size, place and seed, not looked up.
- Paving, sandstone and bush on the slopes are drawn from the slope, not from a land-cover survey.
- 28% of the detailed solids, and more of the suburbs, stand at a median.
- The vessels are illustrative. There are no live positions and no timetable.
- Hangers are about a pixel wide at 1080p and can look beaded in a still.
- The phone version has no traced reflections.
- Snow never really comes here. The renderer answers the code if the forecast ever sends it.

## Checks and timing

The Node tests decode the shipped model; look for leftover copies of either landmark; check heights, water, relief, the one-sphere shells, the bridge's dimensions and places, the vessels' paths, the northern sun, Sydney's clock through daylight saving, the fifth entry of the weather batch and the framing. The browser checks pass on the development server and on a production preview. They add touch, keyboard and swipe, an unread forecast, a failed model, travel between the plaster cities and 18 window sizes from 320 × 568 to 1920 × 1080. After 5, 10 and 15 changes of city the renderer held 25 geometries and 32 textures in New York and 53 and 32 in Sydney each time. One live request returned five cities with Sydney last, on its own clock.

**The other four cities.** 28 views of New York, London, Paris and Tokyo (noon, night and rain, phone, plaster) were captured from the build before Sydney and from this one. With the interface masked, every photographic view matches pixel for pixel. A few views settle into one of two states depending on frame timing, and the old build does the same against itself. In the plaster, New York at night differs in 50 to 75 pixels, which are windows and signs caught at another moment.

Measured on an Apple M5 on battery, in headed Chrome at 1920 × 1080 with each frame forced to finish on the GPU. The phone row draws at 1686 × 948.

| View | Median | 90th percentile |
| --- | ---: | ---: |
| Noon | 14.2 ms | 14.4 ms |
| Night | 16.4 ms | 16.6 ms |
| Rain | 14.1 ms | 14.3 ms |
| Night rain | 17.1 ms | 17.4 ms |
| Phone version, night rain | 9.0 ms | 9.3 ms |
| Studio, noon | 2.3 ms | 2.7 ms |
| Studio, night | 3.1 ms | 3.6 ms |

The first frame came 0.55 to 0.66 s after navigation from a local server, with six model files and 5.3 MB. The studio loads ten files and 18.9 MB for all five cities.

| Mean of two runs' medians, noon / night | Before Sydney | With Sydney |
| --- | ---: | ---: |
| New York | 14.0 / 13.7 ms | 14.0 / 13.9 ms |
| London | 15.2 / 14.6 ms | 16.0 / 14.7 ms |
| Paris | 17.7 / 16.9 ms | 18.1 / 17.2 ms |
| Tokyo | 15.7 / 15.3 ms | 15.8 / 15.6 ms |

The second build always ran second, on a warming machine. London at noon, repeated eight times in balanced order, gave 15.3 ms before and 15.4 ms after. A mid-range laptop and a physical phone have not been measured.
