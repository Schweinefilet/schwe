# New York's light

How the photographic Manhattan is lit, what was wrong with it, and what was measured. Work done against commit
e3ed0a1 in December 2026, following [the brief](lighting-goal.md). The code is in src/city/real/cityLight.js (newYorkLight.js until London joined it) and
the New York branches of materials.js, look.js, atmosphere.js and RealCity.jsx. The before and after pictures are in
review/new-york-light/index.html, which is local only because it holds the reference photographs.

## Causes and changes

| Fault | Cause, as confirmed | Change |
| --- | --- | --- |
| Purple twilight | The atmosphere works at 680, 550 and 440 nm, and those three values were shown directly as red, green and blue | A fitted conversion to sRGB, plus a small blue shift below the horizon |
| Weak, grey shadows at noon | Sky light was too strong: sun and sky together were 3.3 times the sky alone, where the IES clear-sky formulas give about 4.5 | The sky is scaled to the IES values; the scale fades out smoothly at the horizon |
| Sun missing near the horizon | Direct light fell to nothing too early | The IES direct-sun formula sets a floor below 5 degrees, with a low sun's colour |
| Soft, cut-off shadows | One coarse shadow map, badly fitted and ending at the plinth | A map fitted to the view and a second wide one, with edges that soften with distance from the caster |
| Flat streets and courts | Occlusion multiplied sunlight as well as sky light, and nothing bounced | Occlusion applies to indirect light only. A volume baked when the light changes holds the sky, the sun's bounce and the lamps |
| Warm shadows on pale walls | The glow round the sun is the warmest, brightest part of a clear sky, and it kept lighting walls after a building had hidden the sun. Shaded streets also threw back the sun's colour instead of the sky's | The glow is measured apart from the rest of the sky and taken out of shadows. The ground takes its colour from the sky above it |
| Dark towers like black slabs | The lens looks down 8 degrees, so glass mirrors what lies below the horizon, and nothing bright was there | Glass mirrors the harbour and rivers, found on the surroundings' map, which give back about a third of the low sky at that angle, or sunlit ground. A little light from the rooms behind is added |
| Shadows too deep under sunlit ground | The bounce was cut to zero on walls facing away from most of the light | A reconstruction of the same data that never goes below zero (Hazel 2017) |
| White sheets of glass | Every pane on a wall reflected the same sun and sky | Panes vary slightly, reflect the buildings opposite, and have a limit that keeps their colour |
| Pale, even exposure at every hour | The meter averaged the frame, so haze and time of day were cancelled out | An incident meter over the visible half of the dome, with fixed offsets for low sun and weather |
| Black walls, separate dots of light at night | Lamps did not light anything near them | Lamp pools on streets, lamp light in the volume, Times Square's glow, and long broken reflections on the water |

The grade is the one from before. The shadow maps and the volume are redrawn only when the light or the city changes.
Phones use the same light with fewer samples.

In development, `?view=sun|sky|bounce|vis|shadow|albedo|emit|lamps` shows one term alone; add
`&fx=-aerial,-grade,-bloom` to see it untouched. It does nothing in a build.

## Judgement by condition

Each final image was compared with its before image and a photograph.

