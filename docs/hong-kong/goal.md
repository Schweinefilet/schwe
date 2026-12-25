# Hong Kong: the seventh city

The brief for adding Hong Kong to schwe.org, from data to finished picture. Written 25 December 2026 against commit
`ea45032`, from the six cities' studies, a reading of the code, Overture's current release, the Hong Kong
government's open data, and sightlines worked out from both. Nothing has been built or rendered yet.

Facts marked **measured** were computed from the data for this brief. Facts marked **unchecked** are leads to confirm.

## 1. The target

Someone who knows Hong Kong opens the page and takes it for a photograph: a wall of towers between black-green hills and a
working harbour, under this minute's real sky. After dark it holds up beside a current game (Cyberpunk 2077, GTA VI),
and it should be the strongest night on the site. One thing that looks slightly wrong breaks it.

What makes the place itself, in order:

1. **Towers against a mountain.** The Peak stands 552 m behind them. Without the ridge it is any skyline.
2. **Density.** Hundreds of thin residential towers climb the slope behind the famous ones, on podiums, a few metres apart.
3. **Water that carries the lights.**
4. **Humid air.** Distance goes pale and blue, and cloud sits on the hills.

Each time of day should be recognisable from its light with the interface hidden. The interface stays as it is.

## 2. Decisions already made

- Name `Hong Kong`, id and hash `hong-kong`, timezone `Asia/Hong_Kong` (UTC+8, no daylight saving), appended after Mecca.
- **The user approves the Hong Kong government's open data for this city:** the Lands Department's Building layer (outlines, base
  and top heights) and its 5 m terrain model. This extends the exceptions already made for Tokyo, Sydney and Mecca. Any other
  dataset needs a new question. Ask it, and carry on with everything that does not depend on the answer.
- Inside the model, buildings take their outlines and heights from that layer, because it separates towers from podiums and
  Overture mostly does not. Roads, water, piers, bridges and parks stay OpenStreetMap's via Overture.
- **No Symphony of Lights.** The nightly 20:00 show was retired; its last performance was reported for 18 November 2026. No lasers,
  no synchronised show, no projections, no 20:00 event.
- No legible signs. The real skyline is full of rooftop logos: draw plain panels of light, with no brand, no lettering and no
  imitation Chinese.
- The rules in CLAUDE.md hold, above all: no invented data, no AI-generated images, one weather reading, no hard cuts, no per-frame React
  state, a static scene whose shadow map is redrawn only when the sun or the city changes, and a lighter phone version that is never broken.
- Do not commit, push or deploy.

## 3. Read first

CLAUDE.md, then DECISIONS.md from 15 December on. Then, for how a city is built: `docs/sydney/rendering-research.md`,
`docs/mecca/rendering-research.md`, `docs/tokyo/rendering-research.md`. For light: all six `docs/*/lighting.md`, especially
their "Tried and removed" lists, and "Traps in the shared code" in `docs/sydney/lighting-goal.md` and `docs/mecca/lighting-goal.md`.

What to reuse:

| Need | Already in the repo |
| --- | --- |
| Harbour water, wakes, ferries, lamp columns | `real/sydney.js`, `fleet.js`, `harbour.js`, `quays.js` |
| Mountains, signed relief, ridges that cast shadows | `relief.js` (`valley`), `metreField` in `detail.js`, `LIGHTS.mecca` |
| Street lamps, traffic, pools of light | `cityLights.js` |
| A lit tower as a source, with its halo | `tower` and `halo` in `LIGHTS` (Skytree, the clock) |
| Government heights matched into the build | `scripts/models/plateau.py` |

Where two cities now share a behaviour, turn the name check into a setting. Do not add a third copy.

## 4. Data

Start with a model centred on **22.2880, 114.1655**, `axisBearing` 90, `halfLength` 2500, `halfWidth` 2400. It holds the Peak, Central,
Wan Chai, Tsim Sha Tsui and the ICC. Move it if the chosen view needs it. In metres east and north of that centre, **measured**:

| | East | North | Top, m |
| --- | ---: | ---: | ---: |
| ICC | -544 | 1692 | 490 |
| Two IFC | -642 | -297 | 408 |
| Central Plaza | 836 | -866 | 381 |
| Bank of China Tower | -413 | -990 | 310 (its masts reach 367) |
| The Center | -1114 | -379 | 300 (346 with its mast) |
| Cheung Kong Center | -513 | -937 | 289 |
| HSBC | -621 | -876 | 181 |
| Convention Centre | 780 | -534 | 70 |
| Victoria Peak | -2066 | -1340 | 552 |

