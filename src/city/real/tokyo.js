import { SKYTREE } from './skytree.js'
import { DIMMED } from '../tokyo.js'
import { LIGHTS } from './cityLight.js'

// Filter each layer separately so fine grout and sash bars average to
// their coverage well before the larger bands between storeys disappear.
const facade = /* glsl */ `
  Mat tokyoSurface(vec3 p,vec3 n,float seed,float h,int lm) {
    float k = fract(seed*27.23);
    float k2 = fract(seed*83.71+0.19);
    float block = vnoise(p.xz/156.);
    float wear = vnoise(p.xz/7.+p.y*0.03);
    vec2 axis = normalize(vec2(-n.z,n.x)+1.e-6);
    float u = dot(p.xz,axis);
    float du = fwidth(u);
    float floorY = p.y/3.2;
    float dy = fwidth(floorY);
    if(vBake.z<0.25) return Mat(vec3(0.36,0.37,0.38),0.69,0.,0.61);
    if(abs(n.y)>0.52) {
      // Seen from Skytree (photographs 81 and 98): bare concrete and pale membranes, with the green and
      // blue of urethane waterproofing here and there; grey, brown and blue-grey tiles on the houses.
      vec3 roof = k<0.075 ? vec3(0.13,0.27,0.21) : k<0.115 ? vec3(0.13,0.22,0.33) : k<0.3 ? vec3(0.19,0.2,0.21) :
          k<0.62 ? vec3(0.36,0.36,0.35) : vec3(0.53,0.53,0.51);
      if(k>0.94) roof = vec3(0.3,0.145,0.1);
      // Puddle stains, joints between the sheets, a darker edge under the parapet.
      float sheets = 1.-0.12*(pulse(p.x/4.,fwidth(p.x)/4.,0.06)+pulse(p.z/4.,fwidth(p.z)/4.,0.06));
      return Mat(roof*(0.72+0.42*wear)*sheets*(0.86+0.28*k2),0.74,0.,0.72);
    }
    bool office = vKind.x>0.5;
    bool tower = h>59. && office;
    float pitch = tower ? 1.56 : office ? 2.3 : 2.9;
    float x = u/pitch+seed;
    float dx = du/pitch;
    // The narrow side walls between neighbours are mostly blank: one direction in two, by the building.
    float turn = floor(atan(axis.y,axis.x)*2.5+0.5);
    float blank = tower||h>32. ? 0. : step(0.56,hash21(vec2(turn,seed*211.)));
    float bay = pulse(x,dx,tower?0.94:office?0.66:0.54);
    float sill = pulse(floorY-0.22,dy,tower?0.74:office?0.52:0.47);
    float edge = pulse(x,dx,0.05);
    float joints = pulse(x*6.,dx*6.,0.075)+pulse(floorY*19.,dy*19.,0.08);
    float blinds = hash21(floor(vec2(x,floorY))+seed*37.);
    float shade = mix(0.13,step(0.71,blinds),1.-smoothstep(0.4,1.2,max(dx,dy)));
    vec3 tint = mix(vec3(0.027,0.049,0.059),vec3(0.054,0.054,0.063),seed);
    if(lm==2) {
      // Asahi: amber glass over a plinth of red granite; the crown's drum behind the folded panels.
      if (p.y>83.) return Mat(vec3(0.42,0.52,0.58),0.25,0.6,0.);
      if (p.y<11.) return Mat(vec3(0.3,0.15,0.11)*(1.-0.5*pulse(u/4.,du/4.,0.4)*step(3.,p.y)),0.5,0.,0.3);
      float cloud = vnoise(vec2(u,p.y)/17.+3.);
      float pane = hash21(floor(vec2(u/1.6,p.y/3.75)));
      vec3 gold = mix(vec3(0.14,0.096,0.022),vec3(0.35,0.268,0.09),cloud)*(0.84+0.3*pane);
      float grid = max(pulse(u/1.6,du/1.6,0.06),pulse(p.y/3.75,fwidth(p.y)/3.75,0.1));
      return mixMat(glassOf(gold,0.2,0.1),Mat(vec3(0.17,0.12,0.05),0.33,0.6,0.),grid);
    }
    if(lm==4) {
      Mat brown = Mat(vec3(0.235,0.135,0.1)*(0.85+0.3*wear),0.5,0.,0.3);
      return mixMat(brown,glassOf(tint*1.6,0.07,0.12),bay*sill);
    }
    // Painted render, pale tile, beige tile, brown tile, bare concrete, dark metal, and the odd colour.
    vec3 wall = k2<0.34 ? mix(vec3(0.6,0.58,0.54),vec3(0.73,0.72,0.7),block) : k2<0.56 ? vec3(0.66,0.63,0.55) :
      k2<0.7 ? vec3(0.5,0.4,0.29) : k2<0.8 ? vec3(0.25,0.135,0.09) : k2<0.91 ? vec3(0.42,0.42,0.41) :
      k2<0.955 ? vec3(0.13,0.14,0.155) : mix(vec3(0.44,0.2,0.14),vec3(0.26,0.37,0.46),step(0.978,k2));
    wall *= 0.9+0.2*fract(seed*7.1);
    bool tiled = k2>0.34 && k2<0.8;
    if(tiled) wall *= 1.-0.22*joints;
    // Rain streaks under the sills and parapet; grime near the road.
    wall *= (0.86+0.24*wear)*(1.-0.2*pulse(floorY+0.06,dy,0.1))*mix(0.8,1.,smoothstep(0.,9.,p.y));
    Mat base = Mat(wall,tiled?0.44:0.8,0.,tiled?0.3:0.72);
    // (Coated glass in slim aluminium: photograph 005 of the winter set, the block beside Skytree.)
    if(tower) base = Mat(vec3(0.25,0.29,0.32),0.3,0.5,0.12);
    Mat pane = glassOf(tint+vec3(0.2,0.19,0.17)*shade,tower?0.3:0.065,0.12);
    float front = (1.-smoothstep(3.,3.7,p.y))*(office?1.:0.35);
    float glass = max(bay*sill*(1.-0.86*blank),front*0.85*(1.-blank));
    // Balconies on the flats' long walls: a pale slab edge and the shadow behind it at every floor.
    if(!office && h>12. && blank<0.5) {
      float slab = pulse(floorY+0.02,dy,0.3);
      base.albedo = mix(base.albedo*0.8,wall*1.16,slab);
      glass = mix(glass,pulse(x,dx,0.74)*0.82,1.-slab);
      glass *= 1.-slab;
    }
    Mat m = mixMat(base,pane,glass*smoothstep(0.32,1.,h-p.y));
    return mixMat(m,Mat(vec3(0.51,0.52,0.54),0.36,0.72,0.),edge*sill*(1.-blank)*0.7);
  }
`

