import * as THREE from 'three'
import { NIGHTS, cityClock, patch, plasterUniforms } from '../plaster.js'
import { CLOUDS_GLSL } from './clouds.js'
import { MECCA } from './mecca.js'
import { LIGHTS, isNear, lightGLSL, relight } from './cityLight.js'
import { SYDNEY } from './sydney.js'
import { HONG_KONG } from './hongKong.js'
import { TOKYO } from './tokyo.js'
import { LONDON_LIGHT, poolGLSL, EYE_LIGHT, LONDON_FACADE, LONDON_GLOW, LONDON_GROUND, LONDON_SELECT } from './london.js'
import { NEW_YORK_GROUND, PARIS_DETAIL, PARIS_FACADE, PARIS_GLOW, PARIS_GROUND, PARIS_LIGHT } from './paris.js'

// The photographic renderer's materials: the buildings, and the ground (streets, parks, water) with its
// reflections. Physically based throughout (three's MeshStandardMaterial and MeshPhysicalMaterial: GGX
// specular, Lambert diffuse; Karis, "Real Shading in Unreal Engine 4", 2013), with their inputs made here,
// procedurally, from what the model knows about each building at load (height, office or homes, its
// seed) and the ground maps (occlusion, water, parks and trees). No photographic textures. Albedos are in the ranges of
// measured materials (Lagarde and de Rousiers, "Moving Frostbite to Physically Based Rendering 3.0",
// 2014, the albedo chart): brick 0.2 to 0.35, limestone 0.4 to 0.55, asphalt 0.05 to 0.12, tar roofs
// 0.07, cool-roof coating 0.5 to 0.6.
//
// New York's night (newYork.js) is the plaster's, re-balanced for a photograph from the air: the studio
// calibrated the hues of the lit pixels (DECISIONS.md 2026-11-20), but the aerial photographs (docs/
// reference.md, 07 to 09) show a dark city of point lights whose brightest structure is the street grid.
// Windows here are WINDOW_GAIN of the studio's, the streets STREET_GAIN.

export const realUniforms = {
  uPool: { value: null },
  uSunDirW: { value: new THREE.Vector3(0, 1, 0) },
  uCloudTh: { value: 2 },
  uCloudH: { value: 1500 }, // metres
  uCloudShift: { value: new THREE.Vector2() }, // km
  uCloudOpacity: { value: 0.9 },
  uSnow: { value: 0 },
  uWetness: { value: 0 },
  uNightGain: { value: 1 },
  uWindowGain: { value: 0.45 },
  uStreetGain: { value: 2.0 },
  uWind: { value: new THREE.Vector2(1, 0) }, // where it blows to, unit
  uWindSpeed: { value: 4 }, // m/s at 10 m
  tBuild: { value: null }, // the buildings' radiance (rgb) and view depth in metres (a)
  uRes: { value: new THREE.Vector2(1, 1) },
  uFrame: { value: 0 },
  uSsr: { value: 1 },
}

// Shared by both: the cloud layer's shadow, and filtered patterns.
const SURFACE_LIGHT = /* glsl */ `
  uniform vec3 uSunDirW;
  uniform float uCloudTh;
  uniform float uCloudH;
  uniform vec2 uCloudShift;
  uniform float uCloudOpacity;
  uniform float uSnow;
  uniform float uWetness;
  uniform float uNightGain;
  uniform float uWindowGain;
  uniform float uStreetGain;
  ${CLOUDS_GLSL}

  // The fraction of the sun the cloud layer lets through at world point p.
  float cloudShadow(vec3 p) {
    if (uCloudTh > 1.5) return 1.0;
    vec2 q = (p.xz + uSunDirW.xz / max(uSunDirW.y, 0.06) * (uCloudH - p.y)) * 0.001 + uCloudShift;
    return 1.0 - cloudCover(q, uCloudTh) * uCloudOpacity;
  }

`
const REAL_COMMON = SURFACE_LIGHT + `
  // A periodic pulse (on where fract(x) < d), box-filtered over a footprint w: the exact average of the
  // pattern over the pixel, so detail below a pixel averages instead of aliasing (the analytic
  // antialiasing of Apodaca and Gritz, "Advanced RenderMan", 1999, ch. 11).
  float pulseInt(float x, float d) { return floor(x) * d + min(fract(x), d); }
  float pulse(float x, float w, float d) {
    w = max(w, 1e-4);
    return (pulseInt(x + 0.5 * w, d) - pulseInt(x - 0.5 * w, d)) / w;
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + 1.0), f.x), f.y);
  }
`

// ---------------------------------------------------------------------------------------------------
// Buildings

const FACADE = /* glsl */ `
  ${REAL_COMMON}

  uniform sampler2D uHeights;
  uniform float uRoofScale;
  // Trace the reflected direction through a low-resolution roof field. Only the
  // sky occlusion is inferred here, never a second rendering of the city.
  float skyline(vec3 p, vec3 dir) {
    float mask = 0.0;
    float dist = 19.0;
    for (int i = 0; i < 9; i++) {
      vec3 q = p + dir * dist;
      if (max(abs(q.x), abs(q.z)) >= 4096.0) break;
      float h = uRoofScale * textureLod(uHeights, q.xz / 8192.0 + 0.5, 0.0).r;
      mask = max(mask, smoothstep(q.y - 6.0, q.y + 12.0, h));
      dist *= 1.48;
    }
    return mask;
  }

  // Masonry: red brick, brownstone, buff brick, limestone, white glazed brick and stucco, grey concrete,
  // sooty dark brick. Linear albedo.
  const vec3 MASONRY[7] = vec3[7](
    vec3(0.24, 0.11, 0.075), vec3(0.15, 0.09, 0.068), vec3(0.36, 0.29, 0.21), vec3(0.44, 0.41, 0.35),
    vec3(0.52, 0.5, 0.46), vec3(0.28, 0.28, 0.27), vec3(0.14, 0.13, 0.12)
  );
  // Each material's porosity (how much rain darkens it).
  const float POROUS[7] = float[7](0.85, 0.8, 0.75, 0.5, 0.35, 0.65, 0.8);
  // How often each appears on homes and on offices (cumulative).
  const float HOMES[7] = float[7](0.36, 0.54, 0.68, 0.76, 0.86, 0.96, 1.0);
  const float OFFICES[7] = float[7](0.12, 0.17, 0.39, 0.64, 0.78, 0.95, 1.0);
  // Curtain-wall glass tints: blue-green, neutral grey, bronze, blue, and silver reflective.
  const vec3 GLASS[5] = vec3[5](vec3(0.026, 0.040, 0.042), vec3(0.034, 0.036, 0.040), vec3(0.046, 0.036, 0.028), vec3(0.024, 0.031, 0.050), vec3(0.05, 0.055, 0.06));

  struct Mat { vec3 albedo; float rough; float metal; float porous; };

  // metalness m and base colour b that give a dielectric with this diffuse albedo and this F0 (glass
  // with a coating: F0 0.06 to 0.17, more than MeshStandardMaterial's fixed 0.04).
  Mat glassOf(vec3 tint, float f0, float rough) {
    // With x = 1 - m: 0.04 x^2 - (f0 + t) x + t = 0, the root in (0, 1].
    float t = tint.g;
    float x = ((f0 + t) - sqrt(max((f0 + t) * (f0 + t) - 0.16 * t, 0.0))) / 0.08;
    x = clamp(x, 0.05, 1.0);
    return Mat(tint / x, rough, 1.0 - x, 0.0);
  }

  Mat mixMat(Mat a, Mat b, float t) {
    return Mat(mix(a.albedo, b.albedo, t), mix(a.rough, b.rough, t), mix(a.metal, b.metal, t), mix(a.porous, b.porous, t));
  }

  Mat facade(vec3 p, vec3 n, float seed, float top, float office) {
    float r1 = fract(seed * 13.17 + 0.31);
    float r2 = fract(seed * 71.31 + 0.71);
    float r3 = fract(seed * 191.7 + 0.13);
    float r4 = fract(seed * 37.9 + 0.57);
    // Roofs: tar, gravel ballast, silver and white cool-roof coatings, concrete; mechanical clutter as
    // noise at a few metres.
    if (n.y > 0.5) {
      float flatRoof = smoothstep(0.92, 0.98, n.y);
      vec3 a = r3 < 0.3 ? vec3(0.07, 0.07, 0.075) : r3 < 0.6 ? vec3(0.21, 0.2, 0.19) : r3 < 0.85 ? vec3(0.42, 0.42, 0.41) : vec3(0.3, 0.29, 0.28);
      // Bulkheads, plant and water tanks: a few metres across, so below a pixel they average out.
      float clutter = vnoise(p.xz / 5.0 + seed * 50.0);
      float fw = fwidth(p.x / 5.0);
      a *= mix(mix(0.75, 1.12, clutter), 0.97, smoothstep(0.3, 0.8, fw));
      // Pitched roofs and domes: slate.
      a = mix(vec3(0.12, 0.12, 0.13), a, flatRoof);
      return Mat(a, r3 > 0.6 && r3 < 0.85 ? 0.55 : 0.88, 0.0, 0.7 * flatRoof);
    }
    vec2 along = normalize(vec2(-n.z, n.x));
    float u = dot(p.xz, along);
    // The night's window grid (newYork.js): 3.3 m bays, 3.6 m storeys.
    vec2 q = vec2(u / 3.3, p.y / 3.6);
    vec2 fq = fwidth(q);
    float glassP = office * (top > 150.0 ? 0.75 : top > 80.0 ? 0.5 : top > 40.0 ? 0.2 : 0.04);
    // A street-level band of shop fronts.
    float shop = 1.0 - smoothstep(4.5, 5.5, p.y);
    if (r1 < glassP) {
      // Curtain wall: vision glass, a spandrel band at each floor slab, aluminium mullions every 1.5 m.
      int t = int(r2 * 4.999);
      bool silver = r4 < 0.15;
      vec3 tint = GLASS[silver ? 4 : t] * mix(0.85, 1.15, r3);
      Mat vision = glassOf(tint, silver ? 0.16 : mix(0.06, 0.1, r4), 0.05);
      Mat spandrel = glassOf(tint * 1.6, silver ? 0.16 : 0.07, 0.22);
      Mat mullion = Mat(vec3(0.45, 0.46, 0.48), 0.45, 1.0, 0.0);
      float v = pulse(q.y + 0.15, fq.y, 0.7);
      Mat m = mixMat(spandrel, vision, v);
      float mul = 1.0 - pulse(u / 1.5, fwidth(u / 1.5), 0.93);
      return mixMat(m, mullion, mul * 0.8);
    }
    // Masonry with punched windows.
    float k = r2;
    int i = 0;
    for (int j = 0; j < 7; j++) {
      float edge = mix(HOMES[j], OFFICES[j], office);
      if (k > edge) i = j + 1;
    }
    i = min(i, 6);
    vec3 wall = MASONRY[i] * mix(0.85, 1.15, r3) * vec3(1.0, mix(0.97, 1.03, r4), mix(0.95, 1.05, r1));
    // Weathering: a broad patchiness, and grime toward the street.
    wall *= mix(0.88, 1.08, vnoise(vec2(u, p.y) / 18.0 + seed * 9.0)) * mix(0.82, 1.0, smoothstep(0.0, 25.0, p.y));
    Mat stone = Mat(wall, i == 4 ? 0.6 : 0.85, 0.0, POROUS[i]);
    // Windows: dark glass in front of a dark room, blinds drawn in some.
    float blind = step(0.8, hash21(floor(q) + seed * 31.0));
    Mat win = Mat(mix(vec3(0.03, 0.032, 0.035), vec3(0.22, 0.21, 0.19), blind * (1.0 - smoothstep(0.4, 1.0, max(fq.x, fq.y)) * 0.8)), 0.08, 0.0, 0.0);
    float wx = mix(0.42, 0.58, office);
    float wy = mix(0.55, 0.6, office);
    float w = pulse(q.x + 0.5 * wx, fq.x, wx) * pulse(q.y - 0.25, fq.y, wy);
    // No windows on a parapet's last metre and a half; shop windows at street level.
    w *= 1.0 - smoothstep(top - 2.0, top - 1.2, p.y);
    w = mix(w, 0.75 * pulse(u / 8.0, fwidth(u / 8.0), 0.85), shop * step(1.0, p.y));
    return mixMat(stone, win, w);
  }
`

