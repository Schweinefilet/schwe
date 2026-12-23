# London's light

How the photographic London is lit, what was wrong with it, and what was measured. Work done on 23 December 2026
against commit 8d98c9e, following [the brief](lighting-goal.md). The code is in src/city/real/cityLight.js (shared with
New York through `LIGHTS`), london.js, horizon.js and the London branches of materials.js, pipeline.js and RealCity.jsx.
The before, after and reference pictures are in review/london-light/index.html, which is local only because it holds
the photographs.

## Causes and changes

| Fault | Cause, as confirmed | Change |
| --- | --- | --- |
| Purple twilight, pink sunrise | The atmosphere's three wavelengths were shown as red, green and blue, and the visible sky was painted by hand | London takes New York's conversion to sRGB. The sky it shows is read from the sky cube that lights the walls |
| A flat grey horizon, once the painted sky had gone | A texel of the cube is wider than the bright band above the ground, and the ozone tint was applied to the reddened low path too | A narrow brightening at the horizon, warm on the sun's side when the sun is low, held back round the sun itself |
| Clouds darker than the sky with the sun behind the lens | They were lit by the sky alone | Sunlight on the side turned to it. They stay dark at twilight, when none reaches them |
| Coarse shadows, 1.3 m a texel | One map was spread over the whole plinth | One map fitted to the near view, under 0.65 m a texel, and a second for the far city |
| A wall and its own piers lit differently | The instanced stonework, roofs, boats and trees had a separate light | All of them use the buildings' sun, shadow, sky and bounce |
| Occlusion darkening sunlight and lamps | It multiplied the finished pixel | The indirect share of each pixel is carried in the colour target's alpha, and contact shade touches only that |
| No bounce | There was no term for it | New York's baked volume, over Westminster at 6.7 m a cell instead of 21 m, with walls that may face any way |
| Rust and blue specks on the river | Random microfacets switched between the bank and the sky | A third of the resolved wave slope, with the rest spread up and down over the frames |
| Whole towers one cream sheet | Every pane mirrored the same sun | Panes vary, and the share of a bay that catches the sun's disc is limited |
| Olive glints | The glass took its reflectance from a teal tint, which filtered an orange sun | Panes reflect nearly neutrally |
| Exposure set by the sky in the frame | 60% of it followed the frame's mean | An incident meter with fixed offsets for low sun and weather |
| Flat floodlight, black Abbey towers | The glow was even from foot to roof, and the towers stand outside the studio's Abbey box | Light that falls off with height from the foot of the wall, on piers and walls alike. The towers are included, in the photographic city only |
| Lamps that lit nothing | They were dots | Their real positions are baked into a map that lights the ground, trees and walls near them, and the river's streaks |
| A red hub on a white Eye | Two functions chose its colour | One does |
| Black shapes cut from the glow at a June sunrise | Light shafts took their full loss from a glow whose highlights had already been rolled off. This work introduced the fault | The loss is taken first and eased in at the horizon |

The volume and both shadow maps are redrawn only when the light, the view's shape or the city changes. Phones use the
same light with fewer samples. In development, `?view=sun|sky|bounce|vis|shadow|albedo|gloss|emit|lamps` shows one term,
details and trees included; add `&fx=-aerial,-grade,-bloom` to see it untouched. It does nothing in a build.

The grade changed last and little: base contrast 1.10 instead of 1.21, eased under a high clear sun and raised under
cloud, and a white balance that leans against ACES's yellow-green while the sun is low.

## Judgement by condition

| Condition | Photograph | Verdict | What still differs |
| --- | --- | --- | --- |
| Noon | 13, 02 | Better. Crisp small shadows on carved stone, readable blue shade, a brown river, lit clouds. | The river is paler and pinker than the photograph's, and distant glass is plain. |
| Golden hour | 08, 20, 16 | Better. Warm stone under a cooler sky, scattered glints, no sheets or pink veil. | Lower contrast than the photographs, and the horizon is slightly mauve. |
| Sunrise | 16 | Better. Cool faces, and warmth that grows toward the sun. | Quiet. At 0.3 degrees the sun hardly rakes the stone; the photograph's sun is higher. |
| Twilight | 14, 19 | Better. Blue, with no purple, balanced against windows and floodlight. | Photograph 14 is brighter and cloudy; 19 is more orange. The western glow is hardly visible in glass. |
| Night | 15 | Better. Floodlight fades up the Palace, lamps pool, reflections join their sources. | The photograph's Victoria Tower is bright higher up, and it has traffic. |
| Late night | 10 | Better. Fewer windows and a cooler sky, with the streets still lit. | The Palace stays as bright as in the evening: no switch-off schedule was found, so none was invented. |
| Overcast | 04, 05 | Better. Soft, with form in courts and under trees. | The river is flat, and the far city is a pale silhouette. |
| Rain | 12, 05 | Better. Wet roofs shine, stone is cooler, distance fades. | Large flat roofs shine evenly, and few street reflections are visible from here. |
| Snow | 17 | Better. Bright roofs over darker walls. | The snow is even; the photograph's ground is whiter. |
| Fog | 18 | Better. Layers fade from the foreground on. | The photograph loses the tower tops; the fog here has no height structure. |
| Phone, noon and night | 13, 15 | Better. The river matches the desktop's. | No traced reflections by day. |

