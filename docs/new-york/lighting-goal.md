# New York: light, shadow and shading

The brief for making the photographic Manhattan (`src/city/real/`) read as a photograph through its light alone.
Written 2026-12-22 from commit `e3ed0a1`, after reading the renderer and looking at captures of every New York
condition in `scripts/shots.mjs`. New York comes first; what works here is meant to carry to the other five later.

## 1. The target

Someone who knows the city sees the page and takes it for a photograph from a helicopter over the harbour. After
dark it holds up beside a current game (Cyberpunk 2077, GTA VI): deep blue-teal shadow against warm light, glow
round real sources, wet streets and water that carry the light. One thing that looks slightly wrong breaks it.

Each time of day should be recognisable from its light with the interface hidden. Today several are not.

## 2. Scope

In scope: sun, sky and ambient light, bounce, shadows, occlusion, how materials respond to light, glass, water
reflections, haze as it affects light, clouds' effect on light, night lighting, exposure, grade and tone curve.
Desktop and the lite (phone) version.

Fixed:

- Camera, framing, drift, building geometry, map data, the interface and its layout.
- The plaster studio (`?real=0`) and the other five cities. They must look the same afterwards.
- The rules in CLAUDE.md, above all: no invented data, no AI-generated images, one weather reading, no hard cuts,
  no per-frame React state, phones get a lighter version and never a broken one, credits stay on screen.
- The existing dependencies. No post-processing library.

Procedural facade colour and window patterns may change where they stop the light from reading. Building shapes may not.

If something out of scope is what holds the picture back, write it in the final report and carry on.

## 3. What is wrong now

### Seen in the captures (1920 x 1080, `?lite=0`)

Tone figures are display values from 0 to 1, luma, over image rows 190 to 930, which leaves out the interface's
dark gradients. p1 and p99 are the 1st and 99th percentiles.

| Condition | p1 | median | p99 | What it looks like |
| --- | --- | --- | --- | --- |
| Noon | 0.16 | 0.51 | 0.77 | Flat under a blue veil. No real highlights, no deep shadow. Midtown fades out. |
| Golden hour | 0.21 | 0.62 | 0.83 | Beige, not golden. Sunlit and shaded walls are close in value. Low sun gives little drama. |
| Sunrise | 0.24 | 0.64 | 0.80 | One pink-mauve wash. Almost no direction to the light. |
| Twilight | 0.11 | 0.27 | 0.59 | One purple tint over city, water and air. No blue hour, no brighter western sky in the glass or water. |
| Night | 0.03 | 0.07 | 0.56 | Buildings are black cut-outs with a window grid. Avenues are flat beige ribbons with hard edges. Water is black. |
| Overcast | 0.21 | 0.55 | 0.67 | Grey, with little shape in the buildings. |

Also seen:

- **Golden hour:** one facade in Midtown, at about pixel (455, 300), is a solid white triangle. A flat face
  mirrors the sun as one sheet.
- **Close up at noon:** the random light and dark panels on facades read as tweed or plaid. They are stronger than
  the shadows, so they hide the form. Brick is a saturated orange-red over too much of the city.
- **Glass:** towers are evenly tinted teal or royal blue. They show little sky gradient, sun or neighbouring city.
- **Rain:** nothing looks wet. **Snow:** very low contrast. **Fog:** Lower Manhattan is a faint silhouette and
  everything else is blank grey.
- **Phone at noon:** clearer and better lit than the desktop view. Find out why; it is a useful clue.

### Found in the code

Facts, with places to start. Line numbers are from `e3ed0a1`.

1. **Occlusion darkens sunlight.** `src/city/plaster.js:146` multiplies `directDiffuse` by up to 35% of the baked
   occlusion. The studio shares this line.
2. **New York misses work the other cities got.** It is excluded from the bounce and sky-direction block in
   `materials.js` (from line 347), from GTAO (`RealCity.jsx:340`) and from the open-sky and cloud pass
   (`RealCity.jsx:347`). Some of those are fudges, so judge each before adopting it.
3. **GTAO multiplies the finished pixel** (`pipeline.js:161`), sunlight and emitted light included. It was rejected
   for New York for that reason. The research doc names the version worth trying: indirect light only.
