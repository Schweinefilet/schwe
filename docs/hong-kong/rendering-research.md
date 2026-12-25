# Hong Kong from the harbour

25 December 2026 · [Data, dimensions and photographs](reference.md) · [Light and weather](lighting.md) · [The brief](goal.md) · [Local gallery](../../review/hong-kong/index.html) · [Data licences](../assets.md)

![Night rain on the harbour](shots/night-rain.jpg)

| | | |
| --- | --- | --- |
| ![Sunrise](shots/sunrise.jpg) | ![Noon](shots/noon.jpg) | ![Golden hour](shots/golden.jpg) |
| ![Blue hour](shots/blue-hour.jpg) | ![Night](shots/night.jpg) | ![Two in the morning](shots/late-night.jpg) |
| ![Overcast](shots/overcast.jpg) | ![Rain](shots/rain.jpg) | ![Cloud on the Peak](shots/peak-cap.jpg) |
| ![Phone, noon](shots/noon-phone.jpg) | ![Phone, night](shots/night-phone.jpg) | ![Plaster](shots/noon-studio.jpg) |

## The picture

The lens hangs 300 m over the harbour off Tsim Sha Tsui and looks south at the island: the Convention Centre on the left, the Bank of China in the middle, the IFC and the
Peak on the right, water in front. It was chosen from eighteen framings, wide and tall, rendered from the massing and the relief at noon, golden hour, blue hour and night
(`scripts/hong-kong-studies.sh`).

| Family | Looking | What happened |
| --- | --- | --- |
| **A. Off Tsim Sha Tsui** | **South, 184° to 199°** | **Chosen. Recognised at once and good in all four lights. The ridge, the water and the Bank of China all read, and at night the whole foreground is reflections.** |
| B. Below the Peak | North-east, 14° to 62° | The best at noon, with sun on every tower. But a third of the frame is roofs and walls of anonymous flats, and at night the harbour is a distant black band. The runner-up. |
| C. Over the harbour's east | West, 246° to 266° | The sunset lies on the water every evening. The landmarks are small, and newer towers hide about half of the Bank of China. |
| D. Over Tsim Sha Tsui East | South-west, 222° to 250° | More water than C and the same skyline, behind a clutter of Kowloon roofs. |

![One or two framings of each family in four lights: A1, A2, B1, B4, C1, D1](shots/studies/families.jpg)

What A costs: by day the towers show the lens their shaded side for most of the year. At midwinter noon the sun stands 44° up ahead of the lens. So noon was made to work with
haze, glitter and reflected light, not by moving the sun. In summer, early and late sun comes from behind the lens and lights the whole front.

After the choice the lens went up from 220 m to 300 m, so that the Bank of China clears the towers in front, and back until the Convention Centre and the Peak's summit are both in it.

| View | Aim, metres east, up, north | Bearing | Elevation | Range | Vertical field |
| --- | --- | ---: | ---: | ---: | ---: |
| Photograph, wide | −91, 168, 643 | 189° | 4.2° | 1,800 m | 46° |
| Photograph, tall | −597, 168, 483 | 206° | 4.2° | 1,800 m | 58° |
| Plaster, wide | −420, 150, 560 | 200° | 14° | 9,000 m | 9° |
| Plaster, tall | −420, 150, 560 | 200° | 18° | 9,500 m | 13° |

Both photographic views keep the same side of the harbour, so a tablet's blend of the two stays over the water. A test puts the Bank of China, the IFC, HSBC and Mount Gough through every shape of window and
the ends of the drift. **Two things do not fit everywhere.** On a phone the Convention Centre is out of the frame: it stands 50° from the IFC, and the lens would have to be wider than the limit of 59°. At 16:10 the
Peak's very top leaves the right edge at one end of the drift.

## What is built

**Buildings.** 10,739 solids at the Lands Department's own levels. A tower stands on its podium, not on the street. On a slope the foot of a building goes a metre under the lowest ground along its walls. Each
carries a byte that says what it is (podium, office, flats, 1960s slab, low building, villa), worked out from its type, name, floors and height (`scripts/models/hong-kong.mjs`).

**Landmarks** are closed meshes in the city's own model file, 697 pieces in place of 23 mapped solids (`scripts/models/hong-kong-landmarks.mjs`). So both renderers, the shadows, the baked occlusion and the light volume all
have them. The Bank of China's bracing is not geometry: it is worked out per pixel, with the exact share of the pixel each line covers, and stays straight and steady when it is thinner than one.