// Which material a fragment of the buildings is: New York's facades (above), Paris's (paris.js).
const NEW_YORK_SELECT = /* glsl */ `
  if (vBake.z < 0.25) fm = Mat(vec3(0.3, 0.3, 0.31), 0.6, 0.0, 0.3); // bridges: painted steel and stone
  else fm = facade(pc, nWorld, vBake.y, vTop, step(0.5, vKind.x));`
const PARIS_SELECT = /* glsl */ `
  if (vBake.z < 0.25) fm = Mat(vec3(0.4, 0.37, 0.32), 0.75, 0.0, 0.6);
  else fm = parisFacade(pc, nWorld, vBake.y, vTop, step(0.5, vKind.x), vLandmark);
  // Stone piers and recessed windows, by day and under the floodlights.
  if (vLandmark > 1 && vLandmark != 3 && vLandmark != 12 && abs(nWorld.y) < 0.18 && pc.y < 48.0) {
    vec2 axis = normalize(vec2(-nWorld.z, nWorld.x));
    vec2 bay = vec2(dot(pc.xz, axis), pc.y) / vec2(5.4, 5.8);
    vec2 fw = max(fwidth(bay), vec2(1e-4));
    float opening = pulse(bay.x, fw.x, 0.5) * pulse(bay.y, fw.y, 0.68);
    float band = pulse(bay.y + 0.14, fw.y, 0.12);
    float pier = pulse(bay.x + 0.31, fw.x, 0.17);
    fm.albedo *= 0.61 + 0.33 * pier + 0.16 * band - 0.54 * opening;
  }`

// The lamps on London's architecture: the Eye, and stone washed from the foot of its walls.
const LONDON_DETAIL = () => /* glsl */ `
      vec3 lamp = vLamp.x < 0.0 ? rimLight()*(-vLamp.x) : vLamp;
      bool abbey = nyP.x < -1760.0 && nyP.x > -1915.0 && abs(nyP.z-945.0)<70.0;
      bool palace = nyP.x > -1740.0 && nyP.x < -1600.0 && nyP.z>785.0 && nyP.z<1100.0;
      if (abbey || palace || county(nyP)) {
        lamp = stoneWash(nyP,nyN,diffuseColor.rgb,abbey || county(nyP)) * (county(nyP)?0.53:0.69);
      }
      totalEmissiveRadiance = uNight * lamp;`

// Each city's own pieces: its facade code (after New York's FACADE, whose Mat and helpers it uses), how a
// fragment picks its material, what follows the night's light, its ground palette, and the surroundings'
// relief march (the slab's height and its steps: the lower the view, the longer the slant through the slab).
const CITY_GLSL = {
  'hong-kong': HONG_KONG,
  mecca: MECCA,
  sydney: SYDNEY,
  tokyo: TOKYO,
  'new-york': { facade: '', select: NEW_YORK_SELECT, afterNight: '', ground: NEW_YORK_GROUND, relief: ['40.0', 20] },
  paris: { facade: PARIS_FACADE, select: PARIS_SELECT, afterNight: PARIS_GLOW, ground: PARIS_GROUND, relief: ['30.0', 36], light: PARIS_LIGHT, detail: PARIS_DETAIL, mirror: 'uTowerOn * reflectedTower' },
  london: { facade: LONDON_FACADE + EYE_LIGHT, select: LONDON_SELECT, afterNight: LONDON_GLOW, ground: LONDON_GROUND, relief: ['30.0', 36], light: LONDON_LIGHT, detail: LONDON_DETAIL, mirror: 'reflectedEye' },
}

// New York's own colours. Seen from the air the city is more buff, limestone and concrete than red (docs/reference.md,
// 01 to 05), and coated curtain walls return a tenth to a third of the light, which FACADE's glass left to a multiplier.
const NEW_YORK_FACADE = [
  [/const vec3 MASONRY\[7\][^;]*;/, `const vec3 MASONRY[7] = vec3[7](
    vec3(0.205, 0.12, 0.09), vec3(0.15, 0.105, 0.085), vec3(0.36, 0.3, 0.23), vec3(0.46, 0.43, 0.37),
    vec3(0.57, 0.55, 0.51), vec3(0.32, 0.315, 0.3), vec3(0.13, 0.125, 0.12));`],
  [/const float HOMES\[7\][^;]*;/, 'const float HOMES[7] = float[7](0.24, 0.42, 0.62, 0.76, 0.88, 0.97, 1.0);'],
  [/const float OFFICES\[7\][^;]*;/, 'const float OFFICES[7] = float[7](0.06, 0.11, 0.34, 0.64, 0.82, 0.96, 1.0);'],
  [/const vec3 GLASS\[5\][^;]*;/, 'const vec3 GLASS[5] = vec3[5](vec3(0.026, 0.034, 0.036), vec3(0.03, 0.032, 0.035), vec3(0.036, 0.031, 0.027), vec3(0.025, 0.031, 0.042), vec3(0.045, 0.049, 0.053));'],
  ['silver ? 0.16 : mix(0.06, 0.1, r4)', 'silver ? 0.38 : mix(0.12, 0.26, r4)'],
  ['silver ? 0.16 : 0.07', 'silver ? 0.2 : 0.1'],
  // Behind the glass, on average: the blinds and ceilings of lit rooms; and the paler backing of the bands at the
  // floors. Without them a dark tower is a black slab. (Drawn bay by bay they turn glass to speckled concrete.)
  ['Mat vision = glassOf(tint,', 'Mat vision = glassOf(tint + 0.009,'],
  ['glassOf(tint * 1.6,', 'glassOf(tint * 1.7 + 0.008,'],
].reduce((s, [from, to]) => {
  const out = s.replace(from, to)
  if (out === s) throw new Error(`no ${from} in FACADE`)
  return out
}, FACADE)

// What the buildings' fragment shader does with it, after three's colour and roughness chunks.
const GENERIC_BAYS = /* glsl */ `
  if (abs(nWorld.y) < 0.45 && vTop > 8.0 && vBake.z > 0.75 && (vLandmark == 0 || vTop > 160.0)) {
    glazing = (1.0 - smoothstep(0.16, 0.42, fm.rough)) * smoothstep(30.0, 85.0, vTop);
    float structure = mix(sill, pier, step(0.52, fract(vBake.y * 39.0)));
    float shade = mix(0.54, 1.28, panel);
    fm.albedo *= mix(1.0, shade, resolved * (1.0 - structure));
    fm.albedo *= 0.74 + 0.32 * pier + 0.28 * sill;
    fm.albedo *= mix(0.65, 1.0, smoothstep(0.0, 0.75, pc.y / vTop));
    if (glazing > 0.0) {
      vec3 ray = reflect(normalize(vModel - cameraPosition), nWorld);
      float block = skyline(pc, ray);
      glazing *= 1.0 - 0.82 * block;
      fm.albedo *= mix(vec3(0.49, 0.52, 0.6), vec3(1.12, 1.35, 1.65), glazing);
      fm.albedo += vec3(0.09, 0.105, 0.11) * (0.15 + 0.85 * glazing) * structure;
    }
  }`
// New York: the bays are a trace of relief, not a pattern (the light carries the form), and each sheet of glass
// hangs a degree or so off true, so a face breaks the sun and its neighbours' reflections up pane by pane.
// The screens' light on everything round Times Square: roofs and walls in the open catch it for blocks, less with
// distance, where newYork.js's own spill stays on the canyon's walls.
const NEW_YORK_SQUARE = /* glsl */ `
  vec3 nySquareLight(vec3 p, vec3 n) {
    vec3 sum = vec3(0.0);
    if (any(lessThan(p.xz, SIGN_BOX.xy - 350.0)) || any(greaterThan(p.xz, SIGN_BOX.zw + 350.0))) return sum;
    for (int i = 0; i < NSIGN; i++) {
      vec2 c;
      float d = nySeg(p.xz, SIGN_AT[i].xy, SIGN_AT[i].zw, c);
      vec3 to = normalize(vec3(c.x, 45.0, c.y) - p + vec3(0.0, 0.001, 0.0));
      float r = SIGN_K[i].x * 1.6;
      sum += signSpill(float(i)) * SIGN_K[i].y * (0.3 + 0.7 * max(dot(n, to), 0.0)) * r * r / (r * r + d * d * 1.6) * exp(-max(p.y - 40.0, 0.0) / 130.0);
    }
    return sum * 1.1;
  }`
const GLASS_BAYS = /* glsl */ `
  #ifdef GRID_WALLS
    nyP = vModel;
  #else
    nyP = pc;
  #endif
  nyN = nWorld;
  if (abs(nWorld.y) < 0.45 && vTop > 8.0 && vBake.z > 0.75) {
    glazing = 1.0 - smoothstep(0.16, 0.42, fm.rough);
    float structure = mix(sill, pier, step(0.52, fract(vBake.y * 39.0)));
    fm.albedo *= mix(1.0, mix(0.93, 1.06, panel), resolved * (1.0 - structure) * (1.0 - glazing));
    fm.albedo *= 0.95 + 0.12 * pier + 0.13 * sill;
    if (glazing > 0.0) {
      float px = max(footprint / 3.0, floorPx);
      float s = exp2(ceil(max(0.0, log2(px * 1.4))));
      vec2 cell = floor(vec2(along / 3.0, level) / s) + vBake.y * 91.0;
      vec2 lean = (vec2(hash21(cell), hash21(cell + 37.7)) - 0.5) * 0.022;
      vec3 hung = normalize(nWorld + vec3(axis.x, 0.0, axis.y) * lean.x + vec3(0.0, lean.y, 0.0));
      normal = normalize((viewMatrix * vec4(hung, 0.0)).xyz);
      fm.rough = max(fm.rough, 0.11);
      #ifdef GRID_WALLS
        flash = mix(0.03, 1.0, step(0.86, hash21(cell + 11.3)));
      #else
        // Vary the fraction of a bay that reflects the solar disc.
        // Integrate the joints out as each floor becomes subpixel.
        float joint = 1.0 - resolved * (0.42 * sill + 0.25 * pier);
        float catchment = hash21(cell + 11.3);
        flash = joint * (0.005 + 0.026 * catchment + 0.46 * smoothstep(0.82,1.0,catchment));
      #endif
    }
  }`

