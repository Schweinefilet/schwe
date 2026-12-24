# Tokyo's light

How the photographic Tokyo is lit, what was wrong with it, and what was measured. Work done on 24 December 2026 on top of
commit 2af84c9, following [the brief](lighting-goal.md). The settings are `LIGHTS.tokyo` in src/city/real/cityLight.js, which
New York, London and Paris share. The rest is in tokyo.js, cityLights.js, horizon.js, atmosphere.js, materials.js, pipeline.js and
RealCity.jsx. The before, after and reference pictures are in review/tokyo-light/index.html, which is local only because
it holds the photographs. It replaces what [rendering-research.md](rendering-research.md) said about light.

## Causes and changes

| Fault | Cause, as confirmed | Change |
| --- | --- | --- |
| Violet and navy stain in Skytree's June shadow | The light shafts took their loss from the finished colour | Tokyo takes the near cities' path: the loss comes from the beam and eases in at the horizon |
| A line across sky and tower at the horizon | The glow round the sun began at a ray height of zero | The glow has no cut |
| Skytree a pale cut-out against the June sun | Glow and haze were laid in front of it as if it were far away | Haze starts at 2,700 m, beyond the tower, and the glow keeps its colour instead of burning out |
| Purple twilight, mauve sunrise | The atmosphere's three wavelengths were shown as red, green and blue, and the sky was painted | The shared conversion to sRGB, and a sky read from the one that lights the walls. The cirrus keeps its shapes and is lit by that sky and sun |
| Cream veil at golden hour | Low-sun haze in front of the near city, with exposure following the frame's mean | An incident meter, and clear air as far as the tower |
| Shadows over a metre a texel | One map spread over the whole plinth | One map fitted to the near view and a second for the far city. Skytree is drawn into both |
| Skytree, house roofs, bridges, expressway, cars and trees lit apart from walls | Each had its own light | All take the same sun, shadow, sky, bounce and lamps |
| Roofs a fifth too low in the light volume | One height scale was fixed for every city | The scale is a setting, and Skytree's solid block is hollowed out for light |
| A blue river | A blue body, a painted reflection and a 0.58 multiplier | A grey-green body under the real sky. The painted patches and the multiplier are gone |
| Skytree lights nothing | Its floodlight was a colour on its own steel | Four sources, at 40, 150, 345 and 452 m, in that night's colour, through a baked visibility volume. In rain and fog the air round it glows |
| Street lamps light nothing, and are discs of one size | They were drawn as points, and the streets' glow came from 160 m squares | One coloured map of light pools is baked from the list the points are drawn from. Lamps are 1.6 to 5 px and lose brightness, not size, with distance |
| Dry streets in night rain | One film of wetness | Wet roads smear each lamp toward the lens |
| Snow darker than walls, a dark far city | The meter dimmed the snow, and the far city took none | Snow on roofs, roads and the far city |
| A fog sky darker above, with streaks | Clouds and a blue gradient were still drawn in it | An even sky |
| Exposure tied to a frame that is 42% sky | It followed the frame's mean | It is metered from the light, with fixed offsets for low sun, dusk and weather |

Choices Paris made by name are now settings (`glare`, `tower.glow`, `columns`, `halo`), so all four cities share one path.
In development `?view=` shows one term of the light at a time, Skytree, house roofs and cars included.

The grade changed last and little: a white balance of 1.01, 1, 0.995.

## Choices

- **Skytree's hours are untouched.** The three colours, the rotation by local day and the dimming after midnight are as they were. The
  light it throws is worked out from the same table.
- **In fog Skytree stays a faint shape.** At the reading's true visibility it would be gone at 2.1 km.
- **The noon sky is fitted.** The coarse sky cube gave a dull slate blue at 5 to 13 degrees. With the sun above about 20 degrees, the
  azure's hue and the pale horizon are taken from photograph c08. The walls are still lit by the computed sky.
- **A small constant stands in for stray light in a lens by day,** as the city's glow does by night. Without it a few pixels in the deepest shade printed at zero.

## Judgement by condition

Photograph numbers are those in [reference.md](reference.md). Most were taken from the ground or from Skytree, not from this viewpoint.