**Ordinary towers** have walls of their own (`src/city/real/hongKong.js`): flats with bay windows stacked between recesses full of pipes and air conditioners, in eight weathered tile colours; stained
slabs with ribbon windows; four kinds of curtain wall, each tower with its own tint and grid; podiums with glass bays. Detail finer than a pixel is averaged by formula and not sampled.

**Hills.** One surface from 0 to 552 m, on knots 25 m apart in the model. Forest has crowns at two sizes, paler patches and shaded gaps, and hardly any sheen. Mapped roads cut through it, and the
buildings outside the model's square stand on the same relief.

**Harbour.** Two Star Ferry routes, other ferries, lighters with derricks and one red-sailed junk, on invented paths and times. The test runs the whole 41-minute timetable against the shipped water mask and keeps every hull on
the water and clear of the rest. Tied-up ferries lie at the Central piers.

**Left out on purpose:** the nightly light show, lasers and projections, every sign, brand and letter, and imitation signs. Coloured light on towers is illustrative.

**Plaster.** The same model in white under the studio's light, with its own two views.

## Changes to shared code

- What `city === 'sydney'` used to switch on (shoreline, waves, reflections, wakes) is now a setting. The other six cities compile from the same shader text as before, apart from one removed comment and one branch in the sky that only Hong Kong takes, and their pictures are the same in every pixel.
- Relief grids with graded spacing serve Mecca and Hong Kong alike. Mecca's heights are the same at 400,000 random points.
- The surroundings' painted walls used to smear up steep slopes, because their height was measured from level ground. Hong Kong measures it along the slope. This is a setting, and the others keep the old way.
- Two settings that only Hong Kong uses: `whiteCloud`, for clouds without a violet edge, and `steady`, for less flicker among small lit windows ([the light](lighting.md#after-dark)).
- `cloud_cover_low` joined the one weather request.
- The row of cities scrolls to the chosen one on narrow screens, because seven names of at least 44 px do not fit in 320.

## Size

| File | Bytes |
| --- | ---: |
| hong-kong.glb | 2,256,160 |
| hong-kong-ground.png | 1,144,158 |
| hong-kong-context.png | 977,049 |
| hong-kong-context.bin | 253,920 |
| hong-kong-cover.png | 92,044 |
| hong-kong-context.json | 66,571 |
| **Total** (the limit was 8 MB) | **4,789,902** |

The studio loads every city's model and ground map: 25.2 MB with seven cities, where it was 21.8 MB with six.

## Rebuilding

    PYTHON=path/to/python sh scripts/hong-kong-rebuild.sh

builds everything in a temporary directory and compares it byte for byte. On 25 December all seven files came out identical, with Overture's extracts fetched again from the network. Overture keeps a release for about two
months. When this one goes, keep a copy of `data/models/hong-kong*.json` and pass `OVERTURE=dir`. The buildings come from the packed snapshot in the repository, and the terrain model is checked against its hash.
The script needs duckdb, numpy, scipy, shapely, pyproj and pillow.

## Tried and removed

- **Overture's heights.** Of 9,096 buildings in the model only 321 have one. The Lands Department's layer replaced them all.
- **An even wave train on the harbour,** as in Sydney. From 300 m it drew stripes across the whole of the water. Irregular chop replaced it.
- **Coarse crests.** At 1080p they looked like brushstrokes. They are now half the size.
- **One even sheet of glitter at noon.** It was a white glare. So was a small number of large flashes, which looked like confetti. Now there are many faint flashes and a few bright ones.
- **Black shadows on the water.** The IFC's looked like an oil slick. Silty water glows beside a shadow, so the shadow is green.
- **Bright, solid wakes.** They looked like searchlights. They are now weak and broken.
- **Sheen on the forest.** Seen low, or wet, the hills turned pale grey.
- **Full trees on the slopes,** which the survey already counts in its heights.

## What is still off

- Towers against the light are paler and flatter than in photographs, and their walls lack plant, balconies and washing.
- The Convention Centre's shells meet in a small notch that the building does not have.
- HSBC's ground floor is open in the model, but the light volume, which stores one height for each spot, treats it as solid.
- A thin line at the centre of the Convention Centre's old halls is not closed underneath. It cannot be seen.
- Distant buildings outside the model are plain boxes.
- Uses, tints and ages of ordinary buildings are guesses. The boats' routes and times are invented.
