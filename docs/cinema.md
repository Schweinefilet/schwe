# Aerial views, December 2026

> See the [river study](river-views.md) for the current London and Paris views and measurements. This page records the earlier cameras and the New York baseline.

The November build put a similar amount of detail into the foreground and the distance.
In the original New York noon view the street grid dominated, the glass barely reflected
its neighbours and the waterfront looked cut out. In London the river was hard to follow in
portrait. Paris lost the tower in a broad expanse of roofs. The first comparison was
`review/schwe-visual-study.html`. The images below compare the original build at `353b51c`
with the revised renderer using the same fixed dates and weather.

| City | Before | After |
| --- | --- | --- |
| New York at noon | [![Manhattan before](cinema/new-york-before.jpg)](cinema/new-york-before.jpg) | [![Manhattan after](cinema/new-york-after.jpg)](cinema/new-york-after.jpg) |
| London in golden hour | [![London before](cinema/london-before.jpg)](cinema/london-before.jpg) | [![London after](cinema/london-after.jpg)](cinema/london-after.jpg) |
| Paris at night | [![Paris before](cinema/paris-before.jpg)](cinema/paris-before.jpg) | [![Paris after](cinema/paris-after.jpg)](cinema/paris-after.jpg) |

All screenshots show the site. The buildings and map layers come from OpenStreetMap
contributors and Overture Maps. The live weather and air quality come from Open-Meteo.
The comparison runner supplies test readings to the browser only. See [asset credits](assets.md).

## Three compositions

Each number in a pair gives landscape first, then portrait. Angles are degrees. Distance is
in kilometres to the aim point. The independent targets and smooth interpolation live in
[camera.js](../src/city/real/camera.js). The plaster views remain in cities.js.

| City | Bearing | Elevation | Distance | Vertical field of view |
| --- | --- | --- | --- | --- |
| New York | 37 / 30 | 8.2 / 13 | 13.9 / 15 | 7.8 / 12.5 |
| London | 68 / 57 | 7 / 12 | 9.3 / 9.25 | 6.4 / 9.6 |
| Paris | 77 / 78 | 6.1 / 8.5 | 9 / 9 | 4.2 / 6.2 |