| Condition | Photograph | Verdict | What still differs |
| --- | --- | --- | --- |
| Noon | 01 | Better. Pale stone reads as sunlit against dark glass, the street canyons are open, and Midtown keeps its shape. | Dark towers are still darker than in the photograph; the water is less blue; highlights stop at 0.82 where the photograph reaches 0.98. |
| Golden hour | 04 | Better. Warm walls stand against cool canyons, long shadows cross the low-rise, and the white sheet of glass over Midtown is gone. | The sunlit walls are more yellow than the photograph, whose own light is high and flat despite its stated time. The far city is still soft. |
| Sunrise | 13 | Better. The pink veil is gone, the walls facing the lens are cool, and glass and eastern faces across the city catch the dawn. | The photograph has a coloured sky; this view has no sky in frame, so it stays quieter. |
| Twilight | 06 | Better. Deep blue replaces the purple, and the windows balance against it. | The warm band from the west in glass and water is hardly visible. The photograph is greyer. |
| Night | 08 | Better. Lamps pool on the streets, Times Square lights its neighbours, dark walls and roofs show faintly, and the water carries long broken reflections. | Windows are more regular than the photograph's, and few lights are as bright as its brightest. |
| Late night | 08 | Better, by a smaller margin. Fewer windows, lit streets, cooler shadows. | No photograph from this hour was found. The nearest was taken at 22:28. |
| Overcast | 12 | Better. The streets and courts darken where the sky is hidden, so the blocks have form without shadows. | The photograph has a brighter sky and lower cloud on the towers. |
| Rain | 10 | Better. Roofs and streets are darker and wet, and contrast falls with distance. | Street reflections are modest. The photograph is a passing shower seen from the water, so it checks the air more than the streets. |
| Snow | 14 | Better. White roofs separate from darker walls. | Falling snow hides Midtown, because the visibility reading does. The photograph was taken after the snow, with clear air. |
| Fog | 16 | Better. Several rows of towers fade one behind another where only a few outlines showed before. | Midtown is hidden by the visibility reading. The photograph has thinner fog. |
| Phone, noon | 01 | Better. The same light as the desktop view. | Shadow edges are a little rougher, from fewer samples. |
| Phone, golden hour | 04 | Better. The same warm and cool split as the desktop view. | As the desktop view. |
| Phone, night | 07 | Better. Blue shadow, lamp pools and Times Square all carry over. | The photograph's streets are the sodium orange of 2010; the city has since changed to LED. |

## Measurements

### Tones

Display values from 0 to 1 at percentiles 1, 10, 50, 90 and 99, with the interface and sky masked.

| Condition | Before | After |
| --- | --- | --- |
| Noon | `.16 .24 .51 .67 .79` | `.12 .19 .43 .71 .82` |
| Golden hour | `.21 .32 .62 .75 .83` | `.14 .23 .43 .67 .81` |
| Sunrise | `.24 .36 .64 .76 .80` | `.14 .23 .41 .54 .61` |
| Twilight | `.11 .15 .27 .39 .59` | `.09 .13 .20 .34 .55` |
| Night | `.03 .04 .07 .27 .56` | `.06 .07 .10 .34 .62` |
| Late night | `.04 .05 .08 .18 .47` | `.05 .06 .09 .20 .53` |
| Overcast | `.21 .29 .55 .65 .67` | `.21 .29 .53 .65 .68` |
| Rain | `.20 .27 .50 .59 .61` | `.17 .24 .46 .58 .62` |
| Snow | `.28 .37 .61 .64 .64` | `.32 .44 .72 .78 .78` |
| Fog | `.24 .32 .47 .48 .48` | `.26 .35 .57 .60 .60` |
| Phone, noon | `.15 .23 .49 .66 .77` | `.11 .18 .42 .70 .81` |
| Phone, golden hour | `.21 .29 .58 .71 .82` | `.13 .18 .38 .57 .81` |
| Phone, night | `.03 .04 .10 .38 .59` | `.06 .07 .11 .40 .65` |

Photographs: noon 01 `.09 .20 .45 .84 .98`, noon 02 `.08 .19 .29 .68 .99`, haze 03 `.01 .14 .36 .66 .90`,
golden 04 `.06 .20 .35 .67 .95`, dusk 05 `.01 .05 .21 .55 .83`.

### Sunlit to shaded walls

Mean luminance of two small patches after decoding sRGB. The tone curve is still included, so these are ratios in the
picture, not in the scene.

| Wall | Before | After | Photograph |
| --- | --- | --- | --- |
| Noon, pale | 0.304 / 0.064 = 4.7 | 0.559 / 0.084 = 6.7 | 01: 0.412 / 0.303 = 1.4 |
| Noon, dark | 0.115 / 0.026 = 4.4 | 0.073 / 0.028 = 2.6 | 01: 0.218 / 0.142 = 1.5 |
| Golden, pale | 0.574 / 0.169 = 3.4 | 0.518 / 0.078 = 6.7 | 04: 0.449 / 0.344 = 1.3 |
| Golden, dark | 0.077 / 0.035 = 2.2 | 0.064 / 0.018 = 3.6 | 04: 0.057 / 0.048 = 1.2 |