const facadeApply = (city) => /* glsl */ `
  ${isNear(city) ? `vec3 facet = cross(dFdx(vLocal), dFdy(vLocal));
  // A sliver of a triangle seen edge on has no facing of its own: a black pixel, for one frame, if it is normalized.
  bool edgeOn = dot(facet, facet) < 1e-14;
  vec3 nWorld = edgeOn ? vec3(0.0, 1.0, 0.0) : normalize(facet);
  if (edgeOn) normal = normalize((viewMatrix * vec4(nWorld, 0.0)).xyz);` : 'vec3 nWorld = normalize(cross(dFdx(vLocal), dFdy(vLocal)));'}
  vec3 pc = vLocal;
  Mat fm;
  ${CITY_GLSL[city].select}
  ${city === 'new-york' ? '' : `
  // Use the deck axis and road flag already measured for the night traffic.
  if ((vFlags & 1) != 0 && vBake.z < 0.25 && vKind.y > 0.5 && nWorld.y > 0.65) {
    float a = vKind.x * 3.14159265;
    vec2 dir = vec2(cos(a), sin(a));
    float across = mod(dot(pc.xz, vec2(-dir.y, dir.x)) - vKind.z * 64.0 + 32.0, 64.0) - 32.0;
    float road = 1.0 - smoothstep(6.5, 8.0, abs(across));
    vec3 cars = ${city === 'tokyo' ? 'vec3(0.0)' : `kitTraffic(dot(pc.xz, dir), across, dir, 2.0, ${city === 'paris' ? '1.0' : '0.0'}, vModel.xz)`};
    fm.albedo = mix(fm.albedo, vec3(0.069, 0.07, 0.075) + 0.2 * cars, road);
  }`}
  // Large structural bays survive even when individual panes are subpixel.
  vec2 axis = normalize(vec2(-nWorld.z, nWorld.x) + vec2(1e-6));
  float along = dot(pc.xz, axis);
  float pitch = mix(6.0, 10.0, fract(vBake.y * 13.7));
  float footprint = max(0.001, dot(fwidth(pc.xz), abs(axis)));
  float floorH = ${CITY_GLSL[city].storey ?? (city === 'paris' ? '3.0' : city === 'tokyo' ? '3.2' : '3.65')};
  float floorPx = fwidth(pc.y) / floorH;
  float level = pc.y / floorH;
  float sill = pulse(level + 0.04, floorPx, 0.23);
  float pier = pulse(along / pitch, footprint / pitch, 0.16);
  float panel = hash21(vec2(floor(along / pitch), floor(level)) + vBake.y);
  float resolved = 1.0 - smoothstep(0.55, 1.55, max(footprint / pitch, floorPx));
  float glazing = 0.0;
  float flash = 1.0;
${LIGHTS[city] ? GLASS_BAYS : GENERIC_BAYS}
  // Rain: water fills the pores (darker) and films the surface (smoother); roofs pond (Lagarde, "Water
  // drop 3b: physically based wet surfaces", 2013).
  float wetF = uWetness * fm.porous;
  fm.albedo *= mix(1.0, ${LIGHTS[city] ? '0.42' : '0.55'}, wetF);
  fm.rough = mix(fm.rough, nWorld.y > 0.9 ? ${LIGHTS[city] ? 'mix(0.5, 0.08, smoothstep(0.6, 0.72, vnoise(pc.xz / 9.0 + vBake.y * 40.0)))' : '0.08'} : 0.35, uWetness * mix(0.6, 1.0, step(0.9, nWorld.y)) * step(0.01, fm.porous));
  // Light scattering from falling snow on upward-facing surfaces. No assumed snow depth.
  fm.albedo = mix(fm.albedo, vec3(0.76, 0.8, 0.83), uSnow * ${isNear(city) ? LIGHTS[city].snow.toFixed(1) : city === 'new-york' ? '0.85' : '0.62'} * smoothstep(0.45, 1.0, nWorld.y));
  ${isNear(city) ? `
    float film = smoothstep(0.02,0.62,uWetness) * (1.0-uSnow);
    fm.albedo *= mix(vec3(1.0), vec3(0.73,0.82,0.91), film);
    fm.rough = mix(fm.rough, ${LIGHTS[city].film?.roof ?? '0.14'}, film * smoothstep(0.6,1.0,nWorld.y));
  ` : ''}
  diffuseColor.rgb = fm.albedo;
  roughnessFactor = fm.rough;
  metalnessFactor = fm.metal;
  totalEmissiveRadiance += ${NIGHTS[city].night} * uNightGain * uWindowGain;
  if (vLandmark == 0 && vBake.z > 0.75) {
    float bank = hash21(vec2(floor(level / 3.0), floor(along / 18.0)) + vBake.y * 41.0);
    totalEmissiveRadiance *= mix(0.23, 1.37, smoothstep(0.25, 0.75, bank));
  }
  ${CITY_GLSL[city].afterNight}
  ${city==='new-york'?'':`
  if (vLandmark==0 && vBake.z>0.75) {
    float occupied = hash21(vec2(floor(along/8.9),floor(level)) + vBake.y*71.0);
    float cool = smoothstep(0.41,0.94,hash21(vec2(vBake.y,floor(level/4.0))));
    // The river views already have sparse windows overnight. Keep a dim
    // occupied bay visible even when its entire bank is also dimmed.
    float dim = 0.11 + 1.52 * smoothstep(0.47, 0.85, occupied);
    ${city === 'london' || city === 'paris' ? 'dim = mix(max(dim, 0.68), dim, smoothstep(0.12, 0.5, uLit));' : ''}
    totalEmissiveRadiance *= dim *
      mix(vec3(1.15,0.85,0.65),${isNear(city) ? 'vec3(0.96,1.0,1.05)' : 'vec3(0.65,1.01,1.75)'},cool);
    ${city === 'london' ? 'totalEmissiveRadiance *= mix(0.43,1.0,smoothstep(0.1,0.45,uLit));' : ''}
  }`}
  // The streets' own light after dark, at the foot of every wall.
  ${isNear(city) ? '' : city === 'new-york' ? `
  if (uNight > 0.004) {
    if (vBake.z < 0.25 && nWorld.y > 0.6) totalEmissiveRadiance += uNight * uStreetGain * nyStreet(vModel.xz) * 0.05 * mix(0.55, 1.45, vnoise(pc.xz / 21.0));
    totalEmissiveRadiance += uNight * fm.albedo * nySquareLight(pc, nWorld);
  }` : `totalEmissiveRadiance += uNight * uNightGain * uStreetGain * ${NIGHTS[city].street} * 0.05 * exp(-max(vModel.y, 0.0) / 20.0) * (1.5 - vBake.x);`}
`

// After the lights: the cloud layer's shadow on the sun, and the sky's reflection occluded where the
// streets close in (the baked sky visibility; Lagarde and de Rousiers 2014, section 4.10).
const REAL_POST = /* glsl */ `
  {
    float sunVis = cloudShadow(vModel);
    reflectedLight.directDiffuse *= sunVis;
    reflectedLight.directSpecular *= sunVis;
    // Lagarde and de Rousiers 2014, section 4.10.2: specular occlusion from the ambient occlusion, the view
    // angle and the roughness; and reflections toward the horizon, which in a city meet other buildings
    // long before they meet the sky, dimmed by the sky visibility once more.
    float ao = mix(0.2, 1.0, vBake.x);
    float nv = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
    float so = clamp(pow(nv + ao, exp2(-16.0 * roughnessFactor - 1.0)) - 1.0 + ao, 0.0, 1.0);
    vec3 rw = reflect(-geometryViewDir, geometryNormal);
    float up = (inverseTransformDirection(rw, viewMatrix)).y;
    reflectedLight.indirectSpecular *= mix(0.86, 2.1, glazing) * mix(1.0, 0.72 + panel * 0.48, resolved * glazing);
    reflectedLight.indirectSpecular *= so * mix(ao * ao, 1.0, smoothstep(0.05, 0.6, up));
  }
`

// Shared sky occlusion and directional bounce for the two spectral skies.
const facadeLighting = (city) => /* glsl */ `
  float nySeen = ${isNear(city) ? 'mix(nySky(pc, nWorld, vBake.x), vBake.x, 0.35)' : 'nySky(nyP, nyN, mix(0.25, 1.0, vBake.x))'};
  vec3 nyBounced = BRDF_Lambert(material.diffuseContribution) * nyBounce(nyP, nyN);
  {
    float sunVis = cloudShadow(vModel);
    reflectedLight.directDiffuse *= sunVis;
    // A pane may flash. A face of stone or painted metal lit by a sun it half mirrors may not turn to a white sheet:
    // its own roughness, below what the model knows, scatters that.
    reflectedLight.directSpecular = nyHold(reflectedLight.directSpecular * sunVis, uSpecMax * mix(0.03, flash, glazing));
    // (After dark the windows' and streets' light, scattered from wall to wall and off the haze, adds to the sky's:
    // unlit walls stand just clear of black.)
    reflectedLight.indirectDiffuse = nyShade(reflectedLight.indirectDiffuse, BRDF_Lambert(material.diffuseContribution), nyN, nyLit * sunVis) * nySeen * (1.0 + 1.9 * uNight * (1.0 - smoothstep(0.15, 0.4, uSkyIll.g))) + nyBounced;
    // Lagarde and de Rousiers 2014, section 4.10.2. (Glass has traced what stands in its way.)
    float nv = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0);
    float so = clamp(pow(nv + nySeen, exp2(-16.0 * roughnessFactor - 1.0)) - 1.0 + nySeen, 0.0, 1.0);
    reflectedLight.indirectSpecular *= mix(so, 1.0, glazing);
    if (uNight > 0.004) reflectedLight.indirectDiffuse += BRDF_Lambert(material.diffuseContribution) * uNight * ${LIGHTS[city].street} * nyLamps(nyP, nyN) * uStreetGain;
  }
`

