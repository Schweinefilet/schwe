# The Thames and the Seine

December 2026 · Live WebGL views · Baseline `201d1a9`

Open [the local comparison gallery](../review/atlas/index.html) in a browser. Switch between the two cities with **C**, change viewport with **M** and use the arrow keys to step through the nine conditions. Each pair uses the same local instant, weather fixture, pixel ratio and settle time. Click either image to see the full capture. The photographs have their own dates, viewpoints and credits.

| | London | Paris |
| --- | --- | --- |
| Noon | [![London at noon](river-views/london-noon.jpg)](river-views/london-noon.jpg) | [![Paris at noon](river-views/paris-noon.jpg)](river-views/paris-noon.jpg) |
| Low cloud | [![London under cloud](river-views/london-overcast.jpg)](river-views/london-overcast.jpg) | [![Paris under cloud](river-views/paris-overcast.jpg)](river-views/paris-overcast.jpg) |
| Portrait | [Westminster after dark](river-views/london-night-phone.jpg) | [Eiffel Tower after dark](river-views/paris-night-phone.jpg) |

## Choosing the views

The previous long lenses placed almost every roof against another roof. The top of the picture showed the end of the mapped area. Moving the camera much closer brought the horizon into view, separated the roofs by parallax and made the absence of physical structure on the landmarks especially conspicuous.