How blue the shaded patch is, as blue over red, before, after the first round, and now: noon pale 1.55, 1.00, 1.19;
golden pale 0.42, 0.35, 0.51; golden dark 0.85, 0.68, 0.80. The sunlit pale wall is 0.79 at noon and 0.34 at golden hour,
so a shadow is about one and a half times as blue as the sun beside it.

The pale walls compare one wall in sun and in a cast shadow. The noon dark tower compares its two faces. The
photographs offer no clean cast shadow on a plain wall at this size, so their figures compare two faces of one tower,
and the darker face may still catch some sun. They show the direction, not a target. Even so, the dark towers here are
darker than the photograph's at noon.

### Other checks

| Check | Result |
| --- | --- |
| Clipping, 22 November and 21 June, every 20 minutes from sunrise to sunset | 77 pictures, no near-white pixels; the brightest p99.9 is 0.90 |
| Shadows | They meet their buildings and run on past the plinth and over the rivers; no acne, no boundary edge |
| 10 seconds of drift, share of pixels that pop | Noon 0.0030% (before 0.0005%, a rise of about 20 pixels a frame); night 0.0352% (before 0.013 to 0.040% in three runs) |
| Other cities and the studio | All 24 photographic pairs identical to the pixel, over several runs (see below). Studio noon and golden identical; night and rain within the difference between two baseline runs |
| GPU resources after 6, 12 and 18 city changes | 28 geometries and 37 textures each time |

Pairs can differ when the site lowers its own resolution on a hot or cold machine partway through a capture. Taken again
at full size, one page at a time, those pairs were identical too.

Frame time at 1920 x 1080, median in ms, before and after run back to back on an Apple M5 (Chrome, headless, with the
hardware GPU through Metal):

| | Before | After |
| --- | --- | --- |
| Noon | 12.2 | 13.2 |
| Golden hour | 12.0 | 13.1 |
| Night | 11.9 | 11.6 |
| Rain | 11.2 | 11.0 |
| Lite, noon (mean of four pairs, order alternated) | 7.5 | 8.0 (+6%) |
| Lite, night | 10.5 | 10.3 |

These hold while the laptop is cool. After an hour of rendering it slows by a quarter or more and both versions pass
14 ms: noon then measured 15.5 before and 17.8 after. The lite night pair was taken on a warm machine.

## Tried and removed

- Metering the frame: it printed every hour as the same grey. Metering level ground: wrong at low sun.
- Panes tilted by 0.05, and neighbours reflected through tilted panes: camouflage and foliage patterns.
- Lamp light in the volume without distance falloff: whole towers turned brown.
- Evenly spaced lamp pools: zebra stripes. Pools now alternate between kerbs.
- Night water traced with wave normals: feathered noise. Unfiltered distant streaks: sparkle.
- Night bloom at 0.085: it washed out the blue shadows. It is 0.065.
- The night fill light at twilight, and two thicker settings of haze.
- Clamping glass per channel: it turned the bright facet grey.
- Blinds drawn bay by bay behind the glass: towers looked like speckled concrete, and more pixels popped in the drift.
  Their average is used instead.
- Ten shadow taps and a longer glass trace: slightly smoother shadow edges, but golden hour measured 14.3 ms on a
  warm machine, over the 14 ms limit.

## Limits

- Highlights stop near 0.82 at noon, below the photographs' 0.98. Dark towers are half as bright again as in the first
  round but still a third of the brightness of the one measured in photograph 01.
- Twilight's warm western band is hardly visible.
- Snow and fog hide Midtown because the visibility reading does.
- Reference 04 is labelled two minutes before sunset, but its light looks higher. No late-night photograph was found.
- Glass detail is procedural and plainer than real curtain walls. Roof boxes and trees use three's own shadows.
- Frame times come from one Apple M5. No mid-range laptop or phone was measured.

## For the other cities

These fixes are likely to help elsewhere and were not applied: the wavelength conversion, occlusion on indirect light
only, the second shadow map with its depth-range check, and the incident meter.