### Overture

- **The scripts' default release, `2026-10-21.0`, has been deleted from the bucket.** Only `2026-11-18.0` and `2026-12-16.0` were there on
  25 December. Pass `--release 2026-12-16.0` to `fetch.py`, `cover.py` and `context.py`, make it Hong Kong's own default, and leave the other
  cities' as they are. `scripts/mecca-rebuild.sh` fetches the deleted release, so expect it to fail. Report that; do not "fix" it by moving
  Mecca to new data.
- `data/models/` holds the only copies of the Tokyo, Sydney and Mecca extracts. Never clear it.
- Overture alone is not enough here. Of 9,096 buildings, 321 have a height, 3,891 only floors and 4,884 neither (**measured**).

### The Lands Department's Building layer

`https://portal.csdi.gov.hk/server/rest/services/common/landsd_rcd_1637211194312_35158/MapServer/0`, no key, 3,000 records a page, and
`outSR=4326` returns WGS84. **Measured** over the box above:

- 11,938 structures, 11,266 with a base and a top: 94% of them and 98.7% of the built area. 9,190 are towers, 1,948 podiums, 595 open-sided
  and 205 temporary.
- 373 rise 100 m or more from their base, 74 rise 150 m, and 16 rise 200 m.

Traps:

- `BaseHeight` and `TopHeight` look like levels above the Hong Kong Principal Datum, not heights above ground. Confirm it in the layer's data
  dictionary. The datum lies about 1.2 m below mean sea level (**unchecked**), so put the sea in the same frame.
- **A tower's base is the top of its podium.** Two IFC runs from 29.7 to 408.2. Stand it on its podium, or on the ground if there is none. Never
  drop it to the ground by its height alone.
- Tops are main roofs and usually leave out masts.
- Storeys disagree with heights often enough (233 under 2 m each, 266 over 8 m) that height wins wherever it exists.
- Names repeat, in capitals for podiums and odd parts. Match landmarks by id.
- The service is live: some records were stamped this month. Take one snapshot, record its date and hash, and build from that. Keep a
  compressed copy in the repository if it is under about 2 MB. Otherwise say what cannot be reproduced.
- The layer covers all of Hong Kong, so use it for the surroundings' heights too, matched to Overture's footprints there.

### Terrain

`https://www.landsd.gov.hk/landsd_psi_data/SMO/data/Whole_HK_DTM_5m.zip`: 28.7 MB, one ASCII grid of 12,751 x 9,601 cells of 5 m in the HK1980
Grid (EPSG:2326), dated 2019, stated accuracy ±5 m. The model's centre is E 835,096, N 816,567. The grid's Victoria Peak is 552 m, which is right.

- **It is not bare earth.** The publisher says woodland is given at the height of the vegetation, and elevated roads and bridges are included. So
  do not stand full trees on top of the hills' canopy, and take flyovers out before roads and buildings sit on the land.
- It has values below zero (-26 in this area). Hold the harbour level at the mapped shoreline.
- The 2019 grid predates some reclamation and building work. Check the Central and West Kowloon waterfronts.
- Convert with pyproj, not a hand-made offset: the two datums differ by a few hundred metres.
- Ship a small derived grid, as Sydney and Mecca do.

### Licence

Both portals' terms (data.gov.hk/en/terms-and-conditions and the CSDI Portal's) allow free commercial and non-commercial use and redistribution. In
return they ask for the source to be named clearly, the Government's ownership acknowledged, and the Government **indemnified** against claims that
arise from the use. Put a short credit on screen while Hong Kong is selected, linking to `public/hong-kong-data.txt` with the full notice, as
Mecca does. Record in `docs/assets.md` how these terms and the ODbL sit side by side, and flag anything unclear to the user.

## 5. Choose the picture

The site has one landscape and one portrait view per city, and in-between windows blend the two. So **both must stay on the same side**: a desktop on
Kowloon and a phone on the Peak would send a tablet through the hills.

Sightlines through all 11,266 measured buildings and the terrain, with each building as a disc, so a guide only (**measured**):