4. **There is no light between buildings.** A sunlit wall does nothing for the shaded wall across the street.
5. **Shadows stop at the model's edge.** `fitShadow` (`rig.js:66`) fits the plinth only. The 4,205 surrounding
   towers outside it, including Long Island City and Jersey City, cast no mapped shadow.
6. **Surrounding low-rise shadows reach 64 m** (`materials.js:583`, eight steps of 8 m) and heights are cut at 40 m.
   At golden hour the sun is 6.3 degrees up and a 30 m building's shadow is about 270 m long.
7. **The shadow map is no longer a texel per pixel.** Cascades, contact and soft shadows were rejected when the
   camera was 17 km away. It is now 13.9 km from its aim point with a narrower lens: roughly 1.3 m a pixel at Lower
   Manhattan and 1.8 m at the aim point. The map measures 1.8 x 1.3 m a texel at noon. On a high-density display
   the pixels are half that. Reopen the decision.
8. **Shadow bias is large.** `-0.0004` over an 8.9 to 9.7 km depth range is 3.6 to 3.9 m along the ray, about a
   storey. The building geometry has no `normal` attribute, so check whether `normalBias = 2.5` does anything.
9. **Facade colour and reflection carry hand-set multipliers:** `materials.js:265` (0.54 to 1.28 at random), `:273`
   (glass albedo up to 1.65) and `:323` (sky reflection up to 2.1). They break energy conservation and probably
   cover for missing light.
10. **Sky light may be strong against the sun.** At noon the probe read about 47 for the sky on level ground and 106
    for the sun: sun plus sky is 3.3 times the sky alone. Check that against published clear-sky values for a
    29 degree sun and 30 km visibility.
11. **By day, 60% of the exposure follows the frame's own mean** (`RealCity.jsx:320`). That may be cancelling the
    differences between conditions.

### Suspected, not checked

Purple twilight and pink sunrise could come from the sky model, the haze colour, the ACES curve's hue shifts or the
grade. The noon veil could be the haze amount, its colour or the weak sun. Isolate the cause before changing a number.

## 4. How to work

**Fix causes in this order,** because each step changes what the next one should be:

1. Reference photographs and measurements.
2. The balance of sun, sky and bounce in linear light, with the grade off.
3. Shadows.
4. Occlusion and light between buildings.
5. Material response: masonry, glass, roofs, ground, water.
6. Haze and weather.
7. Night and twilight.
8. Exposure, tone curve and grade, last and lightly.

A grade that hides a lighting fault is not a fix. When a physical term goes in, remove the multiplier it replaces.

**References.** `docs/reference/` is not on this machine. Download the photographs listed in `docs/reference.md`
from their Commons pages, a few seconds apart because the API returns 429 otherwise. Add matches for sunrise, snow,
fog and late night, and credit them in the same table. Never ship them.

**One change at a time.** Capture before and after, open both at full size, crop to 100%, and say what is better and
what is worse. Keep it only if it is better beside the photograph. Record rejected attempts and why.

**Look at debug views.** Build dev-only views for sun only, sky only, bounce, occlusion, shadow, albedo and emitted
light, and use them to find which term is wrong. They must not work in a build.

**Techniques worth considering.** These are options, not a checklist:

- Cascades or a second shadow map for the surroundings; a tighter fit to what the camera sees; slope-based bias;
  a penumbra that widens with distance from the caster.
- Separate targets for direct, indirect and emitted light, so occlusion touches only the indirect part.
- One-bounce light baked per vertex or in a low-resolution volume, redone only when the sun moves.
- Reflections traced through the existing roof-height texture that return the neighbour's lit colour, not just
  "blocked".
- Specular antialiasing and slight per-pane tilt, so the sun breaks into glints and not sheets.
- At night, lamps as separate pools with falloff, light spilling up the lower walls, skyglow that separates roofs
  from streets, and reflections on wet asphalt.

Read the documentation and papers for anything you are unsure of. The scene is static, so prefer work redone when
the sun moves over work done every frame.

**Do not disturb the rest.** Keep New York's changes behind its own settings or compile-time branch. A shared fix
that would improve another city goes in the report as a recommendation.

