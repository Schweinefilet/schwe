# Paris's light

How the photographic Paris is lit, what was wrong with it, and what was measured. Work done on 23 December 2026 on top of
commit a7b2c2e, following [the brief](lighting-goal.md). The settings are `LIGHTS.paris` in src/city/real/cityLight.js, which
New York and London share. The rest is in paris.js, eiffel.js, horizon.js, detail.js, materials.js, pipeline.js and
RealCity.jsx. The before, after and reference pictures are in review/paris-light/index.html, which is local only because
it holds the photographs.

## Causes and changes

| Fault | Cause, as confirmed | Change |
| --- | --- | --- |
| Purple twilight, mauve sunrise, pink golden hour | The atmosphere's three wavelengths were shown as red, green and blue, and the visible sky was painted by hand | Paris takes the shared conversion to sRGB, and its visible sky is read from the sky that lights the walls. London's low-sun balance made Paris mauve, so Paris has its own |
| A straight edge across the tower and sky in June | Light shafts took their full loss below the horizon and none above it. A second, fainter line came from the glow round the sun, which was added only above the horizon | The loss is taken from the beam and eased in at the horizon. Paris's glow has no cut |
| Brown streaks in the air when the sun is under two degrees | The shafts sample the shadow map along rays almost parallel to it | In Paris the shafts fade in between 1.1 and 3.4 degrees of sun |
| A flat grey disc for the June sun, dark blue stains under it | The disc had no glare, and the shafts' loss exceeded the light it was taken from | A sun in the frame veils the picture as a lens does, through bloom and a small lift |
| Shadows 1.4 to 1.6 m a texel | One map was spread over the whole plinth | One map fitted to the near view, and a second for the far city. The tower is drawn into both, so its shadow crosses the river |
| Tower, trim, roofs, bridges and trees lit differently from walls | Each had its own light in architecture.js and detail.js | All take the same sun, shadow, sky and bounce |
| Occlusion darkening sunlight and lamps | It multiplied the finished pixel | It touches only the indirect share, as in London |
| A blue river | It mirrored the painted sky's upper colour over a blue body | It mirrors the real sky over an olive body |
| A red-brown, plastic tower | The paint was twice as red as in photographs | Measured from photograph 26: linear red over blue 1.5 to 1.7 |
| Black slabs, bottom right | Almost half the towers were given near-black glass | 15% are, and glass reflects the sky and its neighbours |
| Rust stains on limestone | Brick was among the stones, chosen by a seed that varied along a wall | No brick on Haussmann fronts |
| Black pixels | `normalize` of a zero vector on the undersides of ledges, and triangles seen exactly edge-on | Both are guarded |
| Blue windows at night | A lamp colour of (0.65, 1.01, 1.75) | London's neutral one |
| A tower that lit nothing | Its glow was a colour on each beam, with no position | Four sources inside the lattice, at 30, 85, 165 and 250 m. A baked visibility volume gives their light on ground, trees, facades and quays |
| Flat orange faces on the tower | The same | Lamps on six levels shine up from inside. Inner faces and undersides are bright, outer posts darker, deck roofs nearly dark |
| A solid black tower after lights-out | Its light went to zero | The city's own light from below stays on the iron |
| The Grand Palais as one pale sheet | Even glow from ground to roof, all night | Light that falls off with height. Monuments go out at 01:00, see below |
| Dry-looking rain with mirror patches, swirled clouds | Wetness was one film with hard edges | Separate roughness for roofs and paving, and a calmer deck |
| Snow darker than the walls, a dark far city | The frame's meter dimmed the snow, and the far city stayed dark | Snow on roofs, squares and the far city, under an incident meter |
| Exposure set by the sky in the frame | 60% of it followed the frame's mean | An incident meter with fixed offsets for low sun and weather |

London's code chose by name in several places. Those are now settings, so Paris and London share one path and New York keeps
its own. The volume and both shadow maps are redrawn only when the light, the view's shape or the city changes. Phones use the same
light with 5 shaft samples instead of 8.

In development `?view=sun|sky|bounce|vis|shadow|albedo|gloss|emit|lamps` shows one term, tower and trees included. Add
`&fx=-aerial,-grade,-bloom` to see it untouched. It does nothing in a build.

The grade changed last: base contrast 1.18, saturation 1.06 and a small lean against yellow-green while the sun is low.

## Choices