// What a pane sees instead of the sky: the same march as skyline(), but it stops at the neighbour and lights it.
const GLASS_TRACE = /* glsl */ `
  uniform sampler2D uShores;
  uniform vec4 uShoresBox;
  // Only downward rays need the ground below the horizon: the harbour and the rivers, which
  // at that slant give back a third of the low sky (Fresnel, less what the waves tilt away), or sunlit ground.
  vec3 nyBelow(vec3 p, vec3 d) {
    float down = -d.y;
    if (down < 0.01) return vec3(0.0);
    float far = max(p.y, 0.0) / down;
    vec2 uv = (p.xz + d.xz * far - uShoresBox.xz) / (uShoresBox.yw - uShoresBox.xz);
    float water = textureLod(uShores, clamp(uv, 0.0, 1.0), 2.0).r;
    float mirror = 0.02 + 0.98 * pow(1.0 - down, 5.0) * 0.72;
    vec3 low = water > 0.01 ? textureCubeUV(envMap, normalize(vec3(d.x, down + 0.07, d.z)), 0.3).rgb * envMapIntensity : vec3(0.0);
    vec3 land = 0.12 / PI * uSunIll * max(uSunDirW.y, 0.0) * 0.5;
    return mix(land, low * mirror, water) * exp(-far / 9000.0);
  }
  vec4 nyNeighbour(highp sampler2DShadow map, vec3 p, vec3 d) {
    #ifdef NY_LITE
      const int STEPS = 5;
      const float GROW = 2.1;
    #else
      const int STEPS = 8;
      const float GROW = 1.6;
    #endif
    float dist = 14.0;
    for (int i = 0; i < STEPS; i++) {
      vec3 q = p + d * dist;
      if (max(abs(q.x), abs(q.z)) >= 4096.0) break;
      float h = uRoofScale * textureLod(uHeights, q.xz / 8192.0 + 0.5, 0.0).r;
      float in_ = smoothstep(q.y - 8.0, q.y + 14.0, h);
      if (in_ > 0.02) {
        vec2 w = normalize(d.xz + 1e-5);
        vec3 n = vec3(-w.x, 0.0, -w.y);
        float nl = max(dot(n, uSunDirW), 0.0);
        vec3 c = (uNearMatrix * vec4(
          #ifndef GRID_WALLS
            uOrigin +
          #endif
          q - d * dist * 0.2 + n * 3.0, 1.0)).xyz;
        float lit = nl > 0.0 ? c.z > 1.0 ? 1.0 : texture(map, vec3(c.xy, c.z - 4.0 / uNearFit.z)) : 0.0;
        // Each neighbour its own shade, by where it stands.
        vec3 a = mix(vec3(0.16, 0.15, 0.145), vec3(0.4, 0.36, 0.3), hash21(floor(q.xz / 45.0)));
        vec3 L = a / PI * (uSunIll * nl * lit * 1.0 + uSkyIll * 0.38);
        L += uNight * uWindowGain * vec3(0.16, 0.11, 0.055);
        return vec4(L, in_);
      }
      dist *= GROW;
    }
    return vec4(0.0);
  }
`

export function realBuildingMaterial(origin = [0, 0, 0], { plain = false, city = 'new-york', lite = false } = {}) {
  const night = NIGHTS[city]
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, metalness: 0, flatShading: true })
  if (plain) m.defines = { [night.plain]: '' }
  m.defines.PHOTO_BUILDING = ''
  if (lite && LIGHTS[city]) m.defines.NY_LITE = ''
  m.userData.uniforms = { uRoofScale: { value: LIGHTS[city]?.roof ?? 510 }, uHeights: { value: null }, uOrigin: { value: new THREE.Vector3(...origin) }, ...cityClock[city], ...realUniforms }
  m.userData.beginVertex = /* glsl */ `
    vBake = bake.rgb;
    // Derivatives of positions 80 km from the origin lose facade-scale detail.
    vLocal = mat3(modelMatrix) * position + (modelMatrix[3].xyz - uOrigin);
    vModel = vLocal + uOrigin;
    ${night.begin}
  `
  return patch(m, {
    key: `real-buildings:${city}${plain ? ':plain' : ''}`,
    ao: LIGHTS[city] ? '1.0' : 'mix(0.25, 1.0, vBake.x)',
    vertex: night.vert + `\nuniform vec3 uOrigin; varying vec3 vLocal;`,
    header: 'varying vec3 vLocal;\n' + night.frag + (city === 'new-york' ? NEW_YORK_FACADE + NEW_YORK_SQUARE : FACADE) + CITY_GLSL[city].facade,
    emissive: facadeApply(city),
    edit: !LIGHTS[city] ? null : (shader) => {
      if (isNear(city)) contactShade(shader, city)
      relight(shader, city)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${lightGLSL(city)}${GLASS_TRACE}`)
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
          if (glazing > 0.0) {
            vec3 mirrored = reflect(normalize(vModel - cameraPosition),
              ${isNear(city) ? 'inverseTransformDirection(normal, viewMatrix)' : 'nWorld'});
            vec4 city = nyNeighbour(directionalShadowMap[0], pc, mirrored);
            if (city.a < 0.98) radiance += nyBelow(pc, mirrored) * glazing;
            // (The sky round a low sun is hundreds of times brighter than the rest: a whole face of glass that
            // mirrors it would be one white sheet.)
            radiance = mix(nyHold(radiance, uSpecMax * 0.22), city.rgb, city.a * glazing);
          }`)
    },
    post: LIGHTS[city] ? facadeLighting(city) : REAL_POST + (`
      float bounce=0.55+0.47*smoothstep(0.0,24.0,pc.y);
      // Under an unbroken deck the brighter side of the sky still gives
      // the walls direction. Keep this broad lobe out of the direct shadow.
            float side = dot(nWorld, uSunDirW);
      bounce *= 1.0 + (1.0-cloudShadow(vModel)) * (0.21 + 0.49*side);
      reflectedLight.indirectDiffuse *= mix(vec3(0.89,0.955,1.045),vec3(0.91,0.97,1.0),cloudShadow(vModel))*bounce;
      reflectedLight.indirectSpecular *= mix(0.64,2.1,glazing);
    `),
  })
}

// ---------------------------------------------------------------------------------------------------
// The ground: the plinth's top (ground map: r occlusion, g water; cover map: r parks and grass, g trees)
// and the broader context map beyond its edges.

// The pavement under New York's lamps is lit in pools: poles on both kerbs of the avenues (newYork.js's list),
// staggered, and on alternate sides of the streets that cross them. Averaged away below a pixel; the mean is about 1.
const NEW_YORK_POOLS = /* glsl */ `
  float nyLampPools(vec2 q) {
    float ave = 0.0;
    float dv = 0.0;
    for (int i = 0; i < NAVE; i++) if (abs(q.y - AVE[i].x) < 18.0 && q.x > AVE[i].y && q.x < AVE[i].z) { ave = 1.0; dv = q.y - AVE[i].x; }
    float x = ave > 0.5 ? q.x / 47.0 + 0.5 * step(0.0, dv) : q.y / 38.0 + vnoise(q / 60.0);
    float id = floor(x);
    float on = 0.55 + 0.9 * hash21(vec2(id, floor(q.y / 90.0) + ave * 9.0));
    float c = 0.5 - 0.5 * cos(6.2831853 * x);
    float kerb = ave > 0.5 ? exp(-pow((abs(dv) - 11.0) / 7.5, 2.0)) * 1.5 : 1.0;
    float pool = 0.42 + 1.55 * c * c * c * on * kerb;
    return mix(pool, 1.0, smoothstep(0.35, 0.9, fwidth(q.x / 47.0) + fwidth(q.y / 38.0))) * mix(0.6, 1.4, vnoise(q / 160.0 + 7.0));
  }`