const ground = /* glsl */ `
  // The mapped avenues (the ground map's blue: half at the kerb).
  float avenue(vec2 local) {
    vec2 uv = (local+uHalf)/(2.*uHalf);
    vec2 e = abs(uv-0.5);
    return max(e.x,e.y)<0.5 ? texture2D(uGround,uv).b : 0.;
  }
  vec3 palPaving(float open,float grain) {return mix(vec3(0.115,0.118,0.125),vec3(0.31,0.3,0.28),open)*(0.78+0.4*grain);}
  vec3 palGrass(vec2 p) {return vec3(0.12,0.15,0.062)*(0.67+0.6*vnoise(p/6.));}
  vec3 palCanopy(vec2 p) {return vec3(0.055,0.087,0.041)*(0.66+0.72*vnoise(p/3.));}
  vec3 palCtxStreet(float c) {return vec3(0.15,0.155,0.16)*(1.-0.35*c);}
  vec3 palCtxRoof(float k,float h) {return k<0.07?vec3(0.14,0.26,0.21):k<0.11?vec3(0.14,0.22,0.32):mix(vec3(0.17,0.18,0.2),vec3(0.54,0.53,0.51),k);}
  vec3 palCtxWall(float k,float h) {return k<0.16?vec3(0.27,0.15,0.1):mix(vec3(0.42,0.36,0.28),vec3(0.72,0.71,0.68),k);}
  const vec3 WATER_BODY = vec3(0.074,0.084,0.074);
  float palFetchWind(float U) {return min(U,5.4);}
  vec3 palStreetLamp(vec2 p) {return tkStreet(p);}
  const float CTX_NIGHT = 0.62; // the far lamps are points (cityLights.js)
  void palLand(inout vec3 c,inout float r,vec2 p,float open,float soft,float wet) {
    float d = avenue(p-uOrigin.xz);
    float w = fwidth(d)+0.02;
    float road = smoothstep(0.5-w,0.5+w,d);
    float walk = smoothstep(0.24-w,0.24+w,d)*(1.-road);
    float worn = vnoise(p/9.)*0.5+0.5*vnoise(p/2.3);
    c = mix(c,vec3(0.34,0.32,0.3)*(0.8+0.3*worn),walk*(1.-soft)*0.8);
    c = mix(c,vec3(0.092,0.094,0.1)*(0.8+0.42*worn),road);
    r = mix(r,0.82,road);
  }
`

