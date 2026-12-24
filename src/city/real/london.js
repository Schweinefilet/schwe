import * as THREE from 'three'

// The photoreal London's own materials (materials.js draws them; docs/london/rendering-research.md, sections
// 6 to 10 and 13). A city of brick: Victorian terraces of London stock brick (yellow-grey, darkened by soot)
// and red brick under grey Welsh slate, with white stucco in the west and Portland stone for the public
// buildings and the City's older offices; post-war estates in concrete; the City's towers and the Shard in
// glass; Westminster in honey-coloured limestone under cast-iron roofs, St Paul's dome in lead. All
// procedural on the model's massing.
//
// Albedos (linear) are read off the reference photographs (docs/london/reference.md, 01, 02, 08) and kept in
// the ranges of measured materials (Lagarde and de Rousiers, "Moving Frostbite to Physically Based Rendering
// 3.0", 2014, the albedo chart). Patterns finer than a pixel are box-filtered (pulse(), Apodaca and Gritz
// 1999). Portland stone weathers the other way from Paris's limestone: white where rain washes it, black
// where it is sheltered (Historic England, "Practical Building Conservation: Stone", 2012, on soiling), so
// its darkening goes on north faces and under each cornice, not in streaks.

// Needs, before it: REAL_COMMON and the buildings' FACADE (materials.js: Mat, glassOf, mixMat, pulse,
// vnoise) and the city's night (src/city/london.js: vLandmark, KIT_FRAG).
export const LONDON_FACADE = /* glsl */ `
  const vec3 STOCK = vec3(0.29, 0.24, 0.165);   // London stock brick, a century of soot on it
  const vec3 STOCK_CLEAN = vec3(0.4, 0.33, 0.22);
  const vec3 RED_BRICK = vec3(0.23, 0.108, 0.074);
  const vec3 STUCCO = vec3(0.6, 0.58, 0.53);    // painted stucco, Belgravia and Pimlico
  const vec3 PORTLAND = vec3(0.6, 0.58, 0.52);  // Portland stone, rain-washed
  const vec3 ANSTON = vec3(0.5, 0.42, 0.3);     // Westminster's magnesian limestone
  const vec3 RAGSTONE = vec3(0.38, 0.36, 0.31); // the Tower of London's Kentish rag
  const vec3 CONCRETE = vec3(0.33, 0.32, 0.3);
  const vec3 SLATE = vec3(0.065, 0.07, 0.082);  // Welsh slate
  const vec3 LEAD = vec3(0.12, 0.125, 0.13);
  const vec3 IRON_ROOF = vec3(0.1, 0.11, 0.12); // the Palace of Westminster's cast-iron tiles
  const vec3 SASH = vec3(0.03, 0.032, 0.036);
  const vec3 GILT = vec3(1.0, 0.77, 0.34);

  // The City's towers and the Shard: a curtain wall of vision glass, spandrels at each floor, mullions every
  // 1.5 m (as New York's), its tint by building; low-iron glass on the Shard's spire.
  Mat ldGlass(vec3 p, float u, float fu, float fy, float r2, float r3, float r4) {
    vec3 tint = r2 < 0.35 ? vec3(0.026, 0.04, 0.042) : r2 < 0.65 ? vec3(0.034, 0.037, 0.041) : r2 < 0.85 ? vec3(0.024, 0.032, 0.048) : vec3(0.045, 0.05, 0.055);
    // The front of a pane reflects every colour alike. Keep a trace of the body
    // tint: a teal one turned the low sun's glints olive.
    tint = mix(vec3(dot(tint, vec3(0.333))), tint, 0.3);
    tint *= mix(0.85, 1.15, r3);
    Mat vision = glassOf(tint + 0.008, mix(0.11, 0.19, r4), 0.12);
    Mat spandrel = glassOf(tint * 1.6, 0.17, 0.22);
    Mat mullion = Mat(vec3(0.45, 0.46, 0.48), 0.45, 1.0, 0.0);
    float v = pulse(p.y / 3.8 + 0.15, fy / 3.8, 0.72);
    Mat m = mixMat(spandrel, vision, v);
    float mul = 1.0 - pulse(u / 1.5, fu / 1.5, 0.92);
    return mixMat(m, mullion, mul * 0.8);
  }

  // The landmarks, in the order of src/city/london.js's LANDMARKS.
  float clockGlass(vec2 d) {
    float r = length(d);
    float a = atan(d.x, d.y+1e-6);
    float hour = cos(a-uHour*0.523599);
    float minute = cos(a-uHour*6.2831853);
    float hands = max(smoothstep(0.96,0.99,hour)*step(r,1.95),smoothstep(0.98,0.999,minute)*step(r,2.8));
    float chapter = smoothstep(2.1,2.43,r)*smoothstep(-0.6,0.0,cos(a*12.0));
    return max(0.01,1.0-0.97*max(hands,chapter));
  }

  Mat ldMonument(int lm, vec3 p, vec3 n, float seed, float u, float fu, float fy) {
    bool roof = n.y > 0.35;
    if (lm == 9 || lm == 10 || lm == 11) return glassOf(vec3(0.04, 0.05, 0.055), 0.08, 0.05);
    if (lm == 1 || lm == 2 || lm == 3) {
      // Westminster: honey limestone, cast-iron roofs, the Elizabeth Tower's spire gilded.
      if (roof) return mixMat(Mat(IRON_ROOF, 0.5, 0.3, 0.0), Mat(GILT, 0.3, 1.0, 0.0), lm == 1 && p.y > 80.0 ? 0.35 : 0.0);
      // Recessed lancets, dressed stone bands, tracery and dark joints.
      float pitch = lm == 3 ? 5.7 : 4.3;
      float height = lm == 3 ? 14.0 : 6.2;
      vec2 uv = vec2(u / pitch, (p.y-1.0)/height);
      vec2 fw = vec2(fu / pitch, fy / height);
      vec2 bay = fract(uv);
      float lancet = smoothstep(0.13,0.23,bay.y)*(1.0-smoothstep(0.87,0.97,bay.y+abs(bay.x-0.5)*0.62));
      float recess = pulse(uv.x-0.14,fw.x,0.72)*lancet;
      float bars = pulse(uv.x*4.0,fw.x*4.0,0.19);
      float joint = pulse(uv.y,fw.y,0.074);
      float weather = vnoise(vec2(u*0.47,p.y*0.056)) + 0.52*vnoise(vec2(u,p.y)*1.4);
      vec3 stone = (lm==3 ? PORTLAND : ANSTON) * (0.41+0.38*weather);
      stone *= (1.0-0.31*joint)*(0.72+0.32*pulse(uv.x-0.09,fw.x,0.8));
      stone *= 1.0-recess*(0.93-0.5*bars);
      if(lm==1 && p.y>61.0) stone = mix(IRON_ROOF,GILT,0.12*bars);
      if (lm == 1) {
        vec2 side = normalize(vec2(-n.z, n.x) + vec2(1e-6));
        vec2 face = vec2(dot(p.xz - vec2(-1633.4, 807.0), side), p.y - 54.5);
        float dial = length(face);
        stone = mix(vec3(0.09, 0.065, 0.03), stone, smoothstep(3.9, 4.55, dial));
        stone = mix(vec3(0.83, 0.8, 0.69) * clockGlass(face), stone, smoothstep(2.9, 3.5, dial));
      }
      return Mat(stone, 0.8, 0.0, 0.8);
    }
    if (lm == 4) {
      // St Paul's: Portland stone, its dome and the roofs lead.
      if (roof || p.y > 68.0 && n.y > -0.2) return Mat(LEAD, 0.45, 0.0, 0.1);
      return Mat(PORTLAND * mix(0.75, 1.0, smoothstep(-0.6, 0.2, n.z)), 0.8, 0.0, 0.7);
    }
    // (WebGL's GLSL allows no ternary on structures.)
    if (lm == 13) {
      if (roof) return Mat(SLATE, 0.6, 0.0, 0.1);
      return Mat(vec3(0.28, 0.15, 0.1), 0.85, 0.0, 0.85);
    }
    // The Abbey, Southwark Cathedral, the Monument, Tower Bridge, the Tower of London (its Kentish rag):
    // stone, lead roofs.
    if (roof) return Mat(LEAD, 0.36, 0.0, 0.1);
    if (lm == 6) return Mat(RAGSTONE, 0.85, 0.0, 0.8);
    return Mat(vec3(0.46, 0.43, 0.37) * mix(0.92, 1.06, vnoise(vec2(u, p.y) / 9.0)), 0.82, 0.0, 0.75);
  }

  Mat londonFacade(vec3 p, vec3 n, float seed, float top, float office, int lm) {
    float r1 = fract(seed * 13.17 + 0.31);
    float r2 = fract(seed * 71.31 + 0.71);
    float r3 = fract(seed * 191.7 + 0.13);
    float r4 = fract(seed * 37.9 + 0.57);
    vec2 along = normalize(vec2(-n.z, n.x) + vec2(1e-5));
    float u = dot(p.xz, along);
    float fu = max(fwidth(u), 1e-3);
    float fy = max(fwidth(p.y), 1e-3);
    if (lm > 0 && lm != 12) return ldMonument(lm, p, n, seed, u, fu, fy);
    // Glass: most of the City's towers, some of the South Bank's offices.
    float glassP = office * (top > 150.0 ? 0.9 : top > 80.0 ? 0.7 : top > 45.0 ? 0.4 : top > 25.0 ? 0.1 : 0.02);
    bool glass = r1 < glassP || top>73.0;
    bool terrace = office < 0.5 && top < 16.0;
    if (n.y > 0.5) {
      float flatRoof = smoothstep(0.92, 0.98, n.y);
      vec3 a;
      float rough;
      if (terrace) {
        // Slate on the terraces (pitched or, in the model, flat), felt and gravel on their back additions;
        // rows of chimney stacks on the party walls.
        a = r3 < 0.65 ? SLATE : r3 < 0.85 ? vec3(0.055, 0.055, 0.06) : vec3(0.2, 0.19, 0.18);
        rough = r3 < 0.65 ? 0.55 : 0.85;
        float stack = smoothstep(0.8, 0.86, vnoise(p.xz / 2.0 + seed * 40.0));
        float fw = smoothstep(0.4, 1.2, fwidth(p.x) / 2.0);
        a = mix(a, STOCK * 1.1, mix(stack, 0.05, fw));
      } else {
        // Felt, gravel ballast and plant; green roofs in the City.
        a = r3 < 0.35 ? vec3(0.06, 0.06, 0.065) : r3 < 0.75 ? vec3(0.21, 0.2, 0.19) : r3 < 0.88 ? vec3(0.32, 0.32, 0.31) : vec3(0.07, 0.1, 0.045);
        rough = 0.85;
        float clutter = vnoise(p.xz / 5.0 + seed * 50.0);
        a *= mix(mix(0.75, 1.12, clutter), 0.97, smoothstep(0.3, 0.8, fwidth(p.x / 5.0)));
      }
      a = mix(SLATE, a, flatRoof);
      return Mat(a, mix(0.55, rough, flatRoof), 0.0, 0.25 * flatRoof);
    }
    if (glass) return ldGlass(p, u, fu, fy, r2, r3, r4);
    // The wall's material: offices in Portland stone, concrete or brick; homes in stock brick, red brick or
    // stucco (more stucco in the west, toward Pimlico); post-war blocks in concrete.
    vec3 wall;
    float porous;
    bool stone = false;
    if (office > 0.5) {
      if (r2 < 0.55) { wall = PORTLAND; stone = true; porous = 0.6; }
      else if (r2 < 0.82) { wall = CONCRETE; porous = 0.5; }
      else { wall = r2 < 0.92 ? STOCK_CLEAN : RED_BRICK; porous = 0.85; }
    } else if (top > 28.0) {
      wall = r2 < 0.65 ? CONCRETE : r2 < 0.9 ? STOCK_CLEAN : RED_BRICK;
      porous = r2 < 0.65 ? 0.5 : 0.85;
    } else {
      float west = 1.0 - smoothstep(-2200.0, -1200.0, p.x);
      float stucco = mix(0.12, 0.4, west);
      wall = r2 < stucco ? STUCCO : r2 < stucco + 0.62 * (1.0 - stucco) ? STOCK : r2 < 0.88 ? STOCK_CLEAN : RED_BRICK;
      porous = r2 < stucco ? 0.4 : 0.9;
    }
    // Projecting lintels and vertical bays, soot beneath the parapet.
    float bay = pulse(u/5.4,fu/5.4,0.085);
    float band = pulse((top-p.y)/3.7,fy/3.7,0.115);
    float soot = vnoise(vec2(u/4.0,p.y/18.0));
    wall *= (0.56+0.53*soot)*(1.0-0.38*band+0.22*bay);
    if (top > 37.0 && top<80.0 && office<0.5) wall *= vec3(0.76,0.86,0.98);
    wall *= mix(0.9, 1.1, r3) * vec3(1.0, mix(0.98, 1.02, r4), mix(0.96, 1.04, r1));
    // Weathering: grime toward the street; Portland stone black where sheltered (north faces, and the band
    // under each cornice the rain does not reach), white where washed.
    if (abs(seed-0.702)<0.001 && p.z>525.0 && p.z<790.0) wall = PORTLAND;
    wall *= mix(0.8, 1.0, smoothstep(0.0, 8.0, p.y));
    float storeyH = office > 0.5 ? 3.8 : 3.2;
    float sy = p.y / storeyH;
    float fsy = fy / storeyH;
    if (stone) {
      float north = smoothstep(0.2, 0.8, -n.z);
      float sheltered = 1.0 - pulse(sy + 0.12, fsy, 0.85);
      wall *= mix(1.0, 0.55, max(north * 0.7, sheltered * 0.6));
    } else {
      wall *= mix(0.88, 1.06, vnoise(vec2(u, p.y) / 16.0 + seed * 9.0));
    }
    Mat m = Mat(wall, stone ? 0.8 : 0.88, 0.0, porous);
    // Windows: sashes about 1 m wide on a 2.6 m pitch and 1.8 m tall on homes; office bays 1.8 m, 2.2 m tall.
    float pitch = office > 0.5 ? 1.8 : 2.6;
    float ww = office > 0.5 ? 0.62 : 0.4;
    float wh = office > 0.5 ? 0.58 : 0.56;
    float wu = pulse(u / pitch + 0.3, fu / pitch, ww);
    float wv = pulse(sy - 0.22, fsy, wh);
    float blind = step(0.8, hash21(floor(vec2(u / pitch, sy)) + seed * 31.0));
    Mat win = Mat(mix(SASH, vec3(0.22, 0.21, 0.19), blind * (1.0 - smoothstep(0.5, 1.5, fu / pitch) * 0.8)), 0.08, 0.0, 0.0);
    // No windows in the parapet's last metre; shop fronts on the high streets' ground floors.
    float upper = step(0.8, p.y) * (1.0 - smoothstep(top - 1.4, top - 0.8, p.y));
    m = mixMat(m, win, wu * wv * upper);
    float shop = (1.0 - smoothstep(3.6, 4.0, p.y)) * step(0.3, p.y) * step(0.6, fract(seed * 5.3)) * step(9.0, top);
    m = mixMat(m, Mat(SASH * 1.3, 0.1, 0.0, 0.0), shop * pulse(u / 5.5, fu / 5.5, 0.7));
    return m;
  }
`