const groundHeader = (city) => /* glsl */ `
  ${REAL_COMMON}
  uniform sampler2D uGround;
  uniform sampler2D uCover;
  uniform vec2 uHalf;
  uniform vec2 uWind;
  uniform float uWindSpeed;
  uniform sampler2D tBuild;
  uniform mat4 projectionMatrix; // three sets it for every program; its fragment prefix does not declare it
  uniform vec2 uRes;
  uniform float uFrame;
  uniform float uSsr;
  vec2 groundMap;
  float onTop;
  float waterF;
  float ssrRough;
  float ctxRoof;
  float ctxShade;
  float ctxAo = 1.0;
  vec3 ctxNormal = vec3(0.0, 1.0, 0.0);
  float ctxHitY = 0.0;
  float ctxWall = 0.0;
  vec2 ctxHit;
  uniform sampler2D uContext;
  uniform vec4 uCtxBox; // x0, x1, z0, z1 (world metres)
  #define PHOTO_GROUND
  ${NIGHTS[city].plinth}
  // The city's palette (paris.js): paving, parks, the surroundings' walls and roofs, the water.
  ${CITY_GLSL[city].ground}

  ${city === 'new-york' ? NEW_YORK_POOLS : ''}

  // The country round the plinth (scripts/models/context.mjs): r water, g buildings' cover, b parks,
  // a height (sqrt-encoded, 0..400 m). Its low buildings are drawn on the ground, lit as a height field:
  // a normal from the heights round the pixel and a short march toward the sun for their shadows.
  // (World metres; Paris stands away from the floor's origin, New York at it.)
  vec2 ctxUv(vec2 xz) { return (xz${city === 'new-york' ? '' : ' - uOrigin.xz'} - uCtxBox.xz) / (uCtxBox.yw - uCtxBox.xz); }
  // Do not extend the outermost row of buildings to the horizon.
  float ctxWeight(vec2 uv) {
    vec2 d = abs(uv - 0.5);
    return 1.0 - smoothstep(0.46, 0.5, max(d.x, d.y));
  }
  float ctxHeight(vec2 uv) {
    float a = textureLod(uContext, uv, 0.0).a;
    return a * a * 400.0 * ctxWeight(uv);
  }

  ${LIGHTS[city]?.smear ? `// The share of a wave one pixel may take before it fades. A phone's pixels are coarser and seen from closer
  // over the water, so there the waves are kept longer, or the foreground goes smooth.
  #ifdef NY_LITE
    #define WAVE_SHARE 0.11
    #define WAVE_CUT 0.25, 0.5
    #define CHOP_CUT 0.3, 0.7
  #else
    #define WAVE_SHARE ${LIGHTS[city].waves}
    #define WAVE_CUT 0.12, 0.32
    #define CHOP_CUT 0.12, 0.34
  #endif` : ''}
  // Wind waves: a few directional octaves round the wind's heading, deep-water dispersion
  // (omega^2 = g k; Tessendorf, "Simulating Ocean Water", 2001). Their slopes take the part of the
  // Cox-Munk slope variance (0.003 + 0.00512 U, U in m/s at 12.5 m; Cox and Munk 1954) that the pixel
  // resolves; the rest, and any octave too fine for the pixel, goes into the roughness (as LEAN mapping
  // folds filtered normal variance into the lobe).
  vec3 waves(vec2 xz, float t, out float rough) {
    float U = max(palFetchWind(uWindSpeed), 0.5);
    float variance = 0.003 + 0.00512 * U;
    xz += ${city === 'new-york' ? '42.0' : '13.0'} * vec2(vnoise(xz / 61.0), vnoise(xz / 49.0 + 3.0));
    vec2 g = vec2(0.0);
    float resolved = 0.0;
    float px = length(fwidth(xz));
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float lambda = ${city === 'new-york' ? '64.0' : '19.0'} * pow(0.62, fi);
      float k = 6.2831853 / lambda;
      float ang = (hash21(vec2(fi, 3.0)) - 0.5) * 1.3;
      vec2 dir = vec2(cos(ang) * uWind.x - sin(ang) * uWind.y, sin(ang) * uWind.x + cos(ang) * uWind.y);
      float w = sqrt(9.81 * k);
      float slope = sqrt(variance * ${LIGHTS[city]?.smear ? 'WAVE_SHARE' : isNear(city) ? LIGHTS[city].waves : '0.10'} / 6.0) * 1.414;
      // Fades out when the wave is under two pixels long (three to eight over open water, where thinner troughs read as dark grains).
      float keep = 1.0 - smoothstep(${LIGHTS[city]?.smear ? 'WAVE_CUT' : '0.25, 0.5'}, px / lambda);
      float ph = k * dot(dir, xz) - w * t + hash21(vec2(fi, 9.0)) * 6.2831853;
      g += dir * slope * keep * cos(ph);
      resolved += slope * slope * 0.5 * keep;
    }
    // Cox-Munk's slope variance is the GGX alpha squared over two (alpha^2 = 2 sigma^2).
    float alpha = sqrt(2.0 * max(variance - resolved, 0.002));
    rough = sqrt(alpha) * mix(0.84, 0.53, uNight);
    return normalize(vec3(-g.x, 1.0, -g.y));
  }

  // GGX's distribution of normals (Walter et al. 2007), sampled: the half vector for a reflection ray.
  vec3 ggxSample(vec3 N, float a, vec2 xi) {
    float phi = 6.2831853 * xi.x;
    float c = sqrt((1.0 - xi.y) / (1.0 + (a * a - 1.0) * xi.y));
    float s = sqrt(1.0 - c * c);
    vec3 up = abs(N.z) < 0.999 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
    vec3 T = normalize(cross(up, N));
    vec3 B = cross(N, T);
    return normalize(T * s * cos(phi) + B * s * sin(phi) + N * c);
  }

  // Screen-space reflection of the buildings (McGuire and Mara, "Efficient GPU Screen-Space Ray
  // Tracing", JCGT 2014: a march through the depth buffer; here in view space, with a binary search to
  // the hit), stochastic over the GGX lobe and resolved by the temporal antialiasing (Stachowiak,
  // "Stochastic Screen-Space Reflections", Advances 2015). The buildings' radiance and depth come from a
  // copy taken before the ground is drawn. Returns the reflected radiance and its confidence.
  vec4 ssr(vec3 P, vec3 R, float jitter) {
    const float MAXD = 3000.0;
    const int N = 20;
    float t = 0.0;
    float stepL = 40.0;
    ${LIGHTS[city]?.ceiling ? `// Above the tallest roof there is nothing left to meet.
    float most = ${LIGHTS[city].ceiling.toFixed(1)} / max((vec4(R, 0.0) * viewMatrix).y, 1e-4);` : ''}
    for (int i = 0; i < N; i++) {
      float prev = t;
      t += stepL * (i == 0 ? jitter : 1.0);
      stepL *= 1.16;
      vec3 Q = P + R * t;
      vec4 c = projectionMatrix * vec4(Q, 1.0);
      vec2 uv = c.xy / c.w * 0.5 + 0.5;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0 || t > MAXD${LIGHTS[city]?.ceiling ? ' || prev > most' : ''}) return vec4(0.0);
      float diff = -Q.z - texture(tBuild, uv).a;
      if (diff > 0.0 && diff < (t - prev) * 1.2 + 30.0) {
        float a = prev;
        float b = t;
        for (int k = 0; k < 5; k++) {
          float m = 0.5 * (a + b);
          vec3 M = P + R * m;
          vec4 cm = projectionMatrix * vec4(M, 1.0);
          vec2 um = cm.xy / cm.w * 0.5 + 0.5;
          if (-M.z - texture(tBuild, um).a > 0.0) { b = m; uv = um; } else a = m;
        }
        vec2 e = smoothstep(vec2(0.0), vec2(0.06), uv) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - uv);
        return vec4(texture(tBuild, uv).rgb, e.x * e.y * (1.0 - smoothstep(0.6, 1.0, t / MAXD)));
      }
    }
    return vec4(0.0);
  }