// ---------------------------------------------------------------------------------------------------
// Light after dark

const f = (v) => v.toFixed(1)
const { x: X0, z: Z0, span: SPAN } = LIGHTS.tokyo.lamps
// The lamps that are drawn light their own streets, in their own colours (lampPools in cityLights.js).
const light = /* glsl */ `
  uniform sampler2D uPool;
  vec4 lampField(vec2 q,float lod) {
    vec4 t = textureLod(uPool,(q-vec2(${f(X0)},${f(Z0)}))/${f(SPAN)},lod);
    return t*t*${f(3)};
  }
  vec3 pool(vec3 p) {
    if(p.y>34.) return vec3(0.);
    vec4 t = lampField(p.xz,0.);
    // The street's lamps hang at five to nine metres: walls catch them below, roofs do not.
    // (More on the road itself, which lies square to them.)
    return t.rgb*mix(1.15,0.55,smoothstep(0.5,2.5,p.y))*(1.-smoothstep(3.5,11.,p.y)) + t.a*vec3(1.,0.66,0.34)*exp(-pow((p.y-19.)/5.,2.));
  }
  // The same light spread over a block, for what climbs the walls above the lamps.
  vec3 tkGlow(vec2 q) { return lampField(q,4.6).rgb*2.2; }
`

// Lamps on the pieces: Skytree's floodlight, and the banks and bridges.
const TOWER_LAMPS = /* glsl */ `
      vec2 axisOff = nyP.xz-TOWER_AT[0].xz;
      float far = length(axisOff);
      // The projectors stand inside the lattice, at the foot and on both decks, and shine up and out through it. A member shows
      // the side it turns to the axis, and its underside; what faces the lens is dark steel against the lit shaft.
      float inner = far<0.5 ? 0. : -dot(nyN.xz,axisOff)/far;
      float shape = vLamp.y>0.5 ? 0.8+0.3*max(0.,-nyN.y) : 0.34+1.1*max(0.,inner)+0.55*max(0.,-nyN.y);
      shape *= 1.-0.6*smoothstep(0.5,0.95,nyN.y);
      vec3 lamp = vLamp.x<0. ? towerLight(-vLamp.x,vLamp.y,nyP.y,nyN.y)*shape : vLamp;
      if(uHour<12.) lamp *= ${DIMMED};
      // The city's own light from below, all that shows of the steel once the projectors are dimmed.
      vec3 below = diffuseColor.rgb*tkGlow(TOWER_AT[0].xz)*(0.62-0.38*nyN.y)*(0.06+0.5*exp(-nyP.y/150.));
      totalEmissiveRadiance = uNight*(lamp+below);`
const BANK_LAMPS = /* glsl */ `
      vec3 lamp = max(vLamp,vec3(0.));
      float bulb = smoothstep(0.75,1.1,max(lamp.r,max(lamp.g,lamp.b)));
      // Lit paint keeps its form: the fixtures stand below and to the sides.
      float fixture = 0.16+1.15*max(0.,0.3-nyN.y)+0.55*max(0.,dot(nyN,vec3(-0.78,-0.2,0.59)));
      lamp *= mix(fixture,1.,bulb);
      // The expressway's deck is lit by its own lamps now (pool).
      if(nyP.y>16.5 && nyP.y<20. && vLamp.x>0.2 && vLamp.x<0.35 && vLamp.z<0.1) lamp *= 0.1;
      if(vLamp.x>0.7 && vLamp.x<0.73 && vLamp.z<0.07 && nyP.y>27.) {
        // The flame, lit from the roof under it (photograph 119): bright belly, dark back, the plaza's lamps along its side.
        float under = max(0.,0.45-0.55*nyN.y);
        float side = max(0.,dot(nyN,normalize(vec3(-0.62,-0.35,0.7))));
        lamp = vec3(1.,0.62,0.13)*(0.05+0.62*under*under+0.75*side*side)*exp(-max(0.,nyP.y-28.)/16.);
      }
      totalEmissiveRadiance = uNight*lamp;`
