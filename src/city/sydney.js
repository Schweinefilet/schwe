import { buildingTops } from './solids.js'
import { KIT_HEADER, KIT_FRAG, KIT_TRAFFIC, KIT_PLINTH } from './nightKit.js'

// East and south in metres from Bennelong Point.
export function classifySydney({ x, z, y, seed, lit }) {
  const rocks = x < -470 && x > -1040 && z > -240 && z < 490 && y < 25
  const cbd = z > 370 && x > -1500 && x < -180
  const office = lit > 0.75 && (seed * 97) % 251 < (cbd ? 186 : y > 58 ? 112 : 24)
  return { flags: rocks ? 1 : 0, kind: [office ? 255 : 0, office ? (seed * 31) % 251 : 0, (seed * 43) % 251, seed] }
}
export const sydneyTops = (geometry, matrix) => buildingTops(geometry, matrix, classifySydney, { lightsAbove: 120 })

const STREET = /* glsl */ `
  vec3 quayStreet(vec2 p) {
    return mix(vec3(1.,0.56,0.23),vec3(1.,0.82,0.58),hash21(floor(p/135.)));
  }
`
export const SYDNEY_FRAG = /* glsl */ `
  ${KIT_HEADER}
  #define WIN_W 2.5
  #define WIN_H 3.65
  #define OFFICE_LO vec2(0.07,0.13)
  #define HOME_LO vec2(0.18,0.22)
  #define RUN 6.0
  vec3 officeLamp(float k) {return mix(vec3(1.,0.8,0.53),vec3(0.61,0.82,1.),k);}
  vec3 homeLamp(float k,float cool) {return mix(vec3(1.,0.5,0.18),vec3(1.,0.91,0.79),k*k);}
  ${KIT_TRAFFIC}
  ${KIT_FRAG}
  ${STREET}
  vec3 sydneyNight(vec3 n) {
    if(uNight<0.004 || vBake.z<0.75 || abs(n.y)>0.4) return vec3(0.);
    vec3 p = vModel-uOrigin;
    float busy = mix(0.46,1.12,vKind.x)*mix(0.38,1.5,vKind.z)*uLit;
    vec3 windows = p.y<3.5 ? vec3(0.) : kitWindows(n,vBake.y,busy);
    vec3 street = kitShops(p,n,vBake.y,0.12+0.48*vKind.x,vec3(1.,0.79,0.51));
    return uNight*(windows*1.34+street);
  }
`
export const SYDNEY_PLINTH = /* glsl */ `
  ${KIT_HEADER}
  varying vec3 vWorld;
  ${KIT_TRAFFIC}
  ${KIT_PLINTH}
  ${STREET}
  vec3 sydneyGround(vec2 q,float open) {
    float road = smoothstep(0.2,0.6,texture2D(uGround,(q+uHalf)/(2.*uHalf)).b);
    // Pools under the lamps along the mapped roads, 30 m apart, and dark between them.
    vec2 cell = floor(q/30.);
    vec2 off = fract(q/30.)-0.35-0.3*vec2(hash21(cell+3.7),hash21(cell+9.2));
    float pool = exp(-dot(off,off)*30.);
    #ifdef PHOTO_GROUND
      vec3 quay = kitQuayLamps(q,vec3(0.3,0.175,0.08))*smoothstep(0.34,0.72,hash21(floor(q/18.)));
      // Near the lens the lamps' light is thrown on whatever stands by them (pool, real/sydney.js): only the bulbs are drawn.
      vec2 d = abs(q-vec2(-152.,78.));
      float mapped = 1.-smoothstep(1280.,1370.,max(d.x,d.y));
      return (kitStreets(q,open,quayStreet(q))*0.8+quay)*mix(1.,0.45,mapped) + road*quayStreet(q)*(0.012+0.2*pool)*(1.-mapped);
    #else
    return kitStreets(q,open,quayStreet(q))*0.8 + road*quayStreet(q)*(0.012+0.2*pool)
      + kitQuayLamps(q,vec3(0.3,0.175,0.08))*smoothstep(0.34,0.72,hash21(floor(q/18.)));
    #endif
  }
`