// The ground's palette (materials.js reads these): paving, parks, the Thames, the surroundings' walls and
// roofs, the surroundings' night.
// Use the same nightly palette for the truss and the low-cost river reflection.
export const EYE_LIGHT = /* glsl */ `
  vec3 rimLight() {
    float k = mod(uDay, 7.0);
    return k < 1.0 ? vec3(0.29,0.52,1.73) : k < 2.0 ? vec3(1.14,0.21,1.58)
         : k < 3.0 ? vec3(0.86,0.93,1.05) : k < 4.0 ? vec3(1.66,0.75,0.17) : vec3(1.95,0.034,0.076);
  }
`

export const LONDON_GROUND = /* glsl */ `
  ${EYE_LIGHT}

  // Intersect the reflected ray with the wheel plane. The annular light
  // survives on phones without copying the full scene into a second buffer.
  vec3 reflectedEye(vec3 p, vec3 ray) {
    vec3 hub = vec3(-1294.0,72.0,515.0) - p;
    vec3 normal = vec3(0.992,0.0,0.127);
    float t = dot(hub,normal) / max(0.01,dot(ray,normal));
    if (t < 0.0 || t > 530.0) return vec3(0.0);
    float d = abs(length(t * ray - hub) - 60.0);
    return rimLight() * (1.0-smoothstep(0.9,4.2,d));
  }

  // Asphalt to the paler York stone and concrete slabs of squares and pavements; London's lawns stay green
  // through November, its plane trees brown and half bare.
  vec3 palPaving(float open, float grain) {
    return mix(vec3(0.075, 0.075, 0.08), vec3(0.21, 0.2, 0.185), smoothstep(0.45, 0.9, open)) * mix(0.85, 1.15, grain);
  }
  vec3 palGrass(vec2 xz) { return vec3(0.07, 0.12, 0.045) * mix(0.8, 1.2, vnoise(xz / 9.0)); }
  vec3 palCanopy(vec2 xz) { return vec3(0.08, 0.07, 0.048) * mix(0.6, 1.3, vnoise(xz / 3.5)); }
  vec3 palCtxStreet(float closeIn) { return vec3(0.085, 0.085, 0.09) * mix(1.0, 0.55, closeIn); }
  // The surroundings' roofs: slate on the terraces, felt and gravel on the flats and sheds.
  vec3 palCtxRoof(float k2, float h) {
    if (h < 14.0) return k2 < 0.7 ? vec3(0.065, 0.07, 0.082) : k2 < 0.9 ? vec3(0.055, 0.055, 0.06) : vec3(0.2, 0.19, 0.18);
    return k2 < 0.4 ? vec3(0.06, 0.06, 0.065) : k2 < 0.85 ? vec3(0.2, 0.19, 0.18) : vec3(0.3, 0.29, 0.28);
  }
  // Their walls: stock brick, some red brick, stucco, concrete, a little Portland stone. (A first palette with
  // a quarter red brick and red tiles on the low roofs turned the whole surroundings orange beside the
  // photographs' grey-beige.)
  vec3 palCtxWall(float k, float h) {
    return k < 0.45 ? vec3(0.29, 0.24, 0.165) : k < 0.58 ? vec3(0.29, 0.11, 0.07) : k < 0.76 ? vec3(0.6, 0.58, 0.53) : k < 0.94 ? vec3(0.33, 0.32, 0.3) : vec3(0.6, 0.58, 0.52);
  }
  // The Thames: brown-grey, opaque with silt, lighter than the other cities' water.
  const vec3 WATER_BODY = vec3(0.14, 0.106, 0.071);
  // A tidal river 250 m wide: wider than the Seine, its chop kept up by the tide and the boats.
  float palFetchWind(float U) { return min(U, 7.0); }
  vec3 palStreetLamp(vec2 xz) { return ldStreet(xz); }
  // The surroundings after dark: brighter than New York's (as Paris's), the relief hiding its streets from
  // 8.5 degrees up.
  const float CTX_NIGHT = 2.0;
  void palLand(inout vec3 c, inout float r, vec2 xz, float open, float soft, float wet) {}
`