const detail = (tower) => (tower ? TOWER_LAMPS : BANK_LAMPS)

// What the river mirrors after dark where nothing is traced (phones): the two bridges and Skytree, met by the mirrored ray.
const mirror = /* glsl */ `
  vec3 bridgeMirror(vec3 p,vec3 ray,vec2 a,vec2 b,vec3 lit,float top) {
    vec2 ab = b-a;
    float l = length(ab);
    vec2 n = vec2(-ab.y,ab.x)/l;
    float t = dot(a-p.xz,n)/(abs(dot(ray.xz,n))<1.e-4 ? 1.e-4 : dot(ray.xz,n));
    if(t<0.||t>420.) return vec3(0.);
    float s = dot(p.xz+ray.xz*t-a,ab/l);
    float y = ray.y*t;
    return lit*smoothstep(-4.,6.,s)*smoothstep(-4.,6.,l-s)*smoothstep(0.5,3.,y)*(1.-smoothstep(top*0.6,top*1.5,y));
  }
  vec3 bridgesMirror(vec3 p,vec3 ray) {
    return bridgeMirror(p,ray,vec2(-430.,-55.),vec2(-305.,31.),vec3(1.5,0.17,0.08),10.)
      + bridgeMirror(p,ray,vec2(-570.,153.),vec2(-443.,229.),vec3(0.13,0.5,1.4),13.);
  }
  float towerMirror(vec3 p,vec3 ray) {
    vec2 to = vec2(${SKYTREE.map(f).join(',')})-p.xz;
    float t = dot(to,ray.xz)/max(1.e-4,dot(ray.xz,ray.xz));
    if(t<=0.) return 0.;
    float y = t*ray.y;
    float wide = mix(30.,9.,clamp(y/500.,0.,1.));
    return (1.-smoothstep(0.6*wide,1.5*wide,length(to-t*ray.xz)))*(1.-smoothstep(560.,630.,y));
  }
  // (A macro: the tower's uniforms are declared after the city's code, with the shared light.)
  #define tokyoMirror(p,ray) (bridgesMirror(p,ray)+uTowerTint*uTowerOn*towerMirror(p,ray))
`

// Rain on the streets at night. A lamp eight metres up is mirrored in a wet road some thirty metres nearer the lens, drawn
// out along the view and broken by the texture of the asphalt.
const wet = /* glsl */ `
  if(uNight>0.004 && uWetness>0.02 && onTop>0.5 && water<0.5) {
    vec2 q = vWorld.xz-uOrigin.xz;
    vec2 fwd = normalize(vWorld.xz-cameraPosition.xz);
    float road = smoothstep(0.3,0.6,avenue(q));
    #ifdef NY_LITE
    vec3 lamps = lampField(q+fwd*17.,1.).rgb*1.25;
    #else
    vec3 lamps = max(lampField(q+fwd*9.,0.).rgb,max(lampField(q+fwd*20.,0.).rgb,lampField(q+fwd*32.,0.).rgb*0.8));
    #endif
    vec2 path = vec2(dot(q,fwd),dot(q,vec2(-fwd.y,fwd.x)));
    float broken = vnoise(vec2(path.x/11.,path.y/1.9));
    totalEmissiveRadiance += uNight*uWetness*(1.-uSnow)*(1.-max(green,trees))*lamps*(0.03+0.42*broken*broken)*mix(0.35,1.,road);
  }
`

export const TOKYO = {
  facade,
  ground: ground + mirror,
  relief: ['30.0', 36],
  select: 'fm = tokyoSurface(pc,nWorld,vBake.y,vTop,vLandmark);',
  afterNight: '',
  light,
  wet,
  detail,
  mirror: 'tokyoMirror',
}
