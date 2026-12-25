import { buildingTops } from './solids.js'
import { KIT_BEGIN, KIT_FRAG, KIT_HEADER, KIT_PLINTH, KIT_TRAFFIC, KIT_VERT } from './nightKit.js'

// Hong Kong after dark. The build writes what each solid is into its fourth byte (KINDS in scripts/models/hong-kong.mjs):
// podium, office, flats, slab of the 1960s and 70s, low building, villa. The first byte of the kind carries that to the
// shaders: above a half the building has an office's windows. A landmark (scripts/models/hong-kong-landmarks.mjs) writes its
// number and part instead, which reach the shaders as vLandmark and vFlags.
export const CLASS = [204, 255, 0, 26, 51, 77]
// The square of ground whose lamps are mapped as light in the photographic view (model metres, its north-west corner).
export const LAMPS = { x: -1760, z: -330, span: 2816 }

export function classifyHongKong({ seed, code }) {
  if (code <= 150) return { flags: ((150 - code) >> 2) + 32 * ((150 - code) & 3), kind: [255, (seed * 31) % 251, (seed * 43) % 251, (seed * 97) % 251] }
  const what = Math.min(5, Math.max(0, Math.round((255 - code) / 16)))
  return { flags: 0, kind: [CLASS[what], (seed * 31) % 251, (seed * 43) % 251, (seed * 97) % 251] }
}
export const hongKongTops = (geometry, matrix) => buildingTops(geometry, matrix, classifyHongKong, { lightsAbove: 150 })

const f = (v) => v.toFixed(1)
// White lamps along the new roads and the harbour, sodium in the older streets.
export const STREET = /* glsl */ `
  vec3 hkStreet(vec2 p) {
    float k = hash21(floor(p/130.));
    return k<0.45 ? mix(vec3(1.,0.55,0.22),vec3(1.,0.66,0.35),k*2.2) : mix(vec3(1.,0.84,0.62),vec3(0.9,0.95,1.),(k-0.45)*1.8);
  }
`

// The Charter on External Lighting (Environment and Ecology Bureau): those who sign switch their decorative lights off at ten,
// at eleven or at midnight, until seven. Which tower signed for which hour is not in any open data I found, so the landmarks
// keep the latest of the three and the rest are dealt out by chance, one in five keeping its lights on; each goes within a few
// minutes of the hour. (info.gov.hk, 11 January 2016 and 28 October 2022.)
export const CHARTER = { hours: [22, 23, 24], until: 7, shares: [0.28, 0.54, 0.8] }
export const CURFEW = /* glsl */ `
  float hkCurfew(float k,float own) {
    float hour = uHour<${f(CHARTER.until)} ? uHour+24. : uHour;
    float off = k<${CHARTER.shares[0]} ? ${f(CHARTER.hours[0])} : k<${CHARTER.shares[1]} ? ${f(CHARTER.hours[1])} : k<${CHARTER.shares[2]} ? ${f(CHARTER.hours[2])} : 99.;
    return 1.-smoothstep(0.,0.06,hour-off-0.12*own);
  }
`

