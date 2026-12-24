import { buildingTops } from './solids.js'
import { KIT_FRAG, KIT_HEADER, KIT_PLINTH, KIT_TRAFFIC } from './nightKit.js'

const wardOffice = (x, y, z) =>
  (Math.hypot(x + 139, z + 77) < 28 && y > 40) || (Math.hypot(x + 128, z + 43) < 16 && y > 80)

// Peaks in metres east and south of the plinth centre. Reserve the upper bits for roads.
export function classifyTokyo({ x, z, y, seed, lit, axis, cx, cz }) {
  const near = (a, b, r) => Math.hypot(x - a, z - b) < r
  if (lit < 0.25) {
    const road = near(-368, -12, 22) || near(-506, 191, 22)
    if (!road) return { flags: 0, kind: [0, 0, 0, 0] }
    const q = Math.round((axis * 255) / Math.PI)
    const a = (q * Math.PI) / 255
    const cross = Math.cos(a) * cz - Math.sin(a) * cx
    return { flags: 32, kind: [q, 255, Math.round((cross / 64 - Math.floor(cross / 64)) * 255), 0] }
  }
  let flags = 0
  if (near(698, -5, 14) && y > 280) flags = 1
  if (near(-207, -13, 14) && y > 90) flags = 2
  if (near(-242, 19, 12) && y > 40) flags = 3
  if (near(-185, 50, 14) && y > 90) flags = 4
  if (wardOffice(x, y, z)) flags = 5
  const commercial = near(-440, -140, 280) || near(700, 0, 320)
  const office = flags === 2 || flags === 5 || (flags !== 4 && (seed * 97) % 251 < (commercial ? 136 : y > 55 ? 95 : 36))
  return {
    flags,
    kind: [office ? 255 : 0, office ? (seed * 61) % 251 : seed % 4 === 0 ? 255 : 0, (seed * 23) % 251, (seed * 47) % 251],
  }
}
export function tokyoTops(geometry, matrix) {
  const result = buildingTops(geometry, matrix, classifyTokyo, { axes: true, lightsAbove: 60 })
  // Both modes replace these two solids. Only the round tower in sumida.js needs a roof light.
  const peaks = result.peaks.filter(({ x, y, z }) => !wardOffice(x, y, z))
  if (peaks.length !== result.peaks.length) peaks.push({ x: -156, y: 84.75, z: -77 })
  return { ...result, peaks }
}

// Skytree after dark, for the workshop's pieces (architecture.js). The official schemes: Iki, a pale blue
// shaft behind white steel; Miyabi, violet steel with gold; Nobori, vermilion with white. The fixtures stand
// at the foot and on top of both decks and shine upward, so each tier starts bright and fades as it climbs.
// The scheme turns with the local evening and dims after midnight: illustrative, no calendar is read.
const SCHEMES = [
  { hue: [0.05, 0.42, 1.75], trim: [0.66, 0.92, 1.3], share: 0.42 },
  { hue: [0.6, 0.12, 1.62], trim: [1.35, 0.82, 0.3], share: 0.3 },
  { hue: [1.9, 0.34, 0.045], trim: [1.5, 0.98, 0.66], share: 0.2 },
]
const glsl = (v) => `vec3(${v.join(', ')})`
const byNight = (f) => `k < 1.0 ? ${f(SCHEMES[0])} : k < 2.0 ? ${f(SCHEMES[1])} : ${f(SCHEMES[2])}`
export const DIMMED = 0.055 // after midnight
// The same schedule as a source of light on the city: its colour, at equal brightness each night, and its strength.
export function skytreeGlow(day, hour) {
  const { hue, trim, share } = SCHEMES[((day % 3) + 3) % 3]
  const c = hue.map((v, i) => 0.6 * v + 0.4 * (v + (trim[i] - v) * share))
  const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
  // (Blue and violet paint look, and measure, darker for the same lamps: go half of the way to equal.)
  return { tint: c.map((v) => v / Math.sqrt(y)), power: hour < 12 ? DIMMED : 1 }
}
export const SKYTREE_LIGHT = /* glsl */ `
  // core: 1 the shaft inside the lattice, 0 the lattice. h: metres up. up: the face's normal.
  vec3 towerLight(float gain, float core, float h, float up) {
    float k = mod(uDay, 3.0);
    vec3 hue = ${byNight((n) => glsl(n.hue))};
    vec3 trim = ${byNight((n) => glsl(n.trim))};
    float flood = 0.2 + 1.5 * exp(-h / 105.0);
    // The first deck's underside has its own lamps.
    flood += 0.9 * smoothstep(290.0, 336.0, h);
    if (h > 357.0) flood = 0.3 + 2.0 * exp(-(h - 357.0) / 34.0);
    if (h > 457.0) flood = 0.34 + 2.0 * exp(-(h - 457.0) / 30.0);
    if (h > 500.0) flood += 0.7 * smoothstep(500.0, 525.0, h);
    float face = 0.5 + 0.8 * clamp(0.45 - up, 0.0, 1.0);
    return mix(mix(hue, trim, ${byNight((n) => n.share)}) * 0.42, mix(hue, trim, 0.12) * 2.6, core) * 1.25 * gain * flood * face;
  }
`