I used the foreground, subject and context test from [Łukasz Grzesiczak’s architectural framing study](https://cgconnect.chaos.com/insights/articles/6548d781-framing-and-composition-in-architectural-visualization-based-on-photographic-principles-part-1?from=cgarchitect). A useful check was to follow the river through the frame and see where it disappeared. The initial browser studies are at the foot of each gallery page. The working folder also includes the subsequent adjustments to height, bearing, light and materials.

| City and viewport | Bearing | Depression | Distance to target | Approx. camera height | Vertical field of view |
| --- | ---: | ---: | ---: | ---: | ---: |
| London desktop | 45° | 4.9° | 1,510 m | 180 m | 18.8° |
| London portrait | 39° | 6.7° | 1,480 m | 222 m | 21° |
| Paris desktop | 55° | 5.3° | 1,350 m | 260 m | 22° |
| Paris portrait | 39° | 5.8° | 1,360 m | 289 m | 24.6° |

Heights are relative to the model plane and exclude camera drift. [Camera settings](../src/city/real/camera.js) interpolate the target, azimuth, elevation, distance and lens through tablet widths. Both cities use a 35 m near plane. The former 2 km plane would clip their subjects. New York retains its original camera and clipping range.

## London

The first five daytime views tested bearings of 35°, 70°, 240°, 16° and 62°. More studies followed the bend from either bank. Looking farther east kept the Shard in play but compressed the water and overlapped the Eye with offices. The chosen view looks northeast past Westminster, follows the river under the bridges and lets the City rise on the right. The Shard remains at its geographic position outside this crop. Portrait moves higher and farther north in the frame to keep the clock, wheel and Victoria Tower apart.

[Katie Chan’s Westminster aerial](https://commons.wikimedia.org/wiki/File:Aerial_view_of_London_from_LHR_approach_(07).jpg) shows how much open water separates the landmarks. [Jon Connell’s hazy approach](https://commons.wikimedia.org/wiki/File:Aerial_view_of_area_west_and_southwest_of_the_City_of_London.jpg) helped set the distance at which the offices lose contrast. The [London photo register](london/reference.md) also includes low cloud, evening terraces, rain and the mix of white and amber street lighting.

- [Westminster](../src/city/real/westminster.js) builds the wheel from a triangular rim, paired spokes, hub, inclined support and 32 external capsules. The [engineering account in Ingenia](https://ingenia.org.uk/articles/the-wheel-the-british-airways-london-eye/) guided the arrangement. The thin cables and capsule rings are intentionally heavier than true scale to survive filtering.
- The foreground gets a separate clock belfry, corner piers, spires, a crown on Victoria Tower, lamps and railings. The clock hands use London time. Individual stone bays break the floodlighting. Brick, slate, dormers and chimney pots give the terraces a finer rhythm than the office glazing.
- The first river tests showed disconnected decks and buildings standing on the water. The current scene retains the mapped crossings and adds piers, arch ribs, cables, quay edges and passenger boats. The warmer water body shows through reflected sky and moving wind waves. The lite view intersects a reflected ray with the wheel plane to recover its nightly colour without a second scene buffer.

## Paris

The first six daytime views tested 88°, 132°, 47°, 309°, 17° and 245°. The westward and axial views lost the long curve of the Seine. In the northeast views, raising the camera brought the arch and the feet above the foreground façades. The desktop lens places the tower right of centre with Pont d’Iéna to the left. In portrait the eye follows the near side of the tower from the gardens to the mast. The narrower river view leaves space around the structure.

[Medium69’s view along the Seine](https://commons.wikimedia.org/wiki/File:Paris_-_20150801_16h07_(10628).jpg) informed the width and density of the quay planting. [Ed Webster’s overcast photograph](https://commons.wikimedia.org/wiki/File:Eiffel_Tower_2,_Paris_8_October_2011.jpg) clarifies the gaps between the legs and the thickness of the galleries. The [Paris photo register](paris/reference.md) includes the zinc roofs, limestone, warm evening façades and the beacon under cloud.

- [The tower](../src/city/real/eiffel.js) replaces the old perforated solid in photographic mode. Its four bases fit a 125 m square. The frame follows a series of inner and outer widths, with repeated diagonal braces, curved arch ribs, inclined lift guides, projecting galleries and a mast ending at 330 m. The [published dimensions](https://www.toureiffel.paris/themes/custom/tour_eiffel/assets/Fiches/EN/en_10_la_tour_en_chiffres.pdf) and [historic plates](https://www.e-rara.ch/zut/download/pdf/8976346#page=16) informed the proportions. The individual sections are visual approximations.
- Warm primary members, dimmer internal braces and darker enclosed galleries keep the structure open at night. A pair of sweeping beams uses the distance between the viewing ray and the beacon axis, clipped by scene depth. It shares the existing local floodlighting schedule. Reduced motion holds the sweep still.
- The [quays and gardens](../src/city/real/seine.js) use rows of varied tree crowns, stone embankments, bridge arches, lamps, boats, paths and lawns. The roof treatment adds folded zinc slopes, stone dormers, pots and two levels of iron balcony to nearby streets. Farther away, filtered material patterns carry the detail.

## Rendering choices

[Architecture](../src/city/real/architecture.js) reads the actual wall edges and places the cornices, sloped roofs and stacks in local metres. Repeated pieces share geometry and use per-instance transforms, colour and emission. A separate index buffer removes the old wheel and tower and suppresses small extrusions on the mapped water. The plaster studio keeps the original geometry. The existing [geography and licence register](assets.md) applies. All added structures are built in code. The photographs stay outside the application.

I revisited contact shadows because roof slopes and projecting balconies now occupy enough pixels to show their shadows. Desktop London and Paris use the existing GTAO pass at 0.68 strength. Lite omits it and screen-space reflections. The local roof height field still limits reflected sky on glass. Under a cloud deck, a broad directional term on the indirect light separates exposed stone from recessed walls. Snow sits on upward-facing roof surfaces and broken patches of foliage. Window occupancy varies by bay and storey, with separate warm and cool sources.

[Microsoft Flight Simulator’s developer views](https://docs.flightsimulator.com/html/Developer_Mode/Menus/Options.htm) and [Guerrilla’s real-time cloud study](https://www.guerrilla-games.com/read/the-real-time-volumetric-cloudscapes-of-horizon-zero-dawn) informed the separation of cloud structure, motion and illumination. The renderer retains the atmospheric lookup tables, sky-derived lighting and local solar vector. A wind-shifted procedural field adds structure above the horizon. Distant surfaces converge to the same colour as the air. Fog shortens that transition. The visible cloud field is directional and inexpensive, with the existing camera volume handling aerial perspective.

## Measurements

The figures below come from Chrome with ANGLE Metal on an Apple M5. Both builds used a 1920 × 1080 drawing buffer, device scale 1 and full quality. Each run used a four-second warmup and seven seconds of camera motion. [The benchmark](../scripts/bench.mjs) synchronizes CPU and GPU with a pixel readback. FPS is the reciprocal of median work time. The interval column measures the browser’s actual median frame spacing. These are short local runs with frame limiting disabled.

| City | Scene | Frames | Median work | 90th percentile | Median interval | FPS | First frame |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| London | Original noon | 689 | 10.0 ms | 10.5 ms | 10.0 ms | 100.0 | 468 ms |
| London | Noon | 535 | 13.1 ms | 13.3 ms | 13.2 ms | 76.3 | 514 ms |
| London | Night | 573 | 12.3 ms | 12.4 ms | 12.3 ms | 81.3 | 530 ms |
| London | Rain | 583 | 12.0 ms | 12.2 ms | 12.1 ms | 83.3 | 532 ms |
| Paris | Original noon | 642 | 10.8 ms | 11.2 ms | 10.8 ms | 92.6 | 512 ms |
| Paris | Noon | 471 | 14.9 ms | 15.0 ms | 14.9 ms | 67.1 | 621 ms |
| Paris | Night | 498 | 14.1 ms | 14.2 ms | 14.1 ms | 70.9 | 635 ms |
| Paris | Rain | 492 | 14.2 ms | 14.4 ms | 14.3 ms | 70.4 | 639 ms |

At noon the extra work cost 3.1 ms in London and 4.1 ms in Paris. All measured 90th percentiles stayed below the 33.3 ms frame budget on this machine. First frame measures navigation to the first submitted frame on a local server. It excludes network delivery over the public internet and the loader fade. Shader compilation can vary considerably between launches.

The 27 automated tests, production build and Chrome smoke suites passed. The build still warns about the main JavaScript chunk at 1.45 MB minified, 420 kB gzip. On the development server Three reported 24 geometries and 32 textures after each of three, six and nine switches. JavaScript heap usage fluctuated substantially during those switches. The production browser also received successful responses from both Open-Meteo endpoints and showed drizzle in London and overcast skies in Paris during the same session.

## Checks and limits

- The gallery has 36 matched pairs from Chrome on 22 November 2026 fixtures. Each viewport covers noon, sunrise, golden hour, blue hour, night, overcast, rain, fog and snow. Desktop uses 1440 × 900. Mobile uses a 390 × 844 viewport and the lite renderer. The 25 reference photographs illustrate framing, materials or light. Exact aerial matches for every weather condition were unavailable.
- For New York, a browser probe captured the 100th draw to the default framebuffer at the same fixed clock and weather. Full-scale RGB root mean square differences from the baseline were 0.0904% at noon and 0.0669% at night. Capturing by elapsed time alone produced larger differences as the temporal filter sampled different frames.
- Buildings and streets beyond the central model still use simplified massing and a height field. Façade bays and some roofs repeat, especially around the Paris foreground. The procedural vegetation retains an autumn palette. The bridges, static boats and vehicles are scale cues. Traffic lights, waves, weather and the camera animate. Window use, Eye colours, beacon timing and snow cover are illustrative.
- Screen-space reflections can lose off-screen features or show grain in strong highlights. The lite wheel reflection approximates the rim alone. No physical phone or separate mid-range laptop was available for performance testing.

## Repeating the comparison

Serve the production build of `201d1a9` on port 5498 and the new build on port 5499. Use a separate checkout for the baseline. The current scripts need Playwright available to Node and the Chrome channel installed. The gallery itself opens from disk. Locally saved early studies are included when present.

```sh
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 5499 --strictPort
```

In another terminal with both previews running, run the following commands.

```sh
export CHROME_CHANNEL=chrome
node scripts/atlas.mjs --before http://127.0.0.1:5498/ --after http://127.0.0.1:5499/ --download
node scripts/smoke.mjs http://127.0.0.1:5499/
node scripts/bench.mjs --city london --shot noon --warmup 4 --seconds 7 --url http://127.0.0.1:5499/
```

The download flag fetches missing Wikimedia Commons thumbnails. Image credits and licence links appear beside each reference. With the images in place, `node scripts/atlas.mjs` rebuilds the HTML offline. Raw measurements and intermediate studies live in the ignored `review/atlas/` directory.