| | A. Off Tsim Sha Tsui, looking south | B. Below the Peak, looking north-east | C. Over the harbour's east, looking west |
| --- | --- | --- | --- |
| Start at (east, north, altitude) | 100, 700, 220 | -1850, -1200, 462 | 2400, 300, 220 |
| Subjects span | 151° to 228° | 24° to 83° | 233° to 295° |
| Nearest and farthest subject | 1.2 to 1.8 km | 1.1 to 3.2 km | 1.8 to 3.6 km |
| Bank of China in view | All of it | All of it | About 45% |
| ICC | Behind the lens | Across the harbour, 83% | At the right, 97% |
| Mountain | The Peak at 227°, rising to 6.4° above the horizon | Kowloon's ridges, low behind the city | The Peak, left of centre |
| Water | The whole foreground | A band through the middle | Down the centre |
| Sun behind the lens | Under 30% of daylight | About 60% | About half |
| Low sun in the frame | Just outside the right edge in December | 162 mornings a year | Every evening |

- **A small move matters.** From 560, 760 at the same height, only a third of the Bank of China shows, behind newer towers. From 100, 700 all of it does.
- **A is the famous picture** and the best night: reflections in front, the mountain behind. By day its towers show their shaded side most of the year. In
  December the noon sun is 44° up, ahead of the lens.
- **B is sunlit** and puts slope, towers, harbour, ICC and Kowloon in one frame, but the water is far and its reflections small.
- **C has the sunset over the harbour every evening**, with the subjects smaller and more hidden.

My prior is A if noon can be made beautiful, and B if it cannot. Do not take my word for it. Model the massing and relief first, render at least five
framings each of A, B and C and one idea of your own, at noon, golden hour, blue hour and night, landscape and portrait, and open them all. Choose on:

1. Recognised in one second by someone who has never been there.
2. Good in all four lights. A view that is dull for half the day loses.
3. The ridge, the water and the Bank of China all readable.
4. The interface covers nothing that matters.

Also check: no landmark moved or enlarged, no more than about 40% sky, no large foreground of anonymous roofs, and a lens no wider than Mecca's (59°
vertical). A at its starting point needs about 50°. Farther back, at 100, 1100, 300, it needs about 46°. Record the choice and the runners-up.

## 6. Build it

**Landmarks by hand, in both modes.** Remove their mapped solids. Spend effort by how large each is in the chosen frame:

- **Bank of China Tower:** four triangular shafts ending at different heights, the X-bracing, two masts. The braces must stay straight, thin and stable at one pixel.
- **Two IFC and One IFC:** the stepped crown of vertical fins, the tapering corners.
- **HSBC:** the exposed suspension trusses, the stepped slabs, the open ground floor.
- **Convention Centre:** the winged roof over the water. It is the nearest large shape in A.
- **Central Plaza:** triangular plan with cut corners, gold and silver glass, the pyramid and mast.
- **The Center, Cheung Kong Center, Jardine House** (round windows), **the government offices at Tamar** (the open "door"), **Lippo Centre, Hopewell Centre** (a
  cylinder), **the Observation Wheel** and the Star Ferry piers.
- **ICC** if it is in frame, and the Clock Tower and Cultural Centre if they are.
- The skyline changed recently. The Henderson and Cheung Kong Center II are in the data. Use photographs from 2025 on, and check what is unfinished on the
  new Central harbourfront. If the state of a site is unknown, say so.

**The ordinary towers are the city.** They need a facade language of their own, not New York's glass or Tokyo's render:

- Thin residential towers with cross-shaped plans, deep re-entrant bays, bay windows in vertical stacks, air conditioners, pastel tile that has weathered.
- Older slabs of the 1960s and 70s with ribbon windows, stained concrete and rooftop clutter.
- Curtain-wall offices, each with its own tint and grid, on podiums whose shops are lit.
- Break up repetition by block and by age. Fine detail must average out with distance instead of shimmering.

**Hills:** dense subtropical forest, dark green with paler patches, rock and slope-stabilising concrete where the photographs show it, and roads and lone buildings on
the slopes. No smooth lawn, no cone of identical trees. Mecca's slopes first came out as sand dunes: look for that here.

**Harbour:** green-grey, busy and choppy, never a mirror. Star Ferries between Tsim Sha Tsui and Central and Wan Chai, a few other ferries and lighters, on paths
tested against the shipped water mask. At most one red-sailed junk. Illustrative, and documented as such.

**The plaster model** (`?real=0`) shows the same relief and landmarks in white, with its own landscape and portrait views.

## 7. Light and weather

Give Hong Kong its entry in `LIGHTS` and the near path from the first day. Do not build on the old branch for cities without one.

**Sun** (**measured**; altitude and azimuth in degrees). Use these for the capture sets in `scripts/shots.mjs`.