| Condition | Photograph | Verdict | What still differs |
| --- | --- | --- | --- |
| Noon | c08, c17, 98 | Better. White steel with a shaded side, blue shade in the lanes, a grey-green river, a clean azure over a pale horizon. | The city is paler and more even than photograph 98, and the horizon is less white than in c08. |
| Golden hour | c17, d17 | Better. The cream veil is gone. Warm walls stand against cool shade that climbs the foreground. | Skytree is an almost even warm white, because the sun is behind the lens. The band above the horizon is grey-mauve where photograph d17 is green-grey. |
| Sunrise, November | d02 | Better. Light from the right catches edges only, the fronts are cool, and the air brightens toward the sun. | Photograph d02 looks into the sun, so its city is bluer and its sky stronger. |
| Sunrise, June | d03, d02 | Better, and the largest change. No stain, no line, no pale cut-out: a lattice darker than the sky behind it, lit haze and a glittering river. | No photograph of this view was found. The tower is mid-brown and not the dark lattice the brief asks for; d02 shows it nearly black, d03 a dark grey. |
| Twilight | 50, d14 | Better. Blue without purple, with the avenues, the river road and Skytree newly lit. | Photograph 50 has a brighter sky and more lit offices. |
| Night | 49, 52, c05 | Better. Skytree lights the blocks at its foot, streets glow under their lamps, and the blocks between are dark blue. | The avenue to the right of Skytree is cool white, where 49 shows orange ribbons with traffic. |
| Night rain | 207, d21 | Better. Skytree glows in the drops, the deck is amber-grey, and lamps smear down wet roads and the river. | No photograph from above was found. In 207 the paving is closer, and its reflections are longer and sharper. |
| Late night | c06, 49 | Better. Skytree is a dim open lattice instead of a black shape, and house roofs are visible. | No photograph after lights-out was found. c06 shows the tower unlit before it opened, warmer from the city below. |
| Overcast | c11, 65 | Better. Soft and directionless, with a lead-grey river and an even sky. | The sky has less structure than in c11. |
| Rain | 285 | Better. Darker, cooler walls and roads, a grey river, and distance that falls away. | Wet roofs show few reflections at this distance. In 285 the air is far thicker. |
| Snow | d05 | Better. Roofs, roads and trees are brighter than walls, and the far city is paler instead of darker. | No photograph of the city from above in snow was found; d05 shows only its banks. Walls stay warm-brown in places. |
| Fog | 285 | Better. An even sky, layers that fade from the foreground, and Skytree paler with distance. | At the reading’s true visibility the tower would be gone. It is kept as a faint shape by choice, and the fog has no structure. |
| Phone, noon | c08 | Better. The desktop’s light in the portrait frame, with azure in the larger sky. | Clouds are softer, and small windows alias into a grid. |
| Phone, night | c05, 49 | Better. Lamps are points instead of large white dots, and Skytree lights its surroundings. | The avenue on the right is still the brightest thing in the lower half. |

None is worse than before.

## Measurements

**Tones,** display luma at percentiles 1, 10, 50, 90 and 99. Screens: rows 540 to 930, below the horizon and above the city buttons.
Photographs: the city alone. They frame different things, so they are a guide.

| | Photographs | Before | After |
| --- | --- | --- | --- |
| Noon | 98: .00 .10 .35 .70 .97; 80: .00 .08 .36 .72 .92 | .07 .17 .40 .66 .81 | .11 .25 .51 .78 .88 |
| Golden hour | d17: .09 .17 .46 .81 .98 | .16 .31 .62 .83 .91 | .09 .20 .44 .76 .87 |
| Night | 49: .01 .03 .11 .39 .97; 52: .00 .01 .08 .25 .74 | .05 .08 .15 .45 .88 | .08 .10 .17 .56 .91 |

Golden hour moved to its photograph. Noon's range is wider than it was, but its middle is brighter than in 80 and 98, which have a lower sun or a grey sky. Night's
blacks are a little higher than in both photographs.

**Sunlit to shaded,** linear light in the scene buffer, before haze and grade, then the shade's blue over green. Pixels are grouped by
albedo, so each class mixes roofs and walls. The photographs had only the sRGB curve undone, so theirs are approximate and too contrasty.