const STREET = /* glsl */ `
  vec3 tkStreet(vec2 q) {
    float block = hash21(floor(q/160.0));
    return mix(vec3(1.,0.62,0.28),vec3(0.75,0.88,1.),0.26+0.63*block);
  }
`

export const TOKYO_FRAG = /* glsl */ `
  ${KIT_HEADER}
  #define WIN_W 2.8
  #define WIN_H 3.2
  #define OFFICE_LO vec2(0.065,0.14)
  #define HOME_LO vec2(0.16,0.21)
  #define RUN 4.0
  vec3 officeLamp(float k) { return mix(vec3(1.,0.82,0.56),vec3(0.64,0.86,1.),k); }
  vec3 homeLamp(float w,float cool) {
    return mix(vec3(1.,0.54,0.19),vec3(0.87,0.93,1.),mix(w*w,0.94,cool));
  }
  ${KIT_TRAFFIC}
  ${KIT_FRAG}
  ${STREET}
  vec3 tokyoNight(vec3 n) {
    if (uNight<0.004) return vec3(0.);
    vec3 p = vModel-uOrigin;
    // The decks' lamps and cars are real pieces (sumida.js, cityLights.js).
    if ((vFlags & 1)!=0) return vec3(0.);
    if (vLandmark==1) return vec3(0.19,0.65,1.)*uNight;
    if (vBake.z<0.75 || abs(n.y)>0.38) return vec3(0.);
    float activity = uLit * mix(0.34,1.75,vKind.z) * mix(1.,1.24-uLate,vKind.x);
    vec3 windows = p.y<3.5 ? vec3(0.) : kitWindows(n,vBake.y,activity);
    vec3 shop = kitShops(p,n,vBake.y,0.24+0.27*vKind.x,vec3(1.,0.86,0.63));
    if(vLandmark==2) {
      // Amber glass tints the rooms behind it; the wall itself catches a little of the plaza's light.
      float foot = exp(-p.y/26.);
      return (1.5*windows*vec3(1.,0.74,0.4)+vec3(0.05,0.028,0.007)*(0.35+1.6*foot))*uNight;
    }
    return (1.52*windows+shop)*uNight;
  }
`
export const TOKYO_PLINTH = /* glsl */ `
  ${KIT_HEADER}
  varying vec3 vWorld;
  ${KIT_TRAFFIC}
  ${KIT_PLINTH}
  ${STREET}
  vec3 tokyoGround(vec2 q,float open) {
    // The mapped avenues (the ground map's blue) carry most of the light a city shows from the air.
    #ifdef PHOTO_GROUND
      // The lamps that are drawn light their own streets (cityLight.js); this is only their glow scattered along the walls.
      return vec3(0.);
    #endif
    float avenue = smoothstep(0.16,0.5,texture2D(uGround,(q+uHalf)/(2.*uHalf)).b);
    vec3 carriage = mix(vec3(1.,0.6,0.27),vec3(0.95,0.86,0.72),smoothstep(0.35,0.65,hash21(floor(q/520.))));
    return kitStreets(q,open,tkStreet(q))+avenue*carriage*(0.05+0.2*hash21(floor(q/7.))*hash21(floor(q/31.)))+kitQuayLamps(q,vec3(0.6,0.52,0.36));
  }
`