// The landmarks' shared geometry (hong-kong-landmarks.mjs has the numbers): where a point stands on the Bank of China's bracing.
// A line's share of a pixel is worked out exactly, so it stays straight and steady when it is thinner than one.
const MARKS = /* glsl */ `
  float hkLine(float d,float w,float px) { return clamp((0.5*(w+px)-abs(d))/px,0.,min(1.,w/px)); }
  vec2 hkBocAt(vec2 xz) { vec2 q = xz-vec2(-405.5,965.2); return vec2(dot(q,vec2(0.9685,0.249)),dot(q,vec2(0.249,-0.9685))); }
  float hkBraces(vec3 p,vec3 n) {
    vec2 l = hkBocAt(p.xz), r = abs(l);
    float px = max(0.05,0.62*length(vec2(length(dFdx(p)),length(dFdy(p)))));
    const float S = 27.1;
    float rim = S-max(r.x,r.y), diag = 0.7071*(r.x-r.y);
    if(abs(n.y)>0.2) return max(hkLine(rim-0.6,1.9,px),hkLine(diag,1.9,px));
    float f = fract((p.y-23.)/52.);
    vec2 m = abs(vec2(dot(n.xz,vec2(0.9685,0.249)),dot(n.xz,vec2(0.249,-0.9685))));
    if(max(m.x,m.y)>0.9) { // an outer wall: a cross in every 52 m
      float u = (m.y>m.x ? l.x : l.y)/(2.*S)+0.5;
      return max(max(hkLine((u-f)*38.3,1.75,px),hkLine((u-1.+f)*38.3,1.75,px)),max(hkLine(u*2.*S-0.7,2.1,px),hkLine((1.-u)*2.*S-0.7,2.1,px)));
    }
    float u = length(l)/(S*1.4142); // a wall along a diagonal: half of one
    return max(hkLine((u-abs(2.*f-1.))*21.4,1.75,px),max(hkLine(u*38.3-0.5,2.1,px),hkLine((1.-u)*38.3-0.7,2.1,px)));
  }
  // Which way along a wall, and how far.
  vec2 hkWall(vec3 p,vec3 n) { vec2 t = normalize(vec2(-n.z,n.x)+1e-6); return vec2(dot(p.xz,t),p.y); }
`
// After dark. Few towers wear coloured light, and it is slow or still; the colours are illustrative. No sign or show is drawn.
// `decor` is the light that is there to be looked at, which goes out at the charter's hour.
const MARKS_NIGHT = /* glsl */ `
  float hkRows(float y,float step,float w) { float px = max(fwidth(y),0.05); return hkLine((fract(y/step)-0.5)*step,w,px); }
  vec3 hkMarksNight(vec3 p,vec3 n) {
    int L = vLandmark, part = vFlags;
    float decor = 0.76*hkCurfew(0.7,fract(float(L)*0.618));
    bool wall = abs(n.y)<0.45;
    vec2 q = hkWall(p,n);
    if(L==1) { // Bank of China: its frame drawn in white
      vec3 lines = vec3(0.72,0.82,1.)*(part==0 ? hkBraces(p,n)*0.62*decor : 0.);
      return lines+(wall && part==0 ? kitWindows(n,vBake.y,0.2*uLit)*0.8 : vec3(0.));
    }
    if(L==2) return wall ? kitWindows(n,vBake.y,0.5*uLit)*vec3(1.,0.9,0.7) : vec3(0.);
    if(L==14) { // white steel: the IFC's crowns washed from below, the masts and needles lit
      if(part==1) return vec3(1.,0.88,0.58)*(0.3+1.9*smoothstep(0.,1.,(p.y-vTop+18.)/18.))*1.05*decor;
      return (p.xz.x<-1000. ? vec3(0.42,0.72,1.) : vec3(0.8,0.88,1.))*0.55*decor;
    }
    if(L==3) { // HSBC: the floors behind the trusses,
      vec3 w = wall ? kitWindows(n,vBake.y,1.05*uLit) : vec3(0.);
      // and a red wash on the storeys behind them.
      float deep = hkBandLine(p.y-57.,3.6)+hkBandLine(p.y-92.,3.6)+hkBandLine(p.y-124.,3.6)+hkBandLine(p.y-151.,3.2);
      return w*vec3(1.05,1.,0.95)*(1.-0.8*deep)+(wall ? vec3(1.,0.09,0.1)*deep*0.8*decor : vec3(0.));
    }
    if(L==15) return part==0 ? vec3(0.9,0.94,1.)*0.11*decor : vec3(0.);
    if(L==4) { // the Convention Centre, lit from inside
      if(!wall) return vec3(0.);
      float mullion = 1.-0.55*hkRows(p.y,4.2,0.9)-0.35*hkRows(q.x,6.,0.8);
      float floors = 0.55+0.6*hash21(vec2(floor(q.x/12.),floor(p.y/4.2)));
      vec3 warm = part==0 ? vec3(1.,0.68,0.28)*(p.y>16. ? 1.5 : 0.8) : vec3(1.,0.74,0.4)*(part==1 ? 0.42 : 0.1);
      return warm*mullion*floors*(0.1+decor);
    }
    if(L==16) return n.y<-0.1 ? vec3(1.,0.72,0.36)*0.4*decor : vec3(0.);
    if(L==5) { // Central Plaza: gold bars climbing the middle of each face, and a lit lantern
      vec2 c = p.xz-vec2(831.,878.);
      vec2 t = normalize(vec2(-n.z,n.x)+1e-6);
      float u = dot(c,t);
      if(part==1) return vec3(1.,0.8,0.5)*(0.12+0.8*hkRows(p.y,7.5,1.6))*decor;
      if(!wall || part==2) return vec3(0.);
      float bars = hkRows(u+2.2,4.4,1.5)*step(abs(u),11.)*smoothstep(150.,156.,p.y)*(1.-smoothstep(246.-abs(u)*2.2,248.-abs(u)*2.2,p.y));
      return vec3(1.,0.7,0.2)*bars*1.15*decor+kitWindows(n,vBake.y,0.5*uLit)*0.8*(1.-bars);
    }
    if(L==6) { // The Center: tiers of blue light that breathe slowly up its corners
      if(!wall || part==1) return vec3(0.);
      vec2 c = p.xz-vec2(-1109.6,374.4);
      float corner = smoothstep(19.,27.,length(c));
      float wave = 0.72+0.28*sin(p.y*0.035-uTime*0.16);
      vec3 tint = mix(vec3(0.1,0.4,1.),vec3(0.3,0.9,1.),smoothstep(60.,280.,p.y));
      return tint*hkRows(p.y,11.7,1.9)*corner*wave*1.15*decor+kitWindows(n,vBake.y,0.35*uLit)*0.7;
    }
    if(L==7) { // Cheung Kong Center: a point of light at every crossing of its steel grid
      if(!wall) return vec3(0.);
      vec2 g = vec2(q.x/7.2,p.y/11.4), px = max(fwidth(g),vec2(1e-3));
      vec2 d = abs(fract(g)-0.5)*vec2(7.2,11.4);
      float dotted = mix(smoothstep(1.5,0.5,length(d)),0.034,smoothstep(0.25,0.6,max(px.x,px.y)));
      return vec3(0.86,0.92,1.)*dotted*1.25*decor+kitWindows(n,vBake.y,0.55*uLit)*0.62;
    }
    if(L==8) { // Jardine House, floodlit: white panels, dark portholes
      vec3 flood = vec3(0.9,1.,0.88)*(0.44+0.3*smoothstep(170.,20.,p.y))*decor;
      if(part!=0 || !wall) return flood*0.7;
      vec2 g = vec2(q.x/3.65,p.y/3.6), px = max(fwidth(g)*vec2(3.65,3.6),vec2(1e-3));
      float w = max(px.x,px.y);
      float hole = mix(clamp((0.98-length((fract(g)-0.5)*vec2(3.65,3.6)))/w+0.5,0.,1.),0.23,smoothstep(1.5,3.2,w));
      return flood*(1.-0.9*hole)+kitWindows(n,vBake.y,0.4*uLit)*0.5;
    }
    if(L==9) { // the government's door: its frame picked out
      decor = 0.76*hkCurfew(0.,0.3); // (the Government's own go at ten)
      vec2 d = p.xz-vec2(-14.,812.);
      float a = dot(d,vec2(0.963,0.269));
      bool inside_ = (n.y<-0.5) || (abs(dot(n.xz,vec2(0.963,0.269)))>0.9 && a>-27. && a<25.);
      return (inside_ ? vec3(1.,0.88,0.7)*0.2*decor : vec3(0.))+(wall ? kitWindows(n,vBake.y,0.4*uLit)*0.7 : vec3(0.));
    }
    if(L==10) return wall ? kitWindows(n,vBake.y,0.6*uLit)*0.8 : vec3(0.);
    if(L==11) return part==1 ? vec3(1.,0.76,0.45)*(wall && p.y>200. && p.y<209. ? 0.8 : 0.03)*decor : (wall ? kitWindows(n,vBake.y,0.55*uLit)*0.8 : vec3(0.));
    if(L==12) return wall ? kitWindows(n,vBake.y,0.6*uLit)*vec3(1.,0.9,0.76)*0.8 : vec3(0.);
    if(L==13) return wall ? kitWindows(n,vBake.y,0.5*uLit)*vec3(1.,0.82,0.55)*0.9 : vec3(0.);
    if(L==17) return vec3(0.);
    if(L==18) return wall ? vec3(1.,0.78,0.48)*0.5*hkRows(q.x,5.2,3.2)*smoothstep(2.,3.,p.y)*(1.-smoothstep(6.8,7.4,p.y))*mix(1.,0.5,uLate) : vec3(0.);
    if(L==19) return (part==1 ? vec3(1.,0.9,0.85)*0.5 : mix(vec3(1.,0.16,0.4),vec3(0.62,0.3,1.),0.5+0.5*sin(uTime*0.07))*0.95)*decor;
    if(L==22) { // the insurers' tower: one still wash of colour down its edges
      if(!wall) return vec3(0.);
      vec2 c = abs(p.xz-vec2(-378.5,740.));
      return mix(vec3(0.95,0.22,0.55),vec3(0.2,0.55,1.),smoothstep(20.,165.,p.y))*(0.11+0.2*hkRows(p.y,4.1,1.7))*smoothstep(4.,17.,max(c.x,c.y))*decor+kitWindows(n,vBake.y,0.55*uLit)*0.7;
    }
    return wall ? kitWindows(n,vBake.y,0.55*uLit)*0.8 : vec3(0.);
  }
`