| Shot (UTC) | Altitude | Azimuth |
| --- | ---: | ---: |
| Sunrise, 20 Dec 23:20 | 3.9 | 117 |
| Morning, 21 Dec 01:00 | 23.1 | 130 |
| Noon, 21 Dec 04:21 | 44.3 | 180 |
| Golden hour, 21 Dec 09:15 | 5.4 | 242 |
| Sunset, 21 Dec 09:38 | 0.9 | 244 |
| Blue hour, 21 Dec 10:05 | -4.7 | 247 |
| Night, 21 Dec 12:30, and late night, 18:00 | | |
| Overhead sun, 10 Jul 04:26 | 89.4 | 95 |
| Summer noon, 21 Jun 04:25 | 88.8 | 1 |
| Summer golden hour, 21 Jun 10:35 | 6.7 | 293 |

- From 4 June to 9 July the noon sun is **north** of overhead. In summer, early and late sun comes from north of east and west and reaches the harbour
  fronts that are in shade all winter. In A, those are the best evenings of the year.
- The Peak hides the low sun from Central before sunset. Cast against the relief, and move golden hour if nothing in the frame is lit.

**Night.** Order of brightness: shopfronts and podiums, then the lit crowns and edges of a few towers, then thousands of small windows, then the
hill as a dark mass with a few strings of road lamps. Windows are mixed, cool white offices and warm and greenish-white homes, and most are dim. Coloured edge
light belongs to a handful of towers, slow or still, and is illustrative. Lamps must light what stands near them: that is what separated a game from paint in the
other six cities. On the water, long broken columns in many colours. Many buildings are said to turn decorative lights off at 22:00, 23:00 or midnight under a
voluntary charter (**unchecked**). If a public source confirms the hours, use them for late night. If not, only dim the windows.

**Humid air.** Haze comes from the reading's visibility, as now. Fit the city's sky to its own photographs. Haze starts beyond the first towers, never at the lens.

**Cloud on the Peak** is this city's own weather. Allow it only when the reading supports it: `cloud_cover_low` may be added to the existing request (never a second
one), and the cloud base estimated as about 125 m for each degree between temperature and dew point. When low cloud is present and that base is under the ridge, the
summit and the tallest crowns go into it, softly, lit from below at night. Otherwise the hills are clear. Document it as an estimate.

**Rain** is heavy here in summer. Night rain on the harbour and the waterfront should be the most striking picture of the set. Snow never comes. It must only be right.

## 8. Traps in the shared code

- **Heights.** `landField` holds at most 510 m in 8 bits. The Peak is 552 m. Use `metreField` with `roof: 1, relief: 1`, as Mecca does. `near.top` must clear the
  Peak and the ICC.
- **The light volume does not know hand-made landmarks.** Rasterise them into the field, and leave open what is open (HSBC's ground floor, Tamar's door).
- **Shaders are spliced by exact text** in the landmark files. A shared material leaves the block out, and the replacement then fails silently. Test that every lit
  landmark still lights.
- **Sydney's name checks.** The harbour's shoreline, waves, reflections, phone reflections and wakes are switched on by `city === 'sydney'` in `materials.js`,
  `RealCity.jsx`, `detail.js` and `architecture.js`. Turn them into settings, with Sydney unchanged to the pixel.
- **Forgotten lists.** Hong Kong must be added to `cityClock` in `plaster.js`, `TOPS` and the relief and clone checks in `Maquette.jsx`, `materials.js`'s city table, `STYLES`,
  `FRAMES`, `VIEWS`, `BOXES` in `context.py`, `BOX` in `context.mjs`, the ordered-query and streets lists in the fetch scripts, `shots.mjs`, `smoke.mjs`, the
  credits in `CityPanel.jsx` and `styles.css`, `index.html`'s descriptions and README.md.
- **Tests that pin six cities:** the key lists in `test/sydney.test.js` and `test/mecca.test.js`, the count of 6 coordinates in the weather request, the `openSky` list in
  `test/tokyo.test.js` and the `stray` list in `test/tokyo-light.test.js`. Change them on purpose, for what is now true.
- **Seven names do not fit a small phone.** The row is 96% of the window with 44 px buttons: seven need 308 px and a 320 px phone gives 307, before "New York" and "Hong
  Kong" take their real widths. Design it properly (two lines, or a row that scrolls to the selected city) without shrinking the text or the 44 px target, and
  check it against the longer credit at every size in `smoke.mjs`.
