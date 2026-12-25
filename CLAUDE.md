# schwe

schwe.org: New York, London, Paris, Tokyo, Sydney, Mecca and Hong Kong as matte white architectural models in a studio, shot with a long
lens. All seven are also drawn as photographs (src/city/real/, on by default, `?real=0` for the plaster):
the same models, sun and weather through a game-style renderer. Each model is lit by its city's real sun at this minute, lights its windows after dark, and stands
under its city's current weather. The weather interface is the only interface. Switching cities is the
main interaction.

DECISIONS.md is the log of why things are the way they are. Its entries before 2026-11-10 describe the
frozen-rain film this replaced (tag `pre-salvage`); none of them bind.

## Stack

Vite 8, React 19, React Three Fiber 9, drei 10, three, SunCalc, detect-gpu. JavaScript, not TypeScript.
Node 22. No GSAP, no scroll library: the page is one fixed picture. The studio has no post-processing; the
photoreal cities render through their own passes (src/city/real/pipeline.js), no postprocessing library.

## Commands

    npm run dev        the site at localhost:5173
    npm run build      production build into dist/
    npm test           node --test (light, weather parsing, camera framing, roof detail and GPU tiering)
    npm run models:fetch -- --city new-york   Overture Maps extract into data/models/ (needs python3 + duckdb)
    npm run models -- --city new-york         data/models/ -> public/models/new-york.glb and -ground.png
    python3 scripts/models/cover.py --city new-york && node scripts/models/cover.mjs --city new-york
                                              parks and trees on the plinth -> public/models/new-york-cover.png
    python3 scripts/models/context.py --city new-york && node scripts/models/context.mjs --city new-york
                                              the surroundings -> public/models/new-york-context.{png,bin,json}
    python3 scripts/models/hong-kong.py       Hong Kong's relief and heights from the Lands Department, after fetch, cover.py and
                                              context.py, before the .mjs builds (needs numpy, scipy, shapely, pyproj, pillow)
    PYTHON=... sh scripts/hong-kong-rebuild.sh   the whole Hong Kong build in a temporary directory, compared byte for byte
    sh scripts/hong-kong-studies.sh http://localhost:5173/   Hong Kong's viewpoint studies (dev server)
    sh scripts/hong-kong-review.sh http://localhost:5173/    Hong Kong's captures, close-ups, regressions and local gallery
    sh scripts/hong-kong-bench.sh http://localhost:4173/ [baseline]   measure Hong Kong, and with a baseline the other six
    node scripts/shots.mjs [--city paris|london|tokyo|sydney] [--url ...]   noon, golden hour, night, rain (and, for
                                              Paris and London, overcast) screenshots -> docs/shots/,
                                              docs/paris/shots/, docs/london/shots/, docs/tokyo/shots/,
                                              docs/sydney/shots/ (Tokyo also takes
                                              --only june, late-night, iki or miyabi)
    xvfb-run -a node scripts/bench.mjs [--city paris|london|tokyo|sydney]   frame time at 1920 x 1080 in a headed Chrome
    node scripts/smoke.mjs http://localhost:5173/    browser checks, including GPU resource counts in dev
    sh scripts/review.sh http://localhost:4173/ review/cinema/after    comparison captures (docs/cinema.md)
    python3 scripts/models/plateau.py         Tokyo's surveyed heights, after fetch and context.py, before both builds
    node scripts/models/streets.mjs            Tokyo's main roads into tokyo-context.json (context.mjs does too)
    sh scripts/tokyo-review.sh http://localhost:4173/    paired full and lite captures plus the local gallery
    sh scripts/tokyo-bench.sh http://localhost:4173/     measure both renderers in headed Chrome
    python3 scripts/models/mecca.py           Mecca's relief and DSM-residual heights from Copernicus GLO-30, after fetch,
                                              cover.py and context.py, before the .mjs builds (needs numpy, scipy, shapely)
    sh scripts/mecca-rebuild.sh               the whole Mecca build in a temporary directory, compared byte for byte
    sh scripts/mecca-studies.sh http://localhost:5173/   Mecca's viewpoint studies (dev server)
    sh scripts/mecca-review.sh http://localhost:5173/    Mecca's captures, close-ups, regressions and local gallery
    sh scripts/mecca-bench.sh http://localhost:4311/ [baseline]   measure Mecca, and with a baseline the other five
    python3 scripts/models/sydney.py          Sydney's relief from the NSW contours, after fetch, before build.mjs
                                              (needs scipy + shapely; its output is in the repository)
    sh scripts/sydney-review.sh http://localhost:5173/   Sydney's captures and local gallery (dev server)
    sh scripts/sydney-studies.sh http://localhost:5173/  the viewpoints that were compared (dev server)
    sh scripts/sydney-bench.sh http://localhost:4173/    measure Sydney, and with a second URL the other four
    node scripts/stages.mjs [--city paris|london] --url ...    the photoreal stack one technique at a time