`

const groundApply = (city) => /* glsl */ `
  vec2 plinthUv = (vModel.xz + uHalf) / (2.0 * uHalf);
  onTop = step(abs(vModel.x), uHalf.x) * step(abs(vModel.z), uHalf.y);
  vec2 cuv = ctxUv(vWorld.xz);
  vec4 ctx = texture2D(uContext, cuv) * ctxWeight(cuv);
  groundMap = onTop > 0.5 ? texture2D(uGround, plinthUv).rg : vec2(0.6, ctx.r);
  vec2 cover = onTop > 0.5 ? texture2D(uCover, plinthUv).rg : vec2(ctx.b, 0.0);
  float water = ${LIGHTS[city]?.harbour ? 'onTop > 0.5 ? shoreline(groundMap.g) : groundMap.g' : 'groundMap.g'};${LIGHTS[city]?.harbour ? `\n  shoreN = ${LIGHTS[city].hills ? '' : 'onTop > 0.5 ? '}normalize(inverseTransformDirection(normalize(vNormal), viewMatrix))${LIGHTS[city].hills ? '' : ' : vec3(0.0, 1.0, 0.0)'};` : ''}
  waterF = water;
  float land = 1.0 - water;
  // Land: asphalt in the narrow streets, lighter paving where it opens out; parks (November's olive and
  // rust) and tree canopy from the cover map.
  float open = groundMap.r;
  float grain = vnoise(vWorld.xz / 6.0);
  vec3 paving = palPaving(open, grain);
  vec3 grass = palGrass(vWorld.xz);
  vec3 canopy = palCanopy(vWorld.xz);
  float green = clamp(cover.r, 0.0, 1.0);
  float trees = max(clamp(cover.g, 0.0, 1.0), green * smoothstep(0.45, 0.75, vnoise(vWorld.xz / 14.0 + 3.0)) * 0.8);
  vec3 landC = mix(mix(paving, grass, green), canopy, trees);
  float landR = mix(mix(0.9, 0.95, green), 0.95, trees);
  ${CITY_GLSL[city].slope ?? ''}
  palLand(landC, landR, vWorld.xz, open, max(green, trees), uWetness);
  ctxRoof = 0.0;
  ctxShade = 1.0;
  if (onTop < 0.5) {
    // Beyond the plinth: the blocks as a height field, found by marching the view ray through it (relief
    // mapping: Policarpo and Oliveira, "Relief Mapping of Non-Height-Field Surface Details", 2005;
    // Tatarchuk, "Practical Parallax Occlusion Mapping", 2006). From 14 degrees up a ten-metre building
    // shows twice as much wall as roof, so the walls matter more than the roofs. Heights over RELIEF are
    // cut: the towers are boxes of their own.
    // (Paris and London are viewed from lower angles, so their rays cross the slab at a longer
    // slant: a lower slab (their fabric is four to six storeys) and more steps keep each step near a texel.)
    const float RELIEF = ${CITY_GLSL[city].relief[0]};
    vec3 V = normalize(vWorld - cameraPosition);
    ${LIGHTS[city]?.steep ? `// On a hillside the ray closes with the ground as fast as it falls and the slope climbs to meet it. Heights are counted
    // from the slope itself: from a level through the point, every villa's wall ran on up the hill behind it.
    float closing = -V.y - dot(shoreN.xz, V.xz) / max(shoreN.y, 0.2);
    vec3 ps = vWorld - V * (RELIEF / max(closing, 0.05));
    vec3 pe = vWorld;
    ps.y = RELIEF * clamp(closing / 0.05, 0., 1.); pe.y = 0.;` : `vec3 ps = vWorld - V * (RELIEF / max(-V.y, 0.05));
    vec3 pe = vWorld;
    ${LIGHTS[city]?.hills ? 'ps.y -= vWorld.y; pe.y = 0.;' : ''}`}
    vec3 hit = pe;
    float hitH = 0.0;
    float prevH = 0.0;
    vec3 prevP = ps;
    for (int i = 1; i <= ${CITY_GLSL[city].relief[1]}; i++) {
      vec3 q = mix(ps, pe, float(i) / ${CITY_GLSL[city].relief[1]}.0);
      float h = min(ctxHeight(ctxUv(q.xz)), RELIEF);
      if (q.y <= h) {
        // Refine between the last point above and this one.
        vec3 lo = prevP;
        vec3 hi = q;
        for (int k = 0; k < 4; k++) {
          vec3 m = 0.5 * (lo + hi);
          if (m.y <= min(ctxHeight(ctxUv(m.xz)), RELIEF)) hi = m; else lo = m;
        }
        hit = hi;
        hitH = min(ctxHeight(ctxUv(hi.xz)), RELIEF);
        prevH = min(ctxHeight(ctxUv(lo.xz)), RELIEF);
        break;
      }
      prevP = q;
    }
    vec2 huv = ctxUv(hit.xz);
    vec4 hc = textureLod(uContext, huv, 0.0) * ctxWeight(huv);
    // A wall where the ray met a building's side (the height jumped under it), a roof where it came down
    // on top, the street or a park otherwise.
    float wall = step(0.5, hitH - prevH) * step(1.0, hitH);
    float roofs = (1.0 - wall) * step(1.0, hitH) * (1.0 - hc.r);
    float closeIn = textureLod(uContext, huv, 2.0).g;
    vec3 street = palCtxStreet(closeIn);
    // Each building its own materials, chosen by where it stands (30 m cells).
    float k = hash21(floor(hit.xz / 30.0) + 0.5);
    float k2 = hash21(floor(hit.xz / 9.0) + 3.5);
    vec3 roof = palCtxRoof(k2, hitH);
    vec3 brick = palCtxWall(k, hitH);
    // Windows on the walls: a quarter of the wall, dark glass, averaged below a pixel.
    float storey = pulse(hit.y / 3.0, fwidth(hit.y / 3.0), 0.5);
    brick = mix(brick, vec3(0.035), 0.3 * storey) * mix(0.82, 1.0, smoothstep(0.0, 12.0, hit.y));
    vec3 grassC = vec3(0.11, 0.115, 0.06) * mix(0.8, 1.2, vnoise(hit.xz / 9.0));
    vec3 groundC = ${CITY_GLSL[city].country ?? 'mix(street, grassC, hc.b)'};
    landC = mix(mix(groundC, roof, roofs), brick, wall);
    landR = mix(mix(0.9, 0.85, roofs), 0.85, wall);
    // The wall's normal: down the height field's slope, level.
    vec2 texel = 1.0 / vec2(4096.0);
    float hx = min(ctxHeight(huv + vec2(texel.x, 0.0)), RELIEF) - min(ctxHeight(huv - vec2(texel.x, 0.0)), RELIEF);
    float hz = min(ctxHeight(huv + vec2(0.0, texel.y)), RELIEF) - min(ctxHeight(huv - vec2(0.0, texel.y)), RELIEF);
    vec3 wn = normalize(vec3(-hx, 0.0, -hz) + vec3(0.0, 1e-3, 0.0));
    if (dot(wn, -V) < 0.0) wn = normalize(vec3(-V.x, 0.0, -V.z));
    ctxNormal = wall > 0.5 ? wn : vec3(0.0, 1.0, 0.0);
    // Its shadow: a march toward the sun through the same height field.
    float lit = 1.0;
    ${!LIGHTS[city] ? '' : `
    // The steps lengthen, so a six-degree sun's shadows run their 300 metres; coarser heights far off.
    if (uSunDirW.y > 0.02) {
      vec2 dir = normalize(uSunDirW.xz);
      float rise = uSunDirW.y / length(uSunDirW.xz);
      vec3 start = hit + ctxNormal * 1.5;
      float d = 6.0;
      #ifdef NY_LITE
        const int SUNWARD = 8;
        const float LONGER = 1.8;
      #else
        const int SUNWARD = 11;
        const float LONGER = 1.48;
      #endif
      for (int i = 0; i < SUNWARD; i++) {
        if (start.y + rise * d > RELIEF) break;
        vec2 at = ctxUv(start.xz + dir * d);
        float a = textureLod(uContext, at, min(2.0, float(i) * 0.16)).a;
        float soft = 1.0 + d * 0.0047;
        lit = min(lit, smoothstep(-soft, soft, start.y + rise * d - min(a * a * 400.0 * ctxWeight(at), RELIEF)));
        d *= LONGER;
      }
    }`}
    if (${LIGHTS[city] ? 'false' : 'uSunDirW.y > 0.02'}) {
      vec2 dir = normalize(uSunDirW.xz);
      float rise = uSunDirW.y / length(uSunDirW.xz);
      vec3 start = hit + ctxNormal * 1.5;
      for (int i = 1; i <= 8; i++) {
        float d = 8.0 * float(i);
        float hh = min(ctxHeight(ctxUv(start.xz + dir * d)), RELIEF);
        lit = min(lit, smoothstep(-1.5, 1.5, start.y + rise * d - hh));
      }
    }
    ctxShade = lit;
    ctxRoof = roofs + wall;
    ctxHitY = hit.y;
    ctxWall = wall;
    ctxHit = hit.xz - uOrigin.xz;
    ctxAo = mix(1.0, 0.5, closeIn * (1.0 - roofs) * (1.0 - wall) * (1.0 - hc.r)) * mix(0.6, 1.0, smoothstep(0.0, 15.0, hit.y) * wall + (1.0 - wall));
    ctx = hc;
    water = hc.r * (1.0 - step(1.0, hitH));
    waterF = water;
    land = 1.0 - water;
    groundMap.g = water;
  }
  // Puddles on the paving as the rain goes on.
  float puddle = uWetness * smoothstep(0.55, 0.75, vnoise(vWorld.xz / 7.0) + 0.25 * uWetness) * (1.0 - green) * (1.0 - trees);
  landC *= mix(1.0, 0.6, uWetness * (1.0 - trees));
  landR = mix(mix(landR, 0.4, uWetness * (1.0 - trees)), 0.04, puddle);
  // Water: the harbour's own dark, silty green-grey under the reflection.
  float waveRough;
  vec3 wvn = waves(vWorld.xz, uTime, waveRough);
  ${LIGHTS[city]?'':`
  if (water>0.1) {
    vec2 small = vModel.xz*0.87+uWind*uTime*0.86;
    vec2 chop = vec2(vnoise(small),vnoise(small.yx*1.7))-0.5;
    wvn = normalize(wvn+vec3(chop.x,0.0,chop.y)*0.048);
    waveRough *= 0.71;
  }`}
  landC = mix(landC, vec3(0.62, 0.66, 0.71), 0.55 * uSnow);
  vec3 waterC = WATER_BODY * mix(0.78, 1.12, vnoise(vWorld.xz / 170.0));
  ${city !== 'london' && city !== 'paris' ? '' : `
  if (water>0.1) {
    // Diverging ripples downstream of the mid-channel launch.
    vec2 boat = vModel.xz-${city==='london'?'vec2(-1472.0,980.0)':'vec2(-2221.0,115.0)'};
    vec2 back = ${city==='london'?'vec2(0.168,-0.986)':'vec2(-0.614,0.79)'};
    float y = dot(boat,back);
    float arm = abs(abs(dot(boat,vec2(-back.y,back.x))) - 0.26*y);
    float wake = smoothstep(8.0,18.0,y)*(1.0-smoothstep(17.0,106.0,y))*(1.0-smoothstep(0.0,4.0,arm));
    waterC += vec3(0.24)*wake*grain;
    waveRough += wake*0.13;
  }`}
  ${CITY_GLSL[city].waves ?? ''}
  ${CITY_GLSL[city].marble ?? ''}
  diffuseColor.rgb = mix(landC, waterC, water);
  roughnessFactor = mix(landR, waveRough, water);
  metalnessFactor = 0.0;
  ssrRough = roughnessFactor;
  // The surface normal: waves on the water, flat elsewhere.
  vec3 nW = normalize(mix(onTop > 0.5 ? ${LIGHTS[city]?.harbour ? 'shoreN' : 'vec3(0.0, 1.0, 0.0)'} : ctxNormal, wvn, water));
  ${CITY_GLSL[city].facing ?? ''}
  normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
  ${isNear(city) ? 'nyP = onTop > 0.5 ? vWorld - uOrigin : vec3(ctxHit.x, ctxHitY' + (LIGHTS[city].hills ? ' + vWorld.y' : '') + ', ctxHit.y); nyN = mix(nW, vec3(0.0, 1.0, 0.0), water);' : ''}
  ${city === 'new-york' ? 'nyP = onTop > 0.5 ? vWorld : vec3(ctxHit.x, ctxHitY, ctxHit.y); nyN = mix(nW, vec3(0.0, 1.0, 0.0), water);' : ''}
  ${isNear(city) && !CITY_GLSL[city].banks ? `
  if (water > 0.1 && uNight>0.004) {
    vec3 ray = reflect(normalize(vWorld - cameraPosition), wvn);
    vec3 ring = ${CITY_GLSL[city].mirror}(vWorld-uOrigin, ray) * (1.0-0.83*uSsr);
    // Integrate light along the bank in the reflected direction. The
    // same pool map ties the streaks to the visible lamps even on lite.
    vec2 fwd = normalize(vWorld.xz-cameraPosition.xz);
    vec3 bankLight = vec3(0.0);
    #ifdef NY_LITE
      const int taps = 6;
    #else
      const int taps = 12;
    #endif
    for (int k=1; k<=taps; k++) {
      float d = float(k)*192.0/float(taps);
      vec2 q = vWorld.xz-uOrigin.xz + fwd*d + wvn.xz*min(260.0,2.2*d)${LIGHTS[city].columns ? '*0.12' : ''};
      bankLight = max(bankLight, pool(vec3(q.x,0.0,q.y)) * exp(-d/${LIGHTS[city].columns ? '58.0' : '106.0'}));
    }
    ${LIGHTS[city].columns ? `
    // Each lamp's reflection is a narrow column toward the lens, broken by the crests across it (photograph 006 of
    // the tower after hours): only the bright middle of its pool is a mirror image, the rest is lit paving.
    bankLight *= 1.7*bankLight/(0.3+bankLight);
    vec2 path = vec2(dot(vWorld.xz-uOrigin.xz,fwd), dot(vWorld.xz-uOrigin.xz,vec2(-fwd.y,fwd.x)));
    float crest = vnoise(vec2(path.x/4.1+uTime*0.68, path.y/3.1))*(0.45+0.75*vnoise(vec2(path.x/70.0,path.y/2.3+7.0)));` : `
    float crest = vnoise(vec2(dot(vWorld.xz-uOrigin.xz,fwd)/3.7+uTime*0.68, dot(vWorld.xz-uOrigin.xz,vec2(-fwd.y,fwd.x))/9.0));`}
    totalEmissiveRadiance += water*uNight*bankLight*(0.05+1.42*pow(crest,3.0));
    totalEmissiveRadiance += water * uNight * ring * (0.025 + 0.24*crest*crest);

  }` : ''}
  // Shoreline lights are absent from the buildings-only reflection buffer.
  // Follow the view direction to the opposite bank in the mapped water mask.
  // Ripple slopes split long warm reflections into highlights, including on lite.
  ${CITY_GLSL[city].banks ?? `
  if (water > 0.1 && uNight > 0.004) {
    vec2 forward = normalize(vWorld.xz - cameraPosition.xz);
    vec2 right = vec2(-forward.y, forward.x);
    float bank = 0.0;
    float metres = 12.0;
    for (int i = 0; i < 7; ++i) {
      vec2 uv = ctxUv(vWorld.xz + forward * metres);
      float shore = 1.0 - textureLod(uContext, uv, 1.0).r;
      bank = max(bank, shore * ctxWeight(uv) * exp(-metres / 135.0));
      metres *= 1.82;
    }
    float ripple = dot(wvn.xz, right);
    float stripe = vnoise(vec2(dot(vWorld.xz - uOrigin.xz, right) / 10.0 + ripple * 14.0, dot(vWorld.xz${isNear(city) ? ' - uOrigin.xz' : ''}, forward) / 96.0));
    float sparkle = pow(stripe, 5.0) * (0.35 + 0.65 * grain);
    vec3 lamps = palStreetLamp(vWorld.xz - uOrigin.xz);
    totalEmissiveRadiance += uNight * water * (vec3(0.002, 0.004, 0.008) + lamps * bank * (0.018 + 0.39 * sparkle));
  }`}
  ${city !== 'paris' && city !== 'london' ? '' : `
  // The silhouette of each illuminated span breaks into individual streaks.
  // Use the bridge axis in local space, including when SSR is disabled.
  if (water>0.1 && uNight>0.004) {
    vec2 q = vModel.xz - ${city==='paris'?'vec2(-2045.0,-89.0)':'vec2(-1440.0,791.0)'};
    vec2 axis = ${city==='paris'?'vec2(0.729,0.685)':'vec2(0.992,0.124)'};
    float along = dot(q,axis) + dot(wvn.xz,axis)*104.0;
    float across = dot(q,vec2(-axis.y,axis.x));
    float path = (1.0-smoothstep(${city==='paris'?'65.0,85.0':'106.0,138.0'},abs(along)))*exp(-abs(across)*0.017);
    float glint = pow(max(0.0,cos(along*0.41)),9.0)*smoothstep(0.2,0.94,grain);
    totalEmissiveRadiance += uNight*water*path*vec3(1.0,0.6,0.24)*(0.017+glint*0.87)${city === 'paris' ? '*0.3*(1.0-uSsr)' : ''};
  }`}
  ${CITY_GLSL[city].wet ?? ''}
  // After dark beyond the plinth: the street grid's lamps (as New York's, newYork.js) and lit windows on
  // the walls.
  if (onTop < 0.5 && uNight > 0.004) {
    float near = textureLod(uContext, cuv, 2.0).g * ctxWeight(cuv);
    float streets = (1.0 - ctx.g) * (1.0 - ctx.b) * land * (1.0 - ctxRoof) * smoothstep(0.15, 0.6, near);
    vec3 lamp = palStreetLamp(vWorld.xz${city === 'new-york' ? '' : ' - uOrigin.xz'}) * 0.16;
    // Windows a third of each 3 m cell, lit at the hour's share (look.js), averaged below a pixel.
    vec2 wq = vec2(dot(ctxHit, vec2(0.7071)) / 3.0, ctxHitY / 3.0);
    vec2 fq = vec2(max(fwidth(wq.x), 1e-3), max(fwidth(wq.y), 1e-3));
    float on = step(hash21(floor(wq) + 7.0), uLit * 0.5);
    float pane = pulse(wq.x + 0.25, fq.x, 0.5) * pulse(wq.y - 0.3, fq.y, 0.6);
    vec3 win = mix(vec3(1.0, 0.62, 0.2), vec3(1.0, 0.85, 0.6), hash21(floor(wq) + 3.0)) * on * pane;
    ${LIGHTS[city]?.carpet ? `
    // Windows under a pixel gather into the homes that are lit: a few bright points, not a glow over every wall.
    vec2 home = floor(ctxHit / 16.0);
    float lit = step(1.0 - 0.34 * uLit, hash21(home + 11.0));
    win = mix(win, mix(vec3(1.0, 0.6, 0.24), vec3(1.0, 0.82, 0.58), hash21(home + 5.0)) * (0.006 * uLit + 0.34 * lit), smoothstep(0.4, 1.0, max(fq.x, fq.y)));` : `
    win = mix(win, vec3(1.0, 0.7, 0.35) * uLit * 0.5 * 0.15, smoothstep(0.4, 1.0, max(fq.x, fq.y)));`}
    // Keep the medium-distance streets visible where the low view hides
    // them behind the height field. Small broken lights rather than flat bands.
    float blocks = smoothstep(0.03, 0.6, near) * land * (1.0 - ctx.b);
    float point = pow(hash21(floor(ctxHit / 4.0)), 14.0);
    float spill = blocks * (${(LIGHTS[city]?.carpet ?? 0.05).toFixed(3)} + 0.55 * point) * mix(1.0, 0.24, ctxRoof);
    totalEmissiveRadiance += uNight * uNightGain * CTX_NIGHT *
      (lamp * (0.44 * streets + spill) * uStreetGain + win * ctxWall * 1.25 * uWindowGain);
  }
  // After dark: the streets, the signs' light, the traffic and the memorial pools (newYork.js).
  // Fade the high-resolution street pattern towards the sparser outer blocks.
  // Match the two levels with a shared pool of ground light across the edge.
  vec2 margin = uHalf - abs(vModel.xz);
  float edge = min(margin.x, margin.y);
  float blend = smoothstep(0.0, 175.0, abs(edge));
  float road = (1.0 - water) * (1.0 - green) * (1.0 - ctxRoof);
  totalEmissiveRadiance += uNight * (1.0 - blend) * road * palStreetLamp(vWorld.xz - uOrigin.xz) * (0.014 + 0.035 * grain);
  float onTopSave = onTop;
  onTop *= mix(0.52, 1.0, blend);
  ${NIGHTS[city].ground.replace(/totalEmissiveRadiance \+=/g, 'totalEmissiveRadiance += uNightGain * uStreetGain *').replace(...(city === 'new-york' ? ['0.17 * (1.0 - groundMap.r)', '0.17 * (1.0 - groundMap.r) * nyLampPools(vModel.xz)'] : ['', '']))}
  onTop = onTopSave;