const FRAG = /* glsl */ `
  ${KIT_HEADER}
  #define WIN_W 2.7
  #define WIN_H 3.1
  #define OFFICE_LO vec2(0.06,0.16)
  #define HOME_LO vec2(0.2,0.24)
  #define RUN 5.0
  // Offices are mostly a warm white, with a cooler third; homes are warm bulbs, white tubes and a greenish few.
  vec3 officeLamp(float k) {return k<0.62 ? mix(vec3(1.,0.7,0.36),vec3(1.,0.88,0.66),k*1.6) : mix(vec3(0.96,0.97,0.92),vec3(0.7,0.88,1.),(k-0.62)*2.6);}
  vec3 homeLamp(float k,float cool) {
    return k<0.42 ? mix(vec3(1.,0.56,0.24),vec3(1.,0.76,0.48),k*2.4) : k<0.86 ? mix(vec3(1.,0.93,0.8),vec3(0.86,0.95,1.),(k-0.42)*2.2) : vec3(0.78,1.,0.86);
  }
  ${KIT_TRAFFIC}
  ${KIT_FRAG}
  ${STREET}
  float hkUp(vec3 p) {
    #ifdef PHOTO_BUILDING
      return nyUp(p);
    #else
      return p.y-4.;
    #endif
  }
  float hkBandLine(float d,float w) { float px = max(fwidth(d),0.05); return clamp((0.5*(w+px)-abs(d))/px,0.,min(1.,w/px)); }
  ${CURFEW}
  #ifndef CITY_PLAIN
    ${MARKS}
    ${MARKS_NIGHT}
  #endif
  vec3 hongKongNight(vec3 n) {
    #ifndef CITY_PLAIN
      if(vLandmark>0) return uNight<0.004 ? vec3(0.) : uNight*hkMarksNight(vModel-uOrigin,n);
    #endif
    if(uNight<0.004 || vBake.z<0.75 || abs(n.y)>0.45) return vec3(0.);
    vec3 p = vModel-uOrigin;
    float up = hkUp(p), office = step(0.5,vKind.x);
    bool podium = vKind.x>0.7 && vKind.x<0.9;
    vec2 along = normalize(vec2(-n.z,n.x));
    float u = dot(p.xz,along);
    if(podium) {
      // Shopping floors: glass bays lit storey by storey, brightest at the street, a few of them coloured.
      vec2 g = vec2(u/6.4,up/4.7), px = max(fwidth(g),vec2(1e-3));
      vec2 id = floor(g);
      float h = hash21(id+vBake.y*71.);
      float open_ = mix(1.,0.34,uLate);
      float on = step(h,(id.y<1. ? 0.9 : 0.62)*open_);
      vec3 lamp = fract(h*17.)<0.66 ? mix(vec3(1.,0.72,0.4),vec3(1.,0.9,0.7),fract(h*41.)) : fract(h*17.)<0.93 ? vec3(0.86,0.95,1.) : fract(h*29.)<0.5 ? vec3(1.,0.24,0.34) : vec3(0.2,0.72,1.);
      vec2 f = abs(fract(g)-0.5);
      float pane = mix(smoothstep(0.47,0.42,f.x)*smoothstep(0.42,0.34,f.y),0.6,smoothstep(0.4,1.,max(px.x,px.y)));
      return uNight*lamp*on*pane*(id.y<1. ? 1.9 : 0.95)*(0.6+0.6*fract(h*53.))*smoothstep(0.3,0.9,up);
    }
    float busy = mix(0.66,1.12,office)*mix(0.45,1.45,vKind.z)*uLit;
    vec3 windows = up<5. ? vec3(0.) : kitWindows(n,vBake.y,busy);
    vec3 shops = kitShops(vec3(p.x,up,p.z),n,vBake.y,0.55,vec3(1.,0.86,0.66));
    // One tall office in four wears a line of light round its top; the colours are illustrative, and no sign is drawn.
    vec3 crown = vec3(0.);
    if(office>0.5 && vTop>95. && vKind.w>0.74) {
      float c = fract(vBake.y*91.7), on = hkCurfew(fract(vBake.y*37.3),fract(vBake.y*53.9));
      vec3 hue = c<0.3 ? vec3(1.,0.9,0.74) : c<0.46 ? vec3(0.72,0.87,1.) : c<0.6 ? vec3(0.12,0.36,1.) : c<0.76 ? vec3(1.,0.12,0.12) : c<0.88 ? vec3(0.08,0.9,0.6) : vec3(0.95,0.16,0.7);
      float band = hkBandLine(p.y-vTop+2.2,2.6)+(c>0.46 ? hkBandLine(p.y-vTop+8.4,0.9) : 0.);
      // Its floodlights stand on the roof's edge and shine down the wall.
      crown = hue*(band*1.2+(c>0.46 ? 0.36 : 0.2)*exp((p.y-vTop)/24.))*on;
      windows *= 1.-min(1.,band);
    }
    return uNight*(windows*1.35+shops*1.8+crown);
  }
`