| | Photograph | Before | After |
| --- | --- | --- | --- |
| Noon, white steel | none | 3.60, 1.46 | 4.25, 1.41 |
| Noon, pale walls and render | 11.8, .86 (c17, one beige wall, sun about as high) | 3.40, 1.24 | 3.85, 1.17 |
| Noon, bare concrete | none | 4.74, 1.29 | 5.88, 1.25 |
| Golden hour, white steel | none | 2.04 | 1.39, few shaded pixels |
| Golden hour, pale walls and render | 4.0 to 4.3, 1.28 (d17, roofs inside and outside Skytree's shadow) | 2.93, .68 | 4.38, .97 |
| Golden hour, bare concrete | as above | 2.40, .83 | 3.69, 1.02 |

At golden hour Skytree faces the sun and the lens, so almost none of its visible steel is in shade and that row says little.

**The river,** mean sRGB of a patch near the lens and one beyond Azuma-bashi.

| | Photograph | Before | After |
| --- | --- | --- | --- |
| Noon | 104 108 106 (182); 56 65 67 (81) | 43 66 80; 73 90 104 | 78 84 85; 89 94 94 |
| Overcast | none under full cloud | 72 94 106; 107 118 127 | 69 74 77; 81 85 88 |

Blue over red at noon went from 1.86 and 1.42 to 1.09 and 1.06. In the photographs it is 1.0 to 1.4.

**Skytree's light on its surroundings,** median linear luminance with its lamps on over off.

| | Before | After |
| --- | --- | --- |
| Blocks at its foot, Nobori (vermilion) | no such light | 1.53 |
| Blocks at its foot, Iki (blue) | no such light | 1.51 |
| Far blocks, a control | no such light | 1.04, 1.03 |

On a Nobori night the light added is mostly red (.067, .012, .001), and on an Iki night mostly blue (.007, .022, .066).

**Sunrise to sunset,** every 20 minutes on 22 November and 21 June and every 5 from 19:20 to 21:00 UTC on 20 June: 93 frames.

| Check | Worst frame |
| --- | --- |
| Pixels at white in the city | 0.070%, lamps after sunset. By day 0.010% or less |
| Pixels at white round Skytree | 0.741% of its box, the sun's own disc beside it |
| Darkest pixel | 3 of 255; none at zero |
| Strongly blue pixels in the city | 0.227%, bridge and shop lights near dusk. The June stain went from 2.911% to 0.004% |
| Step between rows at the horizon | 0.003 of full scale, under 1 of 255 |

**Shadows,** in the shadow view and at 100%: they meet houses, Skytree, piers and trees, and soften with distance. No acne, gap, change between
the two maps or edge at the plinth's boundary was seen.

**Drift, 10 seconds.** A pixel pops when its luma jumps and returns in consecutive frames. Pixels per million:

| | Skytree | Lamps | City |
| --- | --- | --- | --- |
| Noon, before | 53 | 21 | 14 |
| Noon, after | 13 | 40 | 8 |
| Noon, no cars, before | 32 | 76 | 28 |
| Noon, no cars, after | 3 | 15 | 3 |
| Night, before | 578 | 2,113 | 750 |
| Night, after | 55 | 108 | 21 |
| Night, no cars, before | 2,030 | 1,004 | 244 |
| Night, no cars, after | 81 | 120 | 25 |

The one rise, along the avenues at noon, is sunlit cars moving: without cars it falls. The figures vary by a few tens between runs.

**Speed.** Median ms a frame, 1920 x 1080, Apple M5 through Metal, headless Chrome, production builds, two pairs of alternating runs each.
**The machine was on battery, not on mains,** so the brief's condition for this check was not met and these are a guide. New York's noon,
the control, read 12.9 before the main set, as on a cool machine on mains, and 12.9 again after the full-quality half.

| | Full, before | Full, after | Lite, before | Lite, after |
| --- | --- | --- | --- | --- |
| Noon | 12.6, 12.6 | 12.4, 12.4 | 7.0, 7.0 | 7.5, 7.5 (+7%) |
| Golden hour | 12.0, 12.1 | 12.0, 12.0 | 6.9, 6.9 | 7.3, 7.3 (+6%) |
| Night | 12.3, 12.3 | 12.0, 12.0 | 7.0, 7.0 | 7.5, 7.5 (+7%) |
| Rain | 11.8, 11.9 | 11.1, 11.1 | 6.6, 6.6 | 6.8, 6.8 (+3%) |
| Night rain | 13.2, 13.8 | 13.2, 13.0 | 7.1, 7.2 | 7.6, 7.6 (+6%) |

Night rain first read 13.9 against 12.7 in full and 8.6 against 7.1 in lite (+21%). The cloud shape was worked out twice for each
pixel of sky, and phones took three lamp samples for wet roads; now it is once, and one. Night rain was then timed again by itself, on a
warmer machine: the control had drifted from 12.9 to 13.8 and then 14.5. The other rows predate that change, which only removes work.

**The rest of the site.** London, Sydney and Mecca match the baseline in every pixel at noon, golden hour, night and rain. So do New York and Paris
once their light has settled: at 130 frames, two runs of each build are identical in every pairing. At 40 frames Paris's golden hour still
differed in 0.13% of pixels, where two baseline runs differ by up to 4.7%. The plaster studio differs in at most
0.0004% of pixels, and two baseline runs in up to 0.0013%.

## Tried and removed

- **The raw sky cube as the visible sky.** Baked clouds showed as dark smudges.
- **A blue worked out from Rayleigh scattering alone.** Too violet, with a hard step at four degrees. Its successor, a hue scaled by the computed sky, was a dull slate at noon and gave way to the fitted azure.
- **A stronger meter for the June sun.** It left 19:40 a stop too dark.
- **Haze that begins before Skytree.** The tower became a pale cut-out again.
- **Wide sampling of the bank's lamps on the river.** Grey smears.
- **Three lamp samples for wet roads on phones.** 21% slower in night rain. One is enough at that size.
- **A larger exposure cut in rain.** Dark and magenta.
- **A stronger low-sun white balance.** A mauve horizon.
- **The old multipliers** for grey days and sky glow, once the light they stood in for was there.

## What is still off

- At noon the city is paler and more even than in photograph 98, and thin clouds low in the sky are faintly beige.
- Against the June sun Skytree is mid-brown, not nearly black.
- At golden hour the band above the horizon is grey-mauve.
- The avenue to the right of Skytree is cool white, where photographs show orange ribbons of traffic.
- Pools of lamp light carry no shadow of the buildings beside them, and Skytree's light is as coarse as the volume's eight-metre cells.
- No photograph was found of this view in snow, of the June sun from here, or of the tower after its lights go out.