`

// The two spectral cities’ water after dark. Seen eight degrees above the surface, a wave's tilt away from the lens throws the
// reflection far up or down and hardly sideways (2 sigma against 2 sigma sin 8 degrees): each lit window becomes a
// long upright streak, cut into dashes by crests that lie across the view (Minnaert, "The Nature of Light and
// Colour in the Open Air", on glitter paths). Two crests a pixel, the same from frame to frame but for their drift.
// `lean`: how far each of the two crests leans on average, as a share of its swing, and how wide it swings: from high over the
// water only the facets that lean well away from the lens mirror the city's lower floors.
const WATER_STREAKS = (smear, [lean1, lean2, swing] = ['0.62', '0.5', 'clamp(uWindSpeed * 0.04, 0.07, 0.2)']) => /* glsl */ `
    vec3 R2 = R;
    if (waterF > 0.5 && uNight > 0.01) {
      vec2 fwd = normalize(vWorld.xz - cameraPosition.xz);
      vec2 side = vec2(-fwd.y, fwd.x);
      #ifdef GRID_WALLS
        vec2 at = vec2(dot(vWorld.xz, side), dot(vWorld.xz, fwd));
      #else
        vec2 at = vec2(dot(vWorld.xz-uOrigin.xz, side), dot(vWorld.xz-uOrigin.xz, fwd));
      #endif
      // Never finer than two pixels, or the far reaches of the river sparkle as the view drifts.
      float px = fwidth(at.y);
      float o1 = exp2(ceil(log2(max(1.0, px * 2.0 / ${smear ? '3.4' : '7.0'}))));
      float o2 = exp2(ceil(log2(max(1.0, px * 2.0 / ${smear ? '2.3' : '5.0'}))));
      float s1 = vnoise(vec2(at.x / (13.0 * o1), at.y / (${smear ? '3.4' : '7.0'} * o1) - uTime * 0.35 / o1));
      float s2 = vnoise(vec2(at.x / (9.0 * o2) + 31.0, at.y / (${smear ? '2.3' : '5.0'} * o2) + uTime * 0.28 / o2));
      s1 = mix(0.5, s1, 1.0 / o1);
      s2 = mix(0.5, s2, 1.0 / o2);
      float s3 = vnoise(vec2(at.x / 17.0 + 7.0, at.y / 23.0 + uTime * 0.1)) - 0.5;
      float amp = ${swing};
      vec3 n1 = normalize(vec3(fwd.x, 0.0, fwd.y) * (s1 - ${lean1}) * amp + vec3(side.x, 0.0, side.y) * s3 * 0.05 + vec3(0.0, 1.0, 0.0));
      vec3 n2 = normalize(vec3(fwd.x, 0.0, fwd.y) * (s2 - ${lean2}) * amp * 1.9 - vec3(side.x, 0.0, side.y) * s3 * 0.05 + vec3(0.0, 1.0, 0.0));
      ${smear ? `
      // The ripples too small to draw soften the patches those two crests make.
      vec3 fine = vec3(fwd.x, 0.0, fwd.y) * (xi.x + xi.y - 1.0) * ${smear[0]} + vec3(side.x, 0.0, side.y) * (xi.x - xi.y) * ${smear[1]};
      n1 = normalize(n1 + fine);
      n2 = normalize(n2 + fine);` : ''}
      #ifdef GRID_WALLS
      R = reflect(-Vv, normalize((viewMatrix * vec4(n1, 0.0)).xyz));
      #else
      R = normalize(mix(R, reflect(-Vv, normalize((viewMatrix * vec4(n1, 0.0)).xyz)), smoothstep(0.35,0.9,uNight)));
      #endif
      R2 = reflect(-Vv, normalize((viewMatrix * vec4(n2, 0.0)).xyz));
    }`

// Inside the lights: the screen-space reflection replaces the sky's where it finds something.
const groundSsr = (city) => /* glsl */ `
  #include <lights_fragment_maps>
  if (uSsr > 0.5 && (waterF > 0.01 || ssrRough < 0.5)) {
    vec3 Pv = -vViewPosition;
    vec3 Vv = normalize(vViewPosition);
    vec2 xi = vec2(hash21(gl_FragCoord.xy + uFrame * 17.31), hash21(gl_FragCoord.yx * 1.3 + uFrame * 7.77));
    float a = ssrRough * ssrRough;
    vec3 H = ggxSample(normal, a, xi);
    vec3 R = reflect(-Vv, H);
    if (dot(R, normal) <= 0.0) R = reflect(-Vv, normal);
    ${isNear(city) ? `
    // Waves smear a reflection up and down far more than sideways. One ray
    // from a resolved facet flips whole patches between the bank and the sky:
    // keep a third of its slope and spread the rest over the frames.
    if (waterF > 0.5) {
      vec3 up = (viewMatrix * vec4(0.0,1.0,0.0,0.0)).xyz;
      vec2 away = normalize(vWorld.xz - cameraPosition.xz);
      vec3 along = (viewMatrix * vec4(away.x,0.0,away.y,0.0)).xyz;
      R = reflect(-Vv, normalize(mix(up, normal, 0.3) + along * (xi.x + xi.y - 1.0) * ${LIGHTS[city].smear ? `${LIGHTS[city].smear[0]} + normalize(cross(up, along)) * (xi.x - xi.y) * ${LIGHTS[city].smear[1]}` : '0.045'}));
    }` : ''}
    ${LIGHTS[city] ? WATER_STREAKS(LIGHTS[city].smear, LIGHTS[city].streaks?.lean) : ''}
    vec4 hit = ssr(Pv, R, hash21(gl_FragCoord.xy * 0.71 + uFrame * 3.1));
    // Night highlights are narrow. Give the resolved waves a second, less
    // scattered ray so the bright windows leave broken streaks along the shore.
    radiance = mix(radiance, hit.rgb, hit.a${isNear(city) ? ` * mix(1.0, 0.46 + ${LIGHTS[city].streaks?.first ?? '0.26'} * uNight, waterF)` : ''});
    if (waterF > 0.5 && uNight > 0.01 ${LIGHTS[city]?.harbour ? '&& uSsr > 0.9' : ''}) {
      vec4 nearMirror = ssr(Pv, ${LIGHTS[city] ? 'R2' : 'reflect(-Vv, normal)'}, xi.y);
      radiance += nearMirror.rgb * nearMirror.a * uNight * ${isNear(city) ? LIGHTS[city].streaks?.second ?? '0.57' : city === 'new-york' ? '3.4' : '1.5'};
    }
  }
`

// The spectral cities' ground uses the map's own occlusion (finer than the volume) on the sky's light alone, and the light
// the sunlit walls throw down into the streets.
const GROUND_LIGHT = (city) => /* glsl */ `
  float nySeen = mix(ctxAo, mix(mix(0.16, 1.0, groundMap.r), 1.0, waterF), onTop);
  ${CITY_GLSL[city].seen ?? ''}
  vec3 nyBounced = BRDF_Lambert(material.diffuseContribution) * nyBounce(nyP, nyN) * (1.0 - waterF);
  {
    float sunVis = cloudShadow(vWorld) * mix(1.0, ctxShade, onTop < 0.5 ? 1.0 : 0.0);
    reflectedLight.directDiffuse *= sunVis;
    ${CITY_GLSL[city].glint ?? ''}
    reflectedLight.directSpecular = nyHold(reflectedLight.directSpecular * sunVis, uSpecMax);
    reflectedLight.indirectDiffuse = nyShade(reflectedLight.indirectDiffuse, BRDF_Lambert(material.diffuseContribution), nyN, nyLit * sunVis) * nySeen + nyBounced;
    reflectedLight.indirectSpecular *= mix(nySeen, 1.0, waterF);
  }