The photographs differ in height, bearing, hour and weather, so they judge the light, not the exact values.

## Measurements

Display luma from 0 to 1 at percentiles 1, 10, 50, 90 and 99. Renders use rows 400 to 850, which leaves out the sky and the
interface's gradients. The photographs are whole frames: 02 for noon, 08 for golden hour.

| | Photograph | Before | After |
| --- | --- | --- | --- |
| Noon | .08 .20 .49 .85 .99 | .05 .13 .37 .66 .87 | .10 .19 .41 .71 .88 |
| Golden hour | .02 .12 .31 .73 .98 | .13 .28 .52 .77 .89 | .12 .24 .40 .69 .84 |

Sunlit to shaded luminance, and the shade's blue-to-red ratio, after undoing the sRGB curve but not the tone curve:

| | Photograph | Before | After |
| --- | --- | --- | --- |
| Noon, limestone | 7.2, .57 | 5.8, .41 | 14.6, .89 |
| Noon, brick | 7.9, .60 | 8.2, .32 | 9.0, .59 |
| Noon, glass | 2.9, 7.1 | 1.1, 1.7 | 1.2, 1.5 |
| Golden hour, limestone | 8.7, .50 | 7.0, .29 | 5.3, .41 |
| Golden hour, brick | 2.9, .45 | 4.4, .14 | 3.6, .19 |
| Golden hour, glass | 1.7, .65 | 1.5, .80 | 1.3, .57 |

Noon limestone has twice the photograph's ratio. The shade is close (.028 against .031); the sunlit stone is brighter
(.41 against .22), and the shaded box on Elizabeth Tower is mostly dark window.

**Clipping.** Every 20 minutes from sunrise to sunset, 78 moments plus 04:10 and 19:30 UTC in June. On 22 November
no pixel reaches 250 in all three channels. On 21 June the only ones at 255 are the sun's disc, from 03:42 to 04:22; at
05:02, 23 pixels of its glare on the river pass 250. No facade clips.

**Shadows.** Checked at 100% at noon and golden hour, with `?view=shadow` beside the picture: they meet walls, piers
and trees, with no visible change between the maps and no edge at the plinth. Faint stripes show in the isolated term on roofs and walls that
the sun grazes; they do not show in the picture.

**Drift, 10 seconds.** A pixel pops when its luma jumps by more than 30 of 255 and back in consecutive frames.

| | Before | After |
| --- | --- | --- |
| Noon | 0.0025% | 0.0006% |
| Night | 0.0388% | 0.0006% |

**Speed.** Median ms a frame, 1920 x 1080, Apple M5 through Metal, on mains, adjacent before and after runs with adaptive
resolution off in both. Lite is the mean of two pairs in opposite orders.

| | Full, before | Full, after | Lite, before | Lite, after |
| --- | --- | --- | --- | --- |
| Noon | 12.8 | 11.6 | 7.55 | 8.2 (+9%) |
| Golden hour | 13.4 | 12.0 | 9.05 | 9.65 (+7%) |
| Night | 14.8 | 13.0 | 9.35 | 9.6 (+3%) |
| Rain | 14.7 | 12.4 | 8.95 | 8.75 (-2%) |

New York at noon took 12.9 ms before the set and 16.2 after it, with no thermal warning, so the machine slowed during the run. Compare within a pair,
not down a column. Contrast alone changed after these runs and the drift test: one uniform, no extra work.

**The rest of the site.** New York, Paris, Tokyo, Sydney and Mecca match their baselines byte for byte at noon, golden hour, night and rain. The
plaster studio does too, apart from capture timing: the baseline build differs from itself by the same 129 pixels
in one night run of four, and two captures taken while other checks ran differed more and matched when repeated.

## Tried and removed

- **The raw sky cube as the visible sky.** It hid the City against a flat horizon.
- **A brighter limb in the same warm colour all round.** The golden-hour sky turned pink.
- **One resolved ray for the river.** The specks went, but whole wave faces flipped between bank and sky like a
  leopard's spots.
- **A separate band for the deck under rain.** It left a dark line at the horizon.
- **Stronger scattered skylight under cloud.** It washed out the foreground.
- **Even floodlight on all of the Palace's stone.** Too bright, with no fall-off.
- **More history in the antialiasing by itself.** Night pops fell to 0.013%, but noon rose from 0.0024% to 0.0045%. It is
  used with a brightness weighting that follows the exposure and with softer clipping of small changes.

## Limits

- The horizon's brightening, the cloud's share of sunlight and the deck's tint are fitted by eye. They stand in for
  detail the sky cube is too coarse to hold.
- Unshaded faces of distant glass towers are plain by day.
- Fog is even with height, and there is no traffic at night. No data for either is in the project.
- Speed was measured on one Apple M5 only.

## For the other cities

Paris, Tokyo, Sydney and Mecca still show wavelengths as colours, paint their skies and shade sunlight with occlusion.
The colour conversion, the shared light on details and the shaft order would suit them. Each would change its look, so
none was applied.