- **New York.** Keep the harbour as a dark foreground, let Lower Manhattan stand out
  against midtown, then follow the avenues north in portrait. Compare the overlapping
  towers in [Omar David Sandoval Sida's November view](https://commons.wikimedia.org/wiki/File:Lower_Manhattan,_Hudson_River_%26_East_River.jpg)
  and the [New York reference set](reference.md).
- **London.** Place the Eye between Westminster and the City. Keep the Thames legible
  in portrait and avoid interpolating through a reversed view on tablets. See
  [Katie Chan's Heathrow approach](https://commons.wikimedia.org/wiki/File:Aerial_view_of_London_from_LHR_approach_%2807%29.jpg)
  and the [London set](london/reference.md).
- **Paris.** Set the Eiffel Tower left of centre with the Seine running behind it.
  Leave room for the dome of Les Invalides in the wide frame. The low sunlight in
  [Chabe01's view from Saint-Cloud](https://commons.wikimedia.org/wiki/File:Vue_depuis_Parc_St_Cloud_Paris_1.jpg)
  informed the warm limestone and cooler zinc. See the [Paris set](paris/reference.md).

The orbit is limited to ±1.65° horizontally and ±0.18° vertically. A selection starts six
requests during the fade. A new selection cancels the pending swap. The image returns
when the new city draws. Reduced motion stops the orbit and nearby particles.
The controls keep the handwritten name, pin the weather to one corner and put the
day's range and apparent temperature inside Forecast. Tab stays inside the dialog.
The hourly chart supports arrow keys, Home and End. Escape restores focus.

## What changed during review

The renderer still computes the sun from SunCalc and reads the same weather as the
forecast. Visibility controls aerosol extinction. Cloud, wind and precipitation control
the deck, wave slopes, wet surfaces and particles. An unavailable forecast is disclosed.

- **Depth.** The existing approach uses lookup tables and a camera volume, following
  [Hillaire's sky and atmosphere work](https://onlinelibrary.wiley.com/doi/full/10.1111/cgf.14050).
  One distance multiplier washed out the subject before the distant buildings faded.
  The new interpolation counts a larger fraction of the air behind the aim point. Very
  dense fog compresses this virtual path further so a silhouette survives. This is a
  photographic adjustment, so apparent distances in fog are illustrative. Rain also
  varies the path across the view. The 32 slices each hold scattering and transmission.
  Reuse skips 64 draws until lighting, projection or weather changes or the camera
  moves four metres.
- **Buildings.** The useful detail at these distances is often a bay or a whole storey.
  [View-Dependent Realtime Rendering of Procedural Facades with High Geometric Detail](https://www.graphics.rwth-aachen.de/publication/03196/)
  informed the choice of screen-dependent detail. Here the shader filters sills,
  mullions and glass by pixel footprint. Nine samples through a local 1 MiB height
  texture estimate skyline occlusion. A CPU pass over the decoded roof triangles
  produces this texture and the footprints for rooftop fittings. Selected pairs of
  rectangular low-rise roof triangles in London and Paris get a shallow pitch.
  Landmark and bridge faces are excluded. Trees use the cover and land masks.
  Roof features, tree crowns, light patterns and traffic are procedural impressions,
  with no individual equipment, tree or vehicle positions claimed as observations.
- **Landmarks.** The tower's iron coverage follows cross sections in the Paris mesh.
  Temporal sampling opens the lattice, and the platforms and girders retain their weight.
  The London clock dials, recesses in the Palace of Westminster, Parisian monuments
  and the banks of windows in Manhattan now modulate the light. The Paris cornice
  calculation previously brightened whole walls. It now affects a narrow strip.
- **Revisions.** A full cloud deck initially left bright specular flecks on the added
  geometry. It now receives the deck's mean direct light. Temporal averaging erased
  much of the precipitation. Nearby particles now draw after the final colour pass,
  with wind projected onto camera right. Unresolved headlights previously became
  bright, uninterrupted stripes. The new lighting varies along each avenue.
  A view-directed search in the water mask adds rippled spill near banks, including
  on lite. Outer height samples taper off to avoid repeated map-edge buildings.
- **Limits.** Large buildings with sparse outlines still read as blocks. The distant
  height field has coarser relief than the central mesh, particularly at oblique angles.
  Glass occlusion cannot recover exact reflected façades. Full-quality screen-space
  reflections lose objects outside the frame. Lite omits that pass. The tower's
  lattice and thin lights can shimmer. Snow brightens roofs without assuming
  measured accumulation. A real phone and a mid-range laptop remain the most useful
  next tests, especially during long sessions and rapid transitions.

## Measurements

Chrome 159.0.8154.59 in a visible window, ANGLE Metal on Apple M5, local Vite production
previews, full quality, 1920 × 1080 drawing buffer, pixel ratio 1. Each noon sample had
three seconds of warmup and five seconds of measurement with camera drift enabled.
A one-pixel read after animation callbacks forces GPU completion. Times include CPU
work and the forced wait. The browser's frame limit and vsync were disabled.
These are short single runs with a fixed clock and fixture weather. They establish
a local cost, without validating sustained 30 fps on mid-range or mobile hardware.

| City | Median ms before → after | p90 ms before → after | First frame submitted, ms | Model MB before → after | JS heap MB before → after |
| --- | --- | --- | --- | --- | --- |
| New York | 12.1 → 12.3 | 12.2 → 12.5 | 493 | 18.03 → 8.13 | 45.4 → 47.5 |
| London | 9.9 → 10.3 | 10.0 → 10.4 | 459 | 16.51 → 6.12 | 50.8 → 41.4 |
| Paris | 10.2 → 10.7 | 10.4 → 10.9 | 522 | 18.49 → 8.71 | 64.5 → 68.2 |

The added detail cost 0.2–0.5 ms per frame in these runs. New York at night measured
11.8 ms median and 12.0 ms p90. Rain measured 10.8 and 11.0 ms. The model request
count fell from 16 to 6 per initial visit. MB are decimal decoded response sizes.
The new performance mark records navigation to the first submitted city frame before
the loader fade. Network delivery on the public site was outside this test.

Chrome's heap reading is a snapshot after warmup and varies with collection.
Three's development counters returned to 26 geometries and 32 textures in New York
after 3, 6 and 9 rainy switches. An earlier run grew by one geometry per switch until
the particle buffers were explicitly disposed. Loader caches retain visited models.
GPU memory in bytes was unavailable. From the buffer formats alone, changing the
reflection copy from RGBA32F to RGBA16F saves 15.82 MiB at 1080p. Lite skips the copy.
The initial pixel budgets are 3 million full and 1.6 million lite. The interface
continues to render at the browser's native resolution.

## Reproduce

Use Node 22, the repository dependencies and Playwright resolvable through Node
or NODE_PATH. These runs used Playwright 1.63.0 with CHROME_CHANNEL=chrome.
Leave that variable unset for Playwright Chromium. Run the baseline and current
build in separate terminals. The temporary directory keeps the current work intact.

```sh
baseline=$(mktemp -d)
git archive 353b51c | tar -x -C "$baseline"
(cd "$baseline" && npm ci && npm run build && npm run preview -- --host 127.0.0.1 --port 5478 --strictPort)
```

```sh
npm ci
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 5480 --strictPort
```

Run the **current** capture scripts against both previews. The HTML gallery opens
directly from disk. Its hash records the city, scene and mode. Use B, A or P for
before, after or a pair. Select a screenshot to open it at its original resolution.

```sh
export CHROME_CHANNEL=chrome
sh scripts/review.sh http://127.0.0.1:5478/ review/cinema/before
sh scripts/review.sh http://127.0.0.1:5480/ review/cinema/after
node scripts/smoke.mjs http://127.0.0.1:5480/
for city in new-york london paris; do
  for port in 5478 5480; do
    node scripts/bench.mjs --city "$city" --shot noon --seconds 5 --warmup 3 --url "http://127.0.0.1:$port/"
  done
done
```

The gallery at `review/cinema/index.html` has 42 pairs. Each city includes nine
desktop conditions, three lite phone views and two forecast layouts. The November
2026 dates, local offsets, weather fixtures, reduced motion and viewport sizes
are in [shots.mjs](../scripts/shots.mjs) and [review.sh](../scripts/review.sh).
Temporal jitter and GPU filtering can change individual pixels. Run the smoke test
against the development server to also check GPU object counts. The test exercises
keyboard focus, layout and scrolling, hash and swipe handling, rapid changes,
plaster, absent weather and a failed model request. A separate live browser check
received both Open-Meteo responses and showed the current forecast on desktop and phone.