// Granite and painted iron on the road decks. The Eye has its own mesh.
export const LONDON_SELECT = /* glsl */ `
  if (vBake.z < 0.25) fm = Mat(vec3(0.3, 0.31, 0.32), 0.6, 0.0, 0.3);
  else fm = londonFacade(pc, nWorld, vBake.y, vTop, step(0.5, vKind.x), vLandmark);`

// Let the same windows interrupt the floodlight as the daylight. Keep the four
// illuminated clock faces and roof spires independent of the stone wash.
export const LONDON_GLOW = /* glsl */ `
  if (uNight>0.004) {
    // The western towers fall outside the studio's Abbey selection.
    bool west = vTop > 35.0 && pc.x < -1880.0 && pc.x > -1912.0 && abs(pc.z-946.0)<22.0;
    if ((vLandmark>=1 && vLandmark<=3) || west) {
      totalEmissiveRadiance = uNight * stoneWash(pc,nWorld,fm.albedo, vLandmark==3 || west);
      if(vLandmark==1 && pc.y>50.0) {
        vec2 d=vec2(dot(pc.xz-vec2(-1633.4,807.0),axis),pc.y-54.5);
        if(length(d)<3.35) totalEmissiveRadiance=vec3(1.8,2.0,2.3)*clockGlass(d)*uNight;
      }
    }
    if (county(pc)) totalEmissiveRadiance += uNight * stoneWash(pc,nWorld,fm.albedo,true)*0.62;
    if (vLandmark==12) totalEmissiveRadiance = rimLight()*uNight;
  }`