`

export function realGroundMaterial(ground, cover, context, { id, halfLength, halfWidth, offset = [0, 0, 0] }, lite = false) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0, ior: 1.333 })
  if (lite && LIGHTS[id]) m.defines = { ...m.defines, NY_LITE: '' }
  m.userData.uniforms = {
    uGround: { value: ground },
    uCover: { value: cover },
    ...(CITY_GLSL[id].wakes ? { uWakes: { value: CITY_GLSL[id].wakes } } : {}),
    uContext: { value: context.texture },
    uCtxBox: { value: new THREE.Vector4(context.box.x0, context.box.x1, context.box.z0, context.box.z1) },
    uHalf: { value: new THREE.Vector2(halfLength, halfWidth) },
    uOrigin: { value: new THREE.Vector3(...offset) },
    ...cityClock[id],
    ...realUniforms,
  }
  m.userData.beginVertex = /* glsl */ `
    vBake = vec3(1.0);
    vModel = position;
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  `
  return patch(m, {
    key: `real-ground:${id}`,
    vertex: 'varying vec3 vWorld;',
    header: groundHeader(id),
    emissive: groundApply(id),
    ao: LIGHTS[id] ? '1.0' : 'mix(1.0, mix(0.34, 1.0, groundMap.r), onTop * (1.0 - waterF))',
    post: LIGHTS[id] ? GROUND_LIGHT(id) : /* glsl */ `
      {
        float sunVis = cloudShadow(vWorld) * mix(1.0, ctxShade, onTop < 0.5 ? 1.0 : 0.0);
        reflectedLight.directDiffuse *= sunVis;
        reflectedLight.directSpecular *= sunVis;
        reflectedLight.indirectDiffuse *= ctxAo;
        reflectedLight.indirectSpecular *= mix(vec3(1.0), mix(vec3(0.6, 0.83, 0.98), vec3(1.0), uNight), waterF);
      }
    `,
    edit: (shader) => {
      if (LIGHTS[id]) {
        relight(shader, id)
        if (isNear(id)) contactShade(shader, id)
        shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${LIGHTS[id].smear ? '#define SHADOW_SPIN uFrame\n' : ''}${lightGLSL(id)}`)
      }
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', groundSsr(id))
    },
  })
}

// The country's towers (scripts/models/context.mjs: x, z, half length, half width, angle, height) as
// boxes with the attributes the buildings' material reads: occlusion low at the foot, a seed, windows;
// the top and kind as New York's solids have them (no landmarks: the plain material).
export function towerGeometry(bin, height = null) {
  const f = new Float32Array(bin)
  const n = f.length / 6
  const pos = new Float32Array(n * 8 * 3)
  const bake = new Float32Array(n * 8 * 4)
  const top = new Float32Array(n * 8 * 2)
  const kind = new Uint8Array(n * 8 * 4)
  const index = new Uint32Array(n * 30)
  const rand = (i, k) => {
    const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453
    return v - Math.floor(v)
  }
  for (let i = 0; i < n; i++) {
    const [x, z, hl, hw, a, h] = f.subarray(i * 6, i * 6 + 6)
    const ca = Math.cos(a)
    const sa = Math.sin(a)
    const seed = rand(i, 1)
    const office = rand(i, 2) < Math.min(0.85, 0.25 + h / 250)
    const k = [office ? 255 : 0, Math.floor(rand(i, 3) * 6) * 51, Math.round(rand(i, 4) * 255), Math.round(rand(i, 5) * 255)]
    for (let c = 0; c < 8; c++) {
      const u = c & 1 ? hl : -hl
      const v = c & 2 ? hw : -hw
      const y = (c & 4 ? h : height ? -Math.hypot(hl,hw) : 0) + (height?.(x,z) ?? 0)
      const o = i * 8 + c
      pos.set([x + u * ca - v * sa, y, z + u * sa + v * ca], o * 3)
      bake.set([c & 4 ? 1 : 0.35, seed, 1, 1], o * 4)
      top.set([h, 0], o * 2)
      kind.set(k, o * 4)
    }
    const b = i * 8
    // Four walls and the roof, wound outward.
    const quads = [[0, 1, 5, 4], [1, 3, 7, 5], [3, 2, 6, 7], [2, 0, 4, 6], [4, 5, 7, 6]]
    quads.forEach(([p, q, r, s2], j) => index.set([b + p, b + r, b + q, b + p, b + s2, b + r], i * 30 + j * 6))
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('bake', new THREE.BufferAttribute(bake, 4))
  g.setAttribute('top', new THREE.BufferAttribute(top, 2))
  g.setAttribute('kind', new THREE.BufferAttribute(kind, 4, true))
  g.setIndex(new THREE.BufferAttribute(index, 1))
  g.computeBoundingSphere()
  return g
}

// The ground's mesh: a square of `size` metres in the plinth's own frame (x along its axis, z across),
// to be turned like the plinth.
export function groundGeometry(size) {
  const g = new THREE.BufferGeometry()
  const h = size / 2
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-h, 0, -h, -h, 0, h, h, 0, h, h, 0, -h]), 3))
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  return g
}

export { plasterUniforms }

// The near cities' detail batches are drawn in the local frame of the detail group.
// Install the same shadow lookup before three accumulates any direct light.
export function sharedDetail(m, city, lite) {
  m.userData.shared = true
  const compile = m.onBeforeCompile
  const key = m.customProgramCacheKey()
  m.customProgramCacheKey = () => city.id + (m.userData.moves ? '-moves-' : '-') + key
  if (lite) m.defines = { ...m.defines, NY_LITE: '' }
  m.onBeforeCompile = (shader) => {
    compile(shader)
    const architecture = !!shader.uniforms.uDay
    // The lit tower itself, which its own light must not light again.
    const { surface } = m.userData
    const tower = !!shader.uniforms.uPower || !!m.userData.landmark || ['ceramic', 'vault', 'curtain'].includes(surface)
    Object.assign(shader.uniforms, realUniforms, plasterUniforms, { uOrigin: { value: new THREE.Vector3(...city.offset) } })
    shader.vertexShader = `varying vec3 vPiece;\n${m.userData.moves ? 'uniform vec3 uOrigin;\n' : ''}` + shader.vertexShader.replace('#include <project_vertex>', `
      vPiece = ${m.userData.placed ? 'transformed' : '(instanceMatrix * vec4(transformed, 1.0)).xyz'};${m.userData.moves ? `
      // A vessel is moved by its mesh, not by its instance: light it where it is.
      vPiece = mat3(modelMatrix) * vPiece + (modelMatrix[3].xyz - uOrigin);` : ''}
      #include <project_vertex>`)
    shader.fragmentShader = `
      varying vec3 vPiece;
      uniform vec3 uOrigin;
      ${architecture ? '' : 'uniform float uNight;'}
      ${SURFACE_LIGHT}
    ` + shader.fragmentShader
      .replace('uniform float uSnow, uDay;', 'uniform float uDay;')
      .replace('uniform float uSnow;', '')
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${lightGLSL(city.id)}`)
      .replace('#include <normal_fragment_begin>', `
        #include <normal_fragment_begin>
        float roof = smoothstep(0.62,0.97,inverseTransformDirection(normal,viewMatrix).y);
        float film = smoothstep(0.02,0.62,uWetness) * (1.0-uSnow);
        roughnessFactor = mix(roughnessFactor, mix(0.48,${LIGHTS[city.id].film?.piece ?? '0.15'},film), roof*(1.0-uSnow));
        diffuseColor.rgb *= mix(vec3(1.0),vec3(0.61,0.7,0.81),film);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.81,0.85,0.9), roof * min(1.0,1.35*uSnow));`)
      .replace('#include <lights_fragment_begin>', `
        nyP = vPiece;
        nyN = inverseTransformDirection(normal, viewMatrix);
        #include <lights_fragment_begin>`)
      .replace('#include <aomap_fragment>', `
        #include <aomap_fragment>
        float sunVis = cloudShadow(vPiece + uOrigin);
        reflectedLight.directDiffuse *= sunVis;
        reflectedLight.directSpecular = nyHold(reflectedLight.directSpecular * sunVis, 0.03 * uSpecMax);
        float nySeen = nySky(nyP, nyN, 1.0);
        ${m.alphaHash ? `
          // Forward scattering through a crown, strongest on the sunward edge.
          float back = max(0.0, -dot(nyN, uSunDirW));
          reflectedLight.directDiffuse += diffuseColor.rgb * uSunIll * (0.044 * back * nySeen);
        ` : ''}
        reflectedLight.indirectSpecular *= nySeen;
        vec3 nyBounced = BRDF_Lambert(material.diffuseContribution) * nyBounce(nyP, nyN);
        reflectedLight.indirectDiffuse = nyShade(reflectedLight.indirectDiffuse, BRDF_Lambert(material.diffuseContribution), nyN, nyLit * sunVis) * nySeen + nyBounced;`)
    if (architecture) shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      ${CITY_GLSL[city.id].detail(tower, surface)}`)
    relight(shader, city.id)
    contactShade(shader, city.id, tower)
  }
}

// Opaque HDR alpha is free until the aerial pass. Carry the indirect
// share of luminance there, so contact shade can never remove more
// energy than arrived indirectly. Avoid another full-size colour target.
function contactShade(shader, city, lit = false) {
  // (Tokyo's lamps are mapped in their own colours: its `light` has its own pool.)
  shader.fragmentShader = (LIGHTS[city].lamps.span ? '' : poolGLSL(LIGHTS[city].lamps)) + CITY_GLSL[city].light + shader.fragmentShader
    .replace('#include <opaque_fragment>', `
    if (uNight>0.004) {
      vec3 spill = pool(nyP) * diffuseColor.rgb * 2.3;
      #ifdef PHOTO_GROUND
        spill *= 1.0-waterF;
      #endif
      outgoingLight += uNight*spill;${LIGHTS[city].tower && !lit ? `
      vec3 fromTower = towerLight(nyP, nyN) * diffuseColor.rgb / PI;
      #ifdef PHOTO_GROUND
        fromTower *= ${LIGHTS[city].tower.water ? '1.0' : '1.0-waterF'};
      #endif
      outgoingLight += fromTower;` : ''}
    }
    #include <opaque_fragment>
    vec3 weight = vec3(0.2126, 0.7152, 0.0722);
    float indirect = dot(reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular, weight);
    gl_FragColor.a = clamp(indirect / max(1e-6, dot(outgoingLight, weight)), 0.0, 1.0);`)
}