const PLINTH = /* glsl */ `
  ${KIT_HEADER}
  varying vec3 vWorld;
  ${KIT_TRAFFIC}
  ${KIT_PLINTH}
  ${STREET}
  vec3 hongKongGround(vec2 q,float open) {
    float road = smoothstep(0.2,0.6,texture2D(uGround,(q+uHalf)/(2.*uHalf)).b);
    vec2 cell = floor(q/30.);
    vec2 off = fract(q/30.)-0.35-0.3*vec2(hash21(cell+3.7),hash21(cell+9.2));
    float pool = exp(-dot(off,off)*30.);
    vec3 quay = kitQuayLamps(q,vec3(0.32,0.25,0.16))*smoothstep(0.34,0.72,hash21(floor(q/18.)));
    #ifdef PHOTO_GROUND
      // Where the lamps are points and their light is mapped (waterfront.js in real/) none is painted.
      vec2 d = abs(q-vec2(${f(LAMPS.x + LAMPS.span / 2)},${f(LAMPS.z + LAMPS.span / 2)}))-${f(LAMPS.span / 2)};
      float mapped = 1.-smoothstep(-130.,-40.,max(d.x,d.y));
      return (kitStreets(q,open,hkStreet(q))*0.8+quay+road*hkStreet(q)*(0.02+0.22*pool))*(1.-mapped);
    #else
      return kitStreets(q,open,hkStreet(q))*0.8 + road*hkStreet(q)*(0.012+0.2*pool) + quay;
    #endif
  }
`

export const HONG_KONG_NIGHT = {
  plain: 'CITY_PLAIN',
  vert: KIT_VERT,
  begin: KIT_BEGIN,
  frag: FRAG,
  night: 'hongKongNight(nWorld)',
  street: '(vModel.y < 160.0 ? hkStreet(vModel.xz - uOrigin.xz) : vec3(0.0))',
  plinth: PLINTH,
  ground: 'if (uNight > 0.004) totalEmissiveRadiance += uNight * onTop * (1.0 - water) * hongKongGround(vModel.xz, groundMap.r);',
}