// Bake the actual lamp instances into a two metre grid. The footprint
// integrates a downward source over a flat receiver below it.
export function lampMap(group, { x: x0, z: z0, least, most = Infinity }) {
  const size = 1024
  const pixels = new Uint8Array(size * size)
  for (const mesh of group.children) {
    const lamps = mesh.geometry.attributes.lamp
    if (!lamps) continue
    const poses = mesh.instanceMatrix.array
    for (let i = 0; i < mesh.count; i++) {
      if (lamps.getX(i) < least) continue
      const x = (poses[i*16+12]-x0)/2
      const z = (poses[i*16+14]-z0)/2
      const h = poses[i*16+13]
      if (h < 6 || h > most) continue
      for (let j = Math.floor(z)-13; j <= z+13; j++) for (let k = Math.floor(x)-13; k <= x+13; k++) {
        if (j<0 || k<0 || j>=size || k>=size) continue
        const rr = 4*((j+0.5-z)**2 + (k+0.5-x)**2)
        const light = Math.max(0, (1+rr/50)**-1.5-0.02)
        pixels[j*size+k] = Math.min(255, pixels[j*size+k] + Math.round(255*light))
      }
    }
  }
  const map = new THREE.DataTexture(pixels, size, size, THREE.RedFormat)
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

export const poolGLSL = ({ x, z }) => /* glsl */ `
  uniform sampler2D uPool;
  vec3 pool(vec3 p) {
    if (p.y>26.0) return vec3(0.0);
    vec2 uv = (p.xz+vec2(${(-x).toFixed(1)},${(-z).toFixed(1)}))/2048.0;
    return vec3(0.62,0.36,0.16) * texture2D(uPool,uv).r * (1.0-smoothstep(7.0,23.0,p.y));
  }
`
export const LONDON_LIGHT = /* glsl */ `
  bool county(vec3 p) {
    return p.z>558.0 && p.z<768.0 && abs(p.x+1266.0+(p.z-562.0)*0.134)<17.0;
  }
  vec3 stoneWash(vec3 p, vec3 n, vec3 albedo, bool pale) {
    float along = dot(p.xz,vec2(0.992,0.126));
    float across = dot(p.xz,vec2(-0.126,0.992));
    float phase = mix(along,across,step(abs(n.z),abs(n.x)));
    float bay = mod(phase,14.0)-7.0;
    float height = max(0.0,p.y-4.0);
    float side = max(0.0, dot(n,vec3(-0.7,-0.18,0.69)));
    float spot = exp(-bay*bay/(16.0+0.058*height*height));
    float incident = (0.25+0.75*side)*(0.43+spot)/(1.0+height*height/333.0);
    return albedo * mix(vec3(3.2,1.47,0.36),vec3(1.64,1.12,0.65),float(pale)) *
      incident * (1.0-smoothstep(0.06,0.68,n.y));
  }
`