## 5. What each condition must show

- **Noon:** crisp shadows with blue, readable detail inside them. South-facing walls clearly brighter than west.
  Real highlights on pale stone and roofs. Midtown recedes and still has shape.
- **Golden hour:** warm light on the upper towers, streets already in cool shadow, long shadows across the low-rise
  and the water's edge, scattered glints on glass and no white sheets.
- **Sunrise:** light from the east-south-east, clearly different from golden hour. Rim light on eastern faces, cool
  western faces towards the lens.
- **Twilight:** deep blue ambient, a warm band from the west in glass and water, windows balanced against the sky.
- **Night:** lamps and shopfronts make pools and gradients. Unlit walls and roofs are faintly visible against the
  glow. The water carries long broken reflections. Windows vary, and Times Square lights its surroundings.
- **Late night:** fewer windows, streets still lit, cooler and quieter than the evening.
- **Overcast:** soft and directionless, with form from occlusion in streets and courtyards. Not flat.
- **Rain:** dark wet streets and roofs, reflections, lower contrast with distance.
- **Snow and fog:** bright roofs against darker walls in snow. In fog, layers of towers that fade one after another.
  Visibility still follows the reading.
- **Phone:** the same light with fewer samples.

## 6. Done means all of this

**Picture**

- [ ] For each condition in section 5, a side-by-side of before, after and reference has been opened and judged,
      with one sentence on what still differs.
- [ ] Noon and golden hour use the tonal range as their references do. State p1, median and p99 for the reference,
      before and after. Mask the interface and any sky the photograph shows.
- [ ] Sunlit-to-shaded ratios on one pale and one dark facade are stated in linear light for reference, before and
      after, at noon and golden hour. Photographs are tone-mapped, so treat theirs as approximate.
- [ ] No clipped facade sheets from sunrise to sunset. Check at least every 20 minutes on 22 November and 21 June.
- [ ] Shadows meet their buildings at 100% crop, with no acne, no visible gaps and no edge at the plinth boundary.
- [ ] No crawling, flicker or ghosting over 10 seconds of camera drift, day and night.
- [ ] Changes of sun and weather still ease in, and shadows do not pop as the sun moves.

**Engineering**

- [ ] `npm test` and `npm run build` pass. New tests cover the new light, shadow and exposure calculations.
      The baseline is 55 passing.
- [ ] `scripts/smoke.mjs` passes against the dev server, including GPU resource counts after repeated city changes.
- [ ] The other five cities and the plaster studio match their baseline captures. Two baseline runs define the noise.
- [ ] Full quality at 1920 x 1080 on this M5: median at most 14 ms at noon, golden hour, night and rain. The
      baseline at noon is 11.9 ms, headless on the dev server. Lite: at most 10% slower than its baseline.
- [ ] Performance is measured in back-to-back before and after pairs with nothing else running on the GPU.
- [ ] If the 14 ms limit costs a clearly better picture, meet the limit and report the alternative with its cost.

**Record**

- [ ] `docs/new-york/lighting.md`: causes found, changes kept, attempts rejected, measurements, remaining limits.
- [ ] A dated entry in `DECISIONS.md`, and CLAUDE.md updated where it is no longer true.
- [ ] A local gallery at `review/new-york-light/index.html`.

## 7. Practical notes

- Playwright is not in the project. Set
  `NODE_PATH=/Users/keith/.npm/_npx/e41f203b7505f1fb/node_modules` and `CHROME_CHANNEL=chrome`. If that cache is
  gone, install Playwright in a temporary directory.
- Headless Chrome here renders on the M5's GPU through Metal, so its frame times are real. Check the renderer string.
- Capture with `scripts/shots.mjs --city new-york --settle 2500`, up to three processes at once. Run
  `scripts/bench.mjs` alone. Put timeouts on both.
- `?at=`, `?wx=`, `?cam=` and `?still` work on the dev server only. `window.__real` exposes the live scene there.
- Make the baseline from `git archive e3ed0a1` in a temporary directory, before the first change.
- Leave the untracked `AGENTS.md` alone. Do not commit, push or deploy.