- **Monuments go out at 01:00.** The French order of 27 December 2018 (article 2) has the lighting of heritage put out by one in
  the morning at the latest: https://aida.ineris.fr/reglementation/arrete-271218-relatif-a-prevention-a-reduction-a-limitation-nuisances-lumineuses.
  Prefects may grant exceptions. None was looked up monument by monument. Streets and bridges stay lit.
- **The tower's hours, sparkle and beacon are untouched.** The red lamp at its tip still goes out with the rest, because no source was found
  that says it stays lit. toureiffel.paris refused the request (403), so its pages were not read.
- **Fog keeps the tower as a pale shape.** At a true 650 m visibility it would be gone at 1.36 km.
- **The tower is left out of the volume's roof heights.** They would make an open lattice a solid block. It does cast into both shadow maps.

## Judgement by condition

Photograph numbers are those in [reference.md](reference.md).

| Condition | Photograph | Verdict | What still differs |
| --- | --- | --- | --- |
| Noon | 01, 05 | Better. Cream stone, blue shade, an iron tower with lit and shaded faces, lit clouds. | The sky just above the horizon is greyer than photograph 01, and the far city repeats itself. |
| Golden hour | 16, 06 | Better. Warm stone against a cooler sky, with the foreground in shade. | The tower is lighter and warmer than in 16, which has the sun to one side. |
| Sunrise, November | 15, 14 | Better. Warm edges from the right, cool fronts, mist brighter toward the sun. | Quieter than the photographs, which look into the sun. |
| Sunrise, June | 13, 17 | Better. No edge, no stains; a dark lattice and a glittering river. | The interface's top gradient greys the sun's disc, and the haze is paler and yellower than in 13. |
| Twilight | 18, 19 | Better. Blue without purple, and the tower lit from inside. | The photograph's outer posts are darker, and its sky brighter. |
| Night | 08, 25 | Better. The tower lights its trees, lawn and neighbours; quays and bridges pool. | No traffic, and less glow over the city than under 08's cloud. |
| Late night | 10, streets only | Better. The tower is dark but open, and the streets stay lit. | No photograph after lights-out was found. The upper lattice is nearly solid, and avenues are weaker than in 10. |
| Overcast | 03, 26 | Better. Neutral stone, a lead-grey river, no black towers. | The far city fades sooner than in 03. |
| Rain | 26, dry | Better. Dark wet roofs, cool stone, contrast that falls with distance. | No near photograph in rain was found. Colour is lower than in 26. |
| Snow | 24, 22, 23 | Better. Roofs, squares and trees are brighter than walls. | Trees carry more snow than in 22, and dark mansard slopes show less. |
| Fog | 20, 21 | Better. Even layers and no streaks. | The tower is darker than in 20, and the fog has no structure with height. |
| Phone, noon | 26 | Better. The desktop's light in the portrait frame. | Clouds are softer than on the desktop. |
| Phone, night | 18 | Better. A modelled tower with lit surroundings. | Far windows are coarse blocks at this size. |

None is worse than before.

## Measurements

**Tones,** display luma at percentiles 1, 10, 50, 90 and 99. Screens: rows 400 to 850, which hold no interface and no sky. Photographs: the
city alone. They frame different things, so they are a guide.

| | Photographs | Before | After |
| --- | --- | --- | --- |
| Noon | 01: .01 .08 .44 .88 .99; 05: .02 .11 .38 .80 .98 | .08 .15 .35 .64 .82 | .11 .21 .44 .71 .83 |
| Golden hour | 06: .10 .18 .42 .76 .88; 16: .03 .15 .38 .63 .83 | .17 .27 .54 .76 .83 | .11 .19 .44 .70 .82 |

**Sunlit to shaded,** linear light in the scene buffer, before haze and grade: the same pixels with and without the sun. Then the shade's
blue-to-red ratio. The photographs had only the sRGB curve undone, so theirs are approximate, and each compares two walls or two sides of
one deck. No photograph has a zinc roof in both.

| | Photograph | Before | After |
| --- | --- | --- | --- |
| Noon, limestone | 3.7, .90 (05) | 3.20, .65 | 3.79, .67 |
| Noon, zinc | none | 3.31, 1.29 | 3.72, 1.19 |
| Noon, iron | none | 2.73, .75 | 3.06, .80 |
| Golden hour, limestone | none | 1.98, .27 | 1.97, .33 |
| Golden hour, zinc | none | 2.11, .59 | 2.04, .60 |
| Golden hour, iron | 2.7, 1.8 (16) | 2.15, .33 | 2.08, .41 |

At golden hour the change is in the shade's colour and the exposure, not the ratio. The shade is still less blue than in the photographs.