Never push or deploy without being asked.

Dev-only query parameters (none work in a build):

    ?at=2026-11-10T17:00Z   pretend it is that moment
    ?wx=rain|snow|fog|overcast|clear   stand in for the selected city's weather
    ?cam=bearing,elevation,distance,fov[,east,up,north[,near]]   try a view
    ?still                  stop the camera's drift
    ?view=sun|sky|bounce|vis|shadow|albedo|gloss|emit|lamps   isolate light in any city, including its details and trees

`?lite` and `?lite=0` force the phone or desktop version anywhere. `#london` selects a city. `?real=0`
keeps the cities plaster in the studio; `?fx=-taa,-ssr` (any of aerial, ibl, pbr, ssr, taa, bloom, wet, shafts, clouds,
grade) turns photoreal techniques off and `?fx=+gtao` turns the trial GTAO on, anywhere; `?tm=agx` or
`?tm=aces` overrides the city's tone curve.

## Map

    src/App.jsx              weather fetching, city selection (click, arrow keys, swipe, hash), loader
    src/city/cities.js       the seven cities and their hand-picked views (wide and tall)
    src/city/look.js         sun + weather -> every number the scene is lit by; blendable
    src/city/Stage.jsx       canvas, camera rig, light, shadow map, the move between cities
    src/city/Maquette.jsx    one city: GLB, plinth with the ground map, its patch of floor
    src/city/plaster.js      the plaster material: baked occlusion, night windows, street glow
    src/city/newYork.js      New York's own night: lamp colours, Times Square, crowns, red roof lights
    src/city/london.js       London's night: lamps, landmarks, the Eye, bridges, the Embankments
    src/city/paris.js        Paris's night: lamps, the Eiffel Tower's schedule, monuments, the Champs-Élysées
    src/city/tokyo.js        Tokyo classification, windows, shops and bridge lights
    src/city/sydney.js       Sydney classification, windows, quay and street lamps
    src/city/mecca.js        Mecca's windows, valley lamps and roads after dark
    src/city/hongKong.js     Hong Kong's classification, windows, shops, lit landmarks and the hours they go out
    src/city/real/cityLight.js   every city (`LIGHTS`): sky scale, exposure, the two shadow maps, the
                             volume of sky, bounce and lamp light (lighting.md in docs/new-york, london, paris,
                             tokyo, sydney, mecca and hong-kong)
    src/city/real/mecca.js   Mecca's facades, rock, roads and marble; precinct.js (the Kaaba, the mosque, the
                             minarets), haram.js (the lamps as light), minarets.js (where the minarets stand) and abraj.js
                             (Abraj Al Bait and the clock's dial)
    src/city/real/hongKong.js   Hong Kong's facades, landmarks, forest and harbour water; waterfront.js (the lamps as light),
                             starFerry.js (where the vessels go), harbourCraft.js (their hulls) and lowCloud.js (cloud on
                             the Peak, worked out from the reading; a setting any city could take)
    src/city/relief.js       Sydney's, Mecca's and Hong Kong's height grids, shared by the build, the ground, the trees and the tests
    src/city/real/sydney.js  Sydney's facades, ground and harbour water; opera.js (the shells and the shell
                             shader), harbourBridge.js, terrain.js, fleet.js (where the vessels go),
                             harbour.js (their hulls, and the bridge's cars) and quays.js (the lamps as light, and
                             their columns on the water)
    src/city/real/tokyo.js   Sumida surfaces and reflections, with geometry in skytree.js and sumida.js
    src/city/real/cityLights.js   Tokyo's street lamps and the pools of light under them, far lights and moving traffic on
                             the mapped streets
    src/city/nightKit.js     Shared windows, floodlights, street lamps, traffic
    src/city/solids.js       per-building facts worked out at load, the draw split, red obstruction lights
    src/city/Precip.jsx      rain and snow over a plinth or near the photographic lens
    src/content/cityWeather.js   one Open-Meteo request for all cities; parsing
    src/content/models.json  each model's centre, plinth and night flags (shared with the build scripts)
    src/ui/                  CityPanel (corner readout, cities, credit), WeatherPanel and its charts
    src/city/rig.js          the camera's views and drift, the shadow fit, city clocks, the shared look object
    src/city/real/           the photoreal cities: RealCity.jsx (the component, its frame, each city's
                             STYLES), look.js (sun, haze, clouds, exposure from the reading), atmosphere.js
                             (Hillaire's sky and air), clouds.js, materials.js (facades, ground, water,
                             context; CITY_GLSL), paris.js and london.js (each city's facades, roofs, water, night),
                             camera.js (framing), detail.js (height texture, roofs and trees), pipeline.js
    scripts/models/          fetch.py (Overture -> JSON), build.mjs (JSON -> GLB + ground map), cover.*,
                             context.* (parks; the surroundings)
    docs/                    rendering-research.md (techniques, sources, results), reference.md (the
                             photographs; files gitignored), assets.md (licences), shots/; paris/ and london/
                             the same for Paris and London, with lighting.md in each. tokyo/ has rendering-research.md, lighting.md and
                             reference.md; so have sydney/, mecca/ and hong-kong/

## Rules

- No AI-generated images, video or art. Geometry comes from OpenStreetMap via Overture Maps (and, for Tokyo,
  building heights from Japan's open PLATEAU data; for Sydney, relief from the NSW government's contours; for Mecca, relief and some heights from the Copernicus DEM; for Hong Kong, buildings and relief from the Lands Department, packed as fetched in scripts/models/hong-kong-buildings.xz); pictures of the site are screenshots of the site.
- Never invent data. Unread weather shows clear skies and the interface says "weather unavailable".
  A building with no mapped height gets the city's median, and the build prints how many did.
- The scene and the interface read the same weather object. Do not add a second request for either.
- 60 fps on a mid-range laptop in the studio; the photoreal cities' target is 30 fps at 1080p (not yet
  verified on a mid-range device, see docs/cinema.md for Apple M5 measurements). The scene is static: the shadow map is redrawn
  only when the sun moves or the city changes; the sky's tables and environment only when the sun or the
  weather moves. Keep it that way. Phones get the lite version (smaller shadow map, lower pixel
  ratio, fewer particles), never a broken one.
- No hard cuts. The plaster camera travels between models. The photographic view fades out and
  returns after the new city's first frame. Changes in light or weather ease in.
- When in doubt, remove an effect.
- Frame-rate numbers from headless Chrome mean nothing (software rendering). Measure on real hardware.
- Per-frame values live in plain objects mutated in useFrame (the look, the rig), never React state.
- Credits stay on screen: OpenStreetMap contributors and Overture Maps (ODbL), Open-Meteo (CC BY 4.0), and
  PLATEAU (MLIT, CC BY 4.0) with Tokyo, NSW Spatial Services (CC BY) with Sydney, the Copernicus DEM (DLR, Airbus,
  EU and ESA) with Mecca, and the Hong Kong Lands Department (public/hong-kong-data.txt) with Hong Kong.
- Mecca shows no people, in any mode: no figures, crowds, silhouettes, or particles or dots that stand for them.