- **The studio loads every city's model.** It was 21.8 MB with six. Report the new total.

## 9. How to work

1. **Baseline.** Copy the working tree to a temporary directory with its own server and production build. Capture the six cities and the studio at noon, golden hour, night
   and rain, twice, to learn the noise.
2. **References.** Collect at least 40 photographs with sources and licences in `docs/hong-kong/reference.md`: the chosen view and its rivals at noon, low sun, blue hour,
   night, haze, rain and low cloud, plus each landmark close up. Wikimedia Commons first, a few seconds apart. Never ship them.
3. Data, relief and massing, in white. Check the ridge line against photographs before anything else.
4. The viewpoint study, and the choice.
5. Landmarks, then ordinary towers, hills, waterfront and water.
6. Light by day: sun, sky and bounce with the grade off, then shadows, occlusion, materials and haze.
7. Night, then rain, fog and low cloud.
8. Exposure and grade, last and lightly. A grade that hides a lighting fault is not a fix.
9. Phone, plaster, interface, performance, regressions, documents.

After each step capture, open the pictures at full size beside the photographs, crop to 100%, name the worst thing in the frame, and fix that next. Change one thing at a time
and keep it only if it is better. Do not stop at a version that merely works. When in doubt, remove an effect.

Practical notes: run at most two captures at once, or the site lowers its resolution and the picture is not the one you think. Time only in headed Chrome on mains
power, with nothing else on the GPU, before and after in turns. Section 8 of `docs/mecca/lighting-goal.md` has the rest, including how to lock frames.

## 10. Done means all of this

**Picture**

- [ ] The view was chosen from rendered studies of at least three sides, and the reason is written down.
- [ ] These were opened beside a photograph and judged, with one sentence on what still differs: sunrise, noon, overhead sun, golden hour, summer golden hour, sunset, blue hour,
  night, late night, night rain, overcast, rain, fog, low cloud on the Peak, phone noon and phone night. Where no photograph was found, say so.
- [ ] The Bank of China, the IFC, HSBC, the Convention Centre and the ridge are recognisable at a glance on desktop and phone.
- [ ] At 100%: no floating or buried buildings on the slopes, no podium inside its tower, no z-fighting, no shimmer in facades or braces, no repeated-tower pattern, no terraces in the
  hills, no edge where the model meets its surroundings.
- [ ] No crawling or flicker over 10 seconds of drift, day and night. Report the share of pixels that pop.
- [ ] No brand, lettering or light show anywhere.
- [ ] Changes of sun, weather and city still ease.

**Data**

- [ ] A table of where the heights came from: official, Overture, floors, median, by hand.
- [ ] Landmark positions and heights, and the ridge at five bearings, checked against a source.
- [ ] A clean rebuild from the snapshot matches the shipped files byte for byte.
- [ ] Hong Kong's files total 8 MB or less, or the reason is given.

**Engineering**

- [ ] `npm test`, `npm run build` and `scripts/smoke.mjs` pass, with new tests for the coordinate conversion, relief, tower-on-podium placement, landmark positions and duplicates,
  vessel paths, sun and clock, cloud base, framing at all shapes and drifts, and the seventh weather entry failing alone.
- [ ] GPU resources stay level over 18 changes of city.
- [ ] The other six cities and their plaster models match the baseline, pixel for pixel within its own noise.
- [ ] On this M5 at 1920 x 1080: median at most 15 ms at noon, golden hour, night, rain and night rain, and at most 8.7 ms in lite. That is Sydney's level, whose night rain is 14.8 and 8.7.
  If a better picture needs more, meet the limit and report the alternative with its cost.
- [ ] No claim about any device that was not measured.

**Record**

- [ ] `docs/hong-kong/reference.md`, `rendering-research.md` and `lighting.md`, with what was tried and removed and what is still off. `docs/assets.md`, CLAUDE.md, README.md and dated
  entries in DECISIONS.md brought up to date.
- [ ] `scripts/hong-kong-studies.sh`, `-review.sh`, `-bench.sh` and `-rebuild.sh`, and a local gallery at `review/hong-kong/index.html`. It may show copyrighted photographs, so it is never published.

## 11. Final report

Keep it short: the chosen view and why, the final pictures, what is hand-made and what is mapped, the height table, frame times and file sizes, test and regression results, what is still
wrong, any open question for the user, and the local addresses for Hong Kong by day, by night, in rain, on a phone and in plaster.