**The river,** median sRGB of a patch below the Pont d'Iéna.

| | Photograph | Before | After |
| --- | --- | --- | --- |
| Noon | 159 163 164 (03, haze) | 55 78 99 | 91 100 101 |
| Overcast | 45 53 49 (05, broken cloud) | 92 108 119 | 107 111 113 |

**Tower light on its surroundings,** linear luminance at 21:20 over that at 03:00, when it is off.

| | Before | After |
| --- | --- | --- |
| Trees left of the feet | 0.89 | 1.93 |
| Trees right of the feet | 1.09 | 1.57 |
| Facades behind | 0.91 | 1.21 |
| Trees far off, a control | 0.88 | 1.04 |

**Sunrise to sunset,** every 20 minutes on 22 November and 21 June, and every 10 around sunrise: 88 frames. No black or invalid pixel. The most
clipped frame has 0.003% of its pixels at white, the June sun's own disc and glare. The largest step between two rows of sky is 1 of
255. The step across the tower near row 283 is an iron belt at 268 m, not the horizon.

**Drift, 10 seconds.** A pixel pops when its luma jumps by more than 30 of 255 and back in consecutive frames. Pixels per million:

| | Before | Tower only | After | Tower only |
| --- | --- | --- | --- | --- |
| Noon | 87 | 30 | 13 | 2.6 |
| Golden hour | 15 | 1.1 | 3.0 | 0.3 |
| Night | 387 | 435 | 28 | 12 |

**Speed.** Median ms a frame, 1920 x 1080, Apple M5 through Metal, on mains, production builds, two pairs of alternating runs each. New York's
noon read 12.8 to 12.9 before each cool set.

| | Full, before | Full, after | Lite, before | Lite, after |
| --- | --- | --- | --- | --- |
| Noon | 14.4, 14.4 | 13.8, 13.8 | 7.0, 7.0 | 7.5, 7.5 (+7%) |
| Golden hour | 13.9, 13.9 | 13.1, 13.2 | 6.9, 7.0 | 7.2, 7.7 (+4%, +10%) |
| Night | 13.6, 13.7 | 12.6, 12.6 | 6.8, 6.8 | 7.2, 7.2 (+6%) |
| Rain | 13.9, 14.2 | 12.3, 12.2 | 6.5, 6.6 | 6.5, 6.6 (0%) |

The machine slows after about 100 seconds of load, so later runs in a set are not comparable with the first. Hot, both builds pass
15 ms: noon read 16.4 and 17.3 before, 16.4 and 16.9 after. The lite golden hour was repeated because one pair read +10%. Over 16 pairs
the median is +6.6%; one more, taken while other programs were drawing, read +15%. Lite at noon reads up to +9.6% on a hot machine.

**The rest of the site.** New York, London, Tokyo, Sydney and Mecca match the baseline in every pixel at noon, golden hour, night and
rain, with the frame counter locked. Two baseline runs match each other in the same way. The plaster studio matches too, apart from New York's
blinking roof lights at night: 4 pixels, where two baseline runs differ by thousands.

## Tried and removed

- **London's low-sun white balance.** It turned the November sunrise mauve.
- **Stronger, paler tower lamps, even over the lattice.** The tower became one bright sheet.
- **A constant fill on the tower.** Deck roofs glowed as flat brown panels, though no lamp shines down on them.
- **Thicker haze over the far city.** June washed out.
- **Thicker haze under cloud.** Overcast went flat.
- **Very smooth wet films.** Decks and roofs became white sheets.
- **A white glow round the sun.** It turned grey-blue under the interface's gradient.
- **One exposure offset for glare at every sun height.** June mornings went dark.
- **One flat glow for the far windows.** A brown band with dark boxes floating in it. They are gathered into 16 m homes instead.
- **Shafts with the sun under two degrees.** Scratchy streaks.
- **Eight shaft samples on phones.** 10 to 11% slower than before, over the limit. Five look the same.
- **A guard on a division in the occlusion pass.** It fixed nothing and changed other cities by rounding.

## Limits

- The interface darkens the top 180 rows, so the June sun is slightly grey there.
- The far city is plain relief blocks. At night it meets the sky with no visible edge.
- The upper lattice is nearly solid after lights-out, because the lift shaft fills it.
- Trees show autumn colours in June, because the foliage does not know the season.
- Horizon, glare and weather offsets are fitted by eye against the photographs.
- No reference was found for the tower after lights-out, for rain close by, or for daylight from the air near Passy.
- Speed was measured on one Apple M5 only.
