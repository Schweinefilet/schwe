import { LAND_GLSL, LIGHTS } from './cityLight.js'
import { FERRIES, wakes } from './starFerry.js'
import { SHORELINE, SYDNEY, harbourWaves } from './sydney.js'

// Hong Kong's surfaces: its towers, the forest on its hills, and the harbour (docs/hong-kong/rendering-research.md). The
// landmarks are geometry of their own.

const f = (v) => v.toFixed(1)
const { lamps: MAP, relief } = LIGHTS['hong-kong']

// ---------------------------------------------------------------------------------------------------
// Light after dark

// The lamps' pools (waterfront.js), in their own colours, counted from the ground they stand on.
const light = /* glsl */ `
  uniform sampler2D uPool;
  ${LAND_GLSL(relief)}
  vec4 lampField(vec2 q,float lod) {
    vec4 t = textureLod(uPool,(q-vec2(${f(MAP.x)},${f(MAP.z)}))/${f(MAP.span)},lod);
    return t*t*3.;
  }
  vec3 pool(vec3 p) {
    float up = nyUp(p);
    return lampField(p.xz,0.).rgb*mix(1.15,0.7,smoothstep(0.5,2.5,up))*(1.-smoothstep(5.,16.,up));
  }
  vec3 quayGlow(vec2 q) { return lampField(q,4.6).rgb*1.3; }
`
const detail = () => /* glsl */ `
  vec3 lamp = vLamp;
  totalEmissiveRadiance = uNight*lamp;`

// ---------------------------------------------------------------------------------------------------
// The towers

// What each solid is (CLASS in ../hongKong.js): podium, office, flats, slab, low, villa.
const facade = /* glsl */ `
  // Weathered tile and paint: cream, shell pink, beige, pale grey, washed green and blue, white, salmon.
  const vec3 TILE[8] = vec3[8](vec3(0.56,0.51,0.42), vec3(0.54,0.42,0.38), vec3(0.47,0.4,0.31), vec3(0.45,0.45,0.44),
    vec3(0.42,0.47,0.41), vec3(0.4,0.45,0.5), vec3(0.62,0.61,0.57), vec3(0.5,0.34,0.27));
  // Curtain walls: blue, blue-green, silver, grey, bronze, gold.
  const vec3 PANE[6] = vec3[6](vec3(0.02,0.034,0.056), vec3(0.018,0.042,0.044), vec3(0.05,0.056,0.062), vec3(0.03,0.033,0.037),
    vec3(0.042,0.031,0.022), vec3(0.095,0.066,0.028));

  Mat hkOffice(vec3 p, float u, float seed, float k, float h) {
    float kind = fract(seed*7.31);
    int tint = int(fract(seed*23.7)*5.6);
    vec2 bay = vec2(u/1.5,p.y/3.9), px = fwidth(bay);
    float floors = pulse(bay.y,px.y,0.22), fins = pulse(bay.x,px.x,0.1);
    float broad = vnoise(vec2(u/15.,p.y/38.)+seed*31.);
    vec3 glass = PANE[tint];
    vec3 frame = vec3(0.36,0.38,0.39);
    float solid = max(floors*0.3,fins*0.4);
    if(kind<0.4) {}
    else if(kind<0.58) { // ribbon windows between white or grey bands
      frame = mix(vec3(0.62,0.61,0.58),vec3(0.42,0.42,0.42),k);
      solid = pulse(bay.y,px.y,0.42);
    } else if(kind<0.74) { // a grid of tile round square panes
      frame = mix(vec3(0.6,0.58,0.53),vec3(0.36,0.33,0.3),k);
      solid = 1.-(1.-pulse(u/2.9,fwidth(u/2.9),0.32))*(1.-pulse(bay.y,px.y,0.34));
    } else { // fins the height of the tower
      frame = mix(vec3(0.56,0.55,0.53),vec3(0.24,0.25,0.26),k);
      solid = max(pulse(u/3.,fwidth(u/3.),0.3),floors*0.25);
    }
    float plant = step(abs(p.y-h+6.),2.4)+step(abs(p.y-h*0.55),2.)*step(120.,h);
    float pane = mix(0.5,hash21(floor(bay*vec2(0.5,1.))+seed*7.),1.-smoothstep(0.25,0.8,max(px.x*0.5,px.y)));
    glass *= (0.75+0.5*broad)*(0.86+0.28*pane);
    Mat g = glassOf(glass,mix(0.1,0.17,fract(seed*3.7))*(0.82+0.36*broad),0.07);
    Mat w = Mat(frame*(0.9+0.16*broad),0.55,0.,0.3);
    w = mixMat(w,Mat(vec3(0.13,0.135,0.14),0.7,0.2,0.3),clamp(plant,0.,1.));
    return mixMat(g,w,clamp(max(solid,plant),0.,1.));
  }

  Mat hkFacade(vec3 p, vec3 n, float seed, float h) {
    float k = fract(seed*43.52), k2 = fract(seed*17.9);
    float up = nyUp(p);
    float what = vKind.x;
    bool podium = what>0.7 && what<0.9, office = what>0.9, slab = what>0.05 && what<0.15;
    float stain = vnoise(p.xz/5.2+p.y/16.);
    if(abs(n.y)>0.55) {
      vec3 flatRoof = mix(vec3(0.16,0.165,0.165),vec3(0.42,0.41,0.385),k2);
      // Podium roofs carry gardens and pools; old roofs, sheds and tanks.
      flatRoof = podium ? mix(flatRoof,vec3(0.07,0.1,0.045),smoothstep(0.45,0.62,vnoise(p.xz/13.+seed*9.))*0.8) : flatRoof*(0.86+0.22*smoothstep(0.35,0.65,vnoise(p.xz/3.7+seed*9.)));
      return Mat(flatRoof*(0.82+0.32*stain),0.84,0.,0.5);
    }
    float u = dot(p.xz,normalize(vec2(-n.z,n.x)+1e-6));
    if(office) return hkOffice(p,u,seed,k,h);
    // Rain draws dark streaks down old walls.
    float streak = vnoise(vec2(u/1.7,p.y/31.+seed*5.));
    if(podium) {
      vec2 bay = vec2(u/4.2,up/4.4), px = fwidth(bay);
      vec3 wall = mix(vec3(0.42,0.4,0.37),vec3(0.24,0.24,0.24),k)*(0.85+0.2*stain);
      float shop = 1.-smoothstep(5.,5.6,up);
      float open = mix(pulse(bay.y,px.y,0.42)*pulse(bay.x,px.x,0.86),pulse(bay.x,px.x,0.88)*step(0.6,up),shop);
      return mixMat(Mat(wall,0.7,0.,0.4),Mat(vec3(0.045,0.047,0.05),0.24,0.,0.),open*0.9);
    }
    vec3 wall = TILE[int(k*7.999)]*mix(0.8,1.12,k2);
    if(slab) {
      // The 1960s and 70s: ribbon windows, stained concrete, a few painted over.
      wall = mix(wall,vec3(dot(wall,vec3(0.33))),0.45)*0.86;
      vec2 bay = vec2(u/2.4,p.y/2.95), px = fwidth(bay);
      float window = pulse(bay.y-0.32,px.y,0.46)*pulse(bay.x,px.x,0.84);
      wall *= (0.7+0.4*streak)*(0.86+0.24*stain);
      return mixMat(Mat(wall,0.86,0.,0.7),Mat(vec3(0.04,0.045,0.047),0.2,0.,0.),window*0.92);
    }
    // Flats: bay windows stacked up the wall, and between the stacks a recess with the air conditioners and the pipes.
    float bayW = 3.4+1.3*k2;
    vec2 bay = vec2(u/bayW+seed*5.,p.y/2.9), px = fwidth(bay);
    float recess = pulse(bay.x,px.x,0.2);
    float window = pulse(bay.x-0.28,px.x,0.62)*pulse(bay.y-0.3,px.y,0.52)*(1.-recess);
    float unit = recess*pulse(bay.y-0.1,px.y,0.34);
    wall *= (0.84+0.2*streak)*(0.9+0.16*stain)*(1.-0.34*recess)*mix(0.92,1.04,pulse(bay.y,px.y,0.3));
    wall = mix(wall,vec3(0.5,0.5,0.48),unit*0.4);
    vec3 pane = vec3(0.033,0.043,0.047)*(0.7+0.6*mix(0.5,hash21(floor(bay)),1.-smoothstep(0.3,0.9,max(px.x,px.y))));
    return mixMat(Mat(wall,0.72,0.,0.45),glassOf(pane,0.08,0.1),window);
  }
`

// The landmarks (scripts/models/hong-kong-landmarks.mjs), by number and part, from photographs of each.
const marks = /* glsl */ `
#ifndef CITY_PLAIN
  // Glass in a frame: bays and storeys in metres, the bars' and floor bands' share of each.
  Mat hkCurtain(vec2 q,vec2 bay,vec2 bar,vec3 tint,float f0,float rough,Mat frame,float seed) {
    vec2 g = q/bay, px = max(fwidth(g),vec2(1e-4));
    float solid = max(pulse(g.x,px.x,bar.x),pulse(g.y,px.y,bar.y));
    float pane = mix(0.5,hash21(floor(g)+seed*17.),1.-smoothstep(0.3,0.9,max(px.x,px.y)));
    float broad = vnoise(q/vec2(17.,41.)+seed*23.);
    return mixMat(glassOf(tint*(0.72+0.3*pane+0.3*broad),f0,rough),frame,solid);
  }
  float hkBand(float y,float at,float half_) { float px = max(fwidth(y),0.05); return clamp((half_+0.5*px-abs(y-at))/px,0.,1.); }
  Mat hkMark(vec3 p,vec3 n,float seed) {
    int L = vLandmark, part = vFlags;
    bool wall = abs(n.y)<0.55;
    vec2 q = hkWall(p,n);
    float broad = vnoise(p.xz/7.+p.y/19.);
    Mat steel = Mat(vec3(0.5,0.52,0.54),0.42,0.,0.2);
    Mat white = Mat(vec3(0.64,0.65,0.65)*(0.94+0.08*broad),0.45,0.,0.25);
    Mat roof = Mat(mix(vec3(0.2,0.2,0.2),vec3(0.36,0.355,0.34),broad),0.85,0.,0.5);
    Mat dark = Mat(vec3(0.07,0.073,0.078),0.6,0.2,0.2);
    if(L==1) {
      if(part==1) return Mat(vec3(0.46,0.45,0.43)*(0.86+0.2*broad),0.6,0.,0.4);
      vec2 g = n.y>0.2 ? vec2(dot(p.xz,vec2(0.9685,0.249)),dot(p.xz,vec2(0.249,-0.9685))) : q;
      Mat glass = hkCurtain(g,n.y>0.2 ? vec2(2.6) : vec2(1.35,4.),vec2(0.07,0.12),vec3(0.03,0.05,0.074),0.19,0.06,Mat(vec3(0.28,0.32,0.36),0.4,0.,0.),seed);
      return mixMat(glass,Mat(vec3(0.66,0.69,0.72),0.42,0.,0.1),hkBraces(p,n));
    }
    if(L==2) {
      if(!wall) return roof;
      Mat m = hkCurtain(q,vec2(1.5,4.2),vec2(0.33,0.2),vec3(0.044,0.058,0.072),0.17,0.09,Mat(vec3(0.5,0.53,0.56),0.36,0.,0.1),seed);
      float plant = vTop>300. ? hkBand(p.y,284.,4.)+hkBand(p.y,205.,4.)+hkBand(p.y,116.,3.6) : hkBand(p.y,146.,3.2)+hkBand(p.y,92.,3.2);
      return mixMat(m,dark,clamp(plant,0.,1.)*0.8);
    }
    if(L==3) {
      if(!wall) return roof;
      Mat m = hkCurtain(q,vec2(2.4,3.9),vec2(0.09,0.3),vec3(0.03,0.04,0.042),0.1,0.08,Mat(vec3(0.27,0.29,0.31),0.45,0.,0.2),seed);
      float deep = hkBand(p.y,57.,3.6)+hkBand(p.y,92.,3.6)+hkBand(p.y,124.,3.6)+hkBand(p.y,151.,3.2);
      return mixMat(m,dark,clamp(deep,0.,1.)*0.75);
    }
    if(L==14) return Mat(vec3(0.7,0.71,0.72),0.4,0.,0.1);
    if(L==15) {
      if(part==0) return Mat(vec3(0.44,0.465,0.49),0.42,0.,0.15);
      vec2 g = q/vec2(3.4,3.9), px = max(fwidth(g),vec2(1e-4));
      float joint = max(pulse(g.x,px.x,0.08),pulse(g.y,px.y,0.14));
      return Mat(vec3(0.42,0.44,0.46)*(1.-0.4*joint)*(0.9+0.16*broad),0.46,0.,0.2);
    }
    if(L==4) {
      if(!wall && part==1) return Mat(mix(vec3(0.42,0.41,0.39),vec3(0.16,0.2,0.1),0.35*step(0.55,vnoise(p.xz/11.))),0.8,0.,0.5);
      if(!wall) return roof;
      if(part==2) { // the older halls: pale panels and long windows
        float band = pulse(p.y/11.,fwidth(p.y/11.),0.34);
        return mixMat(Mat(vec3(0.5,0.48,0.44)*(0.88+0.18*broad),0.6,0.,0.35),glassOf(vec3(0.03,0.045,0.05),0.09,0.1),band);
      }
      Mat teal = hkCurtain(q,vec2(3.,4.2),vec2(0.1,0.12),vec3(0.018,0.075,0.08),0.1,0.07,Mat(vec3(0.5,0.55,0.55),0.4,0.,0.1),seed);
      if(part==0) return teal;
      float slab = pulse((p.y-3.2)/6.,fwidth(p.y/6.),0.36)*step(0.34,vnoise(vec2(q.x/21.,3.7)));
      return mixMat(teal,Mat(vec3(0.62,0.61,0.57),0.6,0.,0.3),slab);
    }
    if(L==16) { // standing seams run back from the lip; the underside is a pale soffit
      float s = p.x*0.07+p.z;
      float seam = pulse(s/4.4,fwidth(s/4.4),0.1);
      vec3 c = vec3(0.5,0.505,0.495)*(0.9+0.16*vnoise(p.xz/vec2(9.,26.)))*(1.-0.2*seam);
      if(n.y<0.) return Mat(vec3(0.42,0.42,0.4),0.6,0.,0.);
      return Mat(c,0.4,0.,0.25);
    }
    if(L==5) {
      if(!wall && part!=1) return roof;
      if(part==2) return mixMat(Mat(vec3(0.33,0.29,0.26)*(0.86+0.2*broad),0.5,0.,0.35),Mat(vec3(0.045),0.2,0.,0.),pulse(q.x/5.,fwidth(q.x/5.),0.5)*pulse(p.y/5.,fwidth(p.y/5.),0.5));
      vec2 c = p.xz-vec2(831.,878.);
      float u = dot(c,normalize(vec2(-n.z,n.x)+1e-6));
      Mat silver = hkCurtain(q,vec2(1.6,3.6),vec2(0.12,0.34),vec3(0.05,0.06,0.07),0.2,0.09,Mat(vec3(0.42,0.44,0.46),0.4,0.,0.1),seed);
      if(part==1) return silver;
      Mat gold = hkCurtain(q,vec2(2.2,3.6),vec2(0.3,0.1),vec3(0.24,0.145,0.045),0.3,0.1,Mat(vec3(0.36,0.27,0.14),0.36,0.,0.1),seed);
      return mixMat(silver,gold,step(abs(u),14.-7.*smoothstep(196.,200.,p.y)+3.*smoothstep(120.,60.,p.y))*step(44.,p.y)*step(p.y,250.-abs(u)*1.6));
    }
    if(L==6) {
      if(!wall) return roof;
      if(part==1) return hkCurtain(q,vec2(6.,8.),vec2(0.2,0.12),vec3(0.03,0.034,0.036),0.08,0.12,steel,seed);
      Mat m = hkCurtain(q,vec2(1.5,3.9),vec2(0.08,0.2),vec3(0.024,0.046,0.06),0.2,0.07,Mat(vec3(0.26,0.31,0.34),0.4,0.,0.1),seed);
      return mixMat(m,Mat(vec3(0.24,0.2,0.18),0.5,0.,0.2),clamp(hkBand(p.y,112.,3.)+hkBand(p.y,196.,3.),0.,1.)*0.8);
    }
    if(L==7) {
      if(!wall) return roof;
      Mat m = hkCurtain(q,vec2(2.4,3.8),vec2(0.13,0.16),vec3(0.034,0.05,0.062),0.19,0.08,Mat(vec3(0.44,0.46,0.47),0.36,0.,0.1),seed);
      return mixMat(m,dark,clamp(hkBand(p.y,106.,3.6)+hkBand(p.y,204.,3.6)+hkBand(p.y,283.,3.),0.,1.)*0.75);
    }
    if(L==8) { // Jardine House: portholes in white panels
      if(part==1 || !wall) return white;
      vec2 g = vec2(q.x/3.65,p.y/3.6), px = max(fwidth(g)*vec2(3.65,3.6),vec2(1e-3));
      float w = max(px.x,px.y);
      float hole = mix(clamp((0.98-length((fract(g)-0.5)*vec2(3.65,3.6)))/w+0.5,0.,1.),0.23,smoothstep(1.5,3.2,w));
      return mixMat(Mat(vec3(0.6,0.6,0.58)*(0.92+0.1*broad),0.5,0.,0.3),glassOf(vec3(0.03,0.05,0.058),0.12,0.08),hole);
    }
    if(L==9) {
      vec2 d = p.xz-vec2(-14.,812.);
      float a = dot(d,vec2(0.963,0.269));
      if(n.y<-0.5 || (wall && abs(dot(n.xz,vec2(0.963,0.269)))>0.9 && a>-27. && a<25.)) return white;
      if(!wall) return roof;
      return hkCurtain(q,vec2(1.5,4.2),vec2(0.16,0.12),vec3(0.018,0.034,0.054),0.13,0.08,Mat(vec3(0.2,0.24,0.28),0.4,0.,0.1),seed);
    }
    if(L==10) {
      if(!wall) { if(n.y<0.) return steel; return roof; }
      return hkCurtain(q,vec2(1.6,3.8),vec2(0.05,0.1),vec3(0.03,0.046,0.058),0.22,0.06,Mat(vec3(0.3,0.33,0.35),0.4,0.,0.1),seed);
    }
    if(L==11) {
      if(!wall) return roof;
      if(part==1) return mixMat(white,dark,pulse(p.y/3.4,fwidth(p.y/3.4),0.4)*step(200.,p.y));
      vec2 c = p.xz-vec2(627.5,1473.);
      float a = atan(c.y,c.x)*22.6;
      // (The angle jumps once round the drum: measure its pixel from the plane instead.)
      float px = length(fwidth(p.xz))/2.96, py = fwidth(p.y/3.4);
      float slot = pulse(a/2.96,px,0.55)*pulse(p.y/3.4,py,0.56);
      return mixMat(Mat(vec3(0.5,0.49,0.455)*(0.88+0.16*broad),0.7,0.,0.4),glassOf(vec3(0.03,0.034,0.036),0.09,0.1),slot);
    }
    if(L==12) {
      if(!wall) return roof;
      float band = pulse(p.y/3.9,fwidth(p.y/3.9),0.48);
      return mixMat(Mat(vec3(0.42,0.335,0.275)*(0.9+0.16*broad),0.45,0.,0.25),glassOf(vec3(0.05,0.05,0.046),0.18,0.08),band);
    }
    if(L==13) {
      if(!wall) return roof;
      return hkCurtain(q,vec2(1.8,3.7),vec2(0.06,0.14),vec3(0.27,0.15,0.045),0.3,0.09,Mat(vec3(0.3,0.19,0.08),0.36,0.,0.1),seed);
    }
    if(L==17) {
      float s = dot(p.xz,normalize(vec2(-n.z,n.x)+1e-6));
      return Mat(vec3(0.1,0.21,0.19)*(0.86+0.24*broad)*(1.-0.25*pulse(s/1.8,fwidth(s/1.8),0.16)),0.5,0.,0.2);
    }
    if(L==18) {
      if(!wall) return roof;
      return mixMat(Mat(vec3(0.58,0.56,0.48)*(0.86+0.2*broad),0.7,0.,0.4),Mat(vec3(0.07,0.075,0.075),0.3,0.,0.),pulse(q.x/5.2,fwidth(q.x/5.2),0.62)*pulse((p.y-2.6)/5.2,fwidth(p.y/5.2),0.6)*step(p.y,12.));
    }
    if(L==19) return Mat(vec3(0.72,0.72,0.71),0.4,0.,0.1);
    if(L==20) {
      if(!wall) return roof;
      return hkCurtain(q,vec2(2.4,4.2),vec2(0.05,0.16),vec3(0.04,0.054,0.066),0.2,0.05,Mat(vec3(0.3,0.33,0.36),0.35,0.,0.1),seed);
    }
    if(L==21) {
      if(!wall) return roof;
      float w = pulse(q.x/3.6,fwidth(q.x/3.6),0.42)*pulse(p.y/3.7,fwidth(p.y/3.7),0.55);
      return mixMat(Mat(vec3(0.27,0.19,0.155)*(0.9+0.16*broad),0.5,0.,0.3),glassOf(vec3(0.03,0.03,0.03),0.1,0.1),w);
    }
    if(L==22) {
      if(!wall) return roof;
      return hkCurtain(q,vec2(3.,4.1),vec2(0.06,0.18),vec3(0.03,0.06,0.082),0.21,0.06,Mat(vec3(0.36,0.42,0.47),0.36,0.,0.1),seed);
    }
    if(L==23) {
      if(!wall) { if(n.y<0.) return white; return roof; }
      float slot = pulse(q.x/2.6,fwidth(q.x/2.6),0.5)*step(45.,p.y)*(1.-step(98.,p.y));
      return mixMat(Mat(vec3(0.6,0.585,0.545)*(0.9+0.14*broad),0.6,0.,0.35),Mat(vec3(0.05,0.052,0.055),0.2,0.,0.),slot);
    }
    if(L==24) {
      if(!wall) return roof;
      if(part==1) return mixMat(Mat(vec3(0.42,0.36,0.29)*(0.9+0.16*broad),0.7,0.,0.4),Mat(vec3(0.05),0.2,0.,0.),pulse(p.y/6.,fwidth(p.y/6.),0.35));
      return hkCurtain(q,vec2(3.,4.4),vec2(0.12,0.2),vec3(0.024,0.036,0.042),0.13,0.08,Mat(vec3(0.34,0.36,0.37),0.4,0.,0.1),seed);
    }
    return white;
  }
#endif
`

// ---------------------------------------------------------------------------------------------------
// The land and the harbour

const ground = /* glsl */ `
  uniform vec4 uWakes[${FERRIES.length}];
  vec3 shoreN; // the land's own slope
  vec3 palPaving(float open,float grain){return mix(vec3(0.078,0.078,0.08),vec3(0.25,0.24,0.225),smoothstep(0.45,0.98,open))*(0.86+grain*0.26);}
  vec3 palGrass(vec2 p){return mix(vec3(0.07,0.105,0.036),vec3(0.11,0.13,0.052),vnoise(p/23.))*(0.8+0.36*vnoise(p/7.));}
  vec3 palCanopy(vec2 p){return vec3(0.03,0.056,0.024)*(0.62+0.75*vnoise(p/5.));}
  vec3 palCtxStreet(float c){return mix(vec3(0.07,0.085,0.055),vec3(0.13,0.132,0.135),c)*(1.-0.35*c);}
  vec3 palCtxRoof(float k,float h){return vec3(0.29,0.285,0.27)*(0.5+0.5*k);}
  vec3 palCtxWall(float k,float h){return mix(vec3(0.34,0.31,0.27),vec3(0.56,0.55,0.52),k);}
  vec3 palStreetLamp(vec2 p){return hkStreet(p);}
  const float CTX_NIGHT = 0.87;
  const vec3 WATER_BODY = vec3(0.017,0.045,0.043);
  float palFetchWind(float speed){return min(speed,7.);}
  ${SHORELINE}
  float hkCrest = 0.; // the chop's height here, for the light it mirrors
  float hkWild = 0.; // how much of this is forest
  float depthless(vec2 q) { return vnoise(q/31.+5.); }
  // Subtropical forest seen from a kilometre: crowns eight to fifteen metres across, touching, as a rough skin over the hill.
  // (The terrain is already the height of the treetops: docs/hong-kong/rendering-research.md.)
  float crowns(vec2 p,float px) {
    float a = vnoise(p/11.), b = vnoise(p/5.3+7.);
    return 5.*a*(1.-smoothstep(4.,11.,px))+2.4*b*(1.-smoothstep(2.,5.,px));
  }
  void palLand(inout vec3 c,inout float r,vec2 world,float open,float soft,float wet) {
    vec2 p = vModel.xz;
    float road = smoothstep(0.39,0.61,texture2D(uGround,(p+uHalf)/(2.*uHalf)).b)*onTop;
    float slope = max(smoothstep(0.012,0.06,1.-shoreN.y),smoothstep(70.,130.,vModel.y));
    float wild = max(slope,soft*smoothstep(18.,45.,vModel.y))*(1.-road)*(1.-waterF);
    hkWild = wild;
    if(wild>0.01) {
      float px = length(fwidth(p)), e = max(1.5,px);
      float h = crowns(p,px);
      vec2 g = vec2(crowns(p+vec2(e,0.),px),crowns(p+vec2(0.,e),px))-h;
      shoreN = normalize(shoreN+wild*0.8*vec3(-g.x,0.,-g.y)/e);
      float broad = vnoise(p/140.+3.)*0.6+vnoise(p/47.)*0.4;
      vec3 leaf = mix(vec3(0.021,0.041,0.017),vec3(0.05,0.073,0.028),smoothstep(0.25,0.8,broad));
      // Paler crowns here and there, and dark gaps between them.
      leaf = mix(leaf,vec3(0.085,0.098,0.045),0.5*smoothstep(0.7,0.92,vnoise(p/9.+31.)));
      // (Leaves shade leaves: from afar a wood is about half as bright as any leaf of it.)
      leaf *= mix(0.55,0.25+0.09*h,1.-smoothstep(4.,12.,px));
      // Against the light a wood shows the shaded side of every crown.
      vec3 to = normalize(vWorld-cameraPosition);
      leaf *= mix(1.,0.16,smoothstep(0.1,0.62,dot(to,uSunDirW)));
      c = mix(c,leaf,wild);
      r = mix(r,0.95,wild);
    }
    c = mix(c,vec3(0.066,0.067,0.07),road*(1.-0.6*soft));
    // The seawall's coping, inside the mapped water line.
    float coping = smoothstep(0.02,0.16,groundMap.g)*onTop*(1.-smoothstep(6.,9.,vModel.y));
    c = mix(c,vec3(0.27,0.26,0.24)*(0.85+0.3*vnoise(p/2.3)),coping*0.8);
  }
`

// Seen from 300 m up the harbour has no even wave train: wakes from every side cross the wind's own chop and leave short
// crests of all lengths. These replace the shared sinusoids, whose ranks drew stripes across the whole of the water.
const swell = `
      wvn = vec3(0.,1.,0.);
      vec2 long_ = run+9.*vec2(lanes,depthless(q));
      for(int i=0;i<2;i++) {
        float f = i==0?0.024:0.058;
        float keep = 1.-smoothstep(0.16,0.5,foot*f);
        float turn = float(i)*0.9-0.5;
        vec2 s = mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*long_*f*vec2(1.5,0.62)-uTime*vec2(0.09,0.02)*float(i+1);
        tilt += keep*(vec2(vnoise(s),vnoise(s.yx+11.+float(i)*7.))-0.5)*(0.024+0.024*gust);
      }
      // The chop itself, whose crests lie across the wind: as fine as the picture can hold at every distance, two sizes mixed.
      float level = log2(max(1.,foot*1.1));
      for(int i=0;i<2;i++) {
        float o = 1.25*exp2(floor(level)+float(i));
        vec2 s = vec2(run.x-uTime*0.9,run.y)/vec2(o,o*1.9)+2.*vnoise(q/(o*11.));
        // (Two lattices turned against each other: one alone shows its squares.)
        float crest = 0.58*vnoise(s)+0.58*vnoise(mat2(0.92,0.39,-0.39,0.92)*s*1.37+9.)+0.4*vnoise(mat2(0.88,-0.47,0.47,0.88)*s*2.6+5.)-0.78;
        crest *= (i==0 ? 1.-fract(level) : fract(level))*(0.35+0.9*ruffled);
        tilt.x += crest*(0.09+0.12*gust);
        hkCrest += crest;
      }`
// Backlit at midday the glitter is thousands of separate flashes, not a white sheet (docs/hong-kong/reference.md, the
// panorama from Kowloon): one facet to a cell a few pixels wide, most of them faint and a few bright, each for a second or so. Two
// sizes of cell are mixed as the distance doubles. Their mean over the water is the even sheet's.
const glint = /* glsl */ `
    // Leaves face every way and shade each other: a hillside of them has no sheen of its own, wet or dry, however low the lens.
    if(waterF<0.5) { reflectedLight.indirectSpecular *= 1.-0.85*hkWild; reflectedLight.directSpecular *= 1.-0.85*hkWild; }
    // Crest by crest the water mirrors the pale sky low down or the deep sky overhead; below a pixel only the contrast is left.
    if(waterF>0.5) reflectedLight.indirectSpecular *= clamp(1.+hkCrest*(0.9+0.9*min(1.,uWindSpeed/7.)),0.35,2.2);
    // Silty water glows with the light that got in beside a shadow: it is greener there, not black.
    if(waterF>0.5) reflectedLight.directDiffuse = max(reflectedLight.directDiffuse,BRDF_Lambert(material.diffuseContribution)*uSunIll*max(0.,uSunDirW.y)*sunVis*0.55);
    if(waterF>0.5 && uSunIll.r>1e-4) {
      vec2 q = vWorld.xz-uOrigin.xz;
      vec2 fwd = normalize(vWorld.xz-cameraPosition.xz);
      vec2 at = vec2(dot(q,vec2(-fwd.y,fwd.x)),dot(q,fwd));
      vec2 px = max(vec2(fwidth(at.x),fwidth(at.y)),vec2(1e-3));
      float level = log2(max(1.,px.y*1.7));
      // The brighter the even sheet would be, the more facets flash; each is as bright as the next.
      float even = dot(reflectedLight.directSpecular,vec3(0.3333))*5./uSpecMax;
      float share = 0.62*(1.-exp(-even*0.5));
      float flash = 0.;
      for(int i=0;i<2;i++) {
        float o = exp2(floor(level)+float(i));
        vec2 size = vec2(0.62*o,o);
        size.x = max(size.x,2.*px.x);
        vec2 c = at/size, id = floor(c);
        float h = hash21(id+float(i)*19.+floor(level)*7.);
        float beat = fract(h*37.+uTime*(0.16+0.2*h));
        float on = step(1.-share,hash21(id*1.7+h))*(0.1+2.4*pow(fract(h*53.),3.))*smoothstep(0.,0.2,beat)*smoothstep(0.62,0.4,beat);
        vec2 d = (fract(c)-0.5-0.24*(vec2(h,fract(h*91.))-0.5))*size/max(size*0.15,px*0.55);
        flash += (i==0 ? 1.-fract(level) : fract(level))*on*exp(-dot(d,d));
      }
      float a = vnoise(vec2(at.x/7.+17.,at.y/4.3+uTime*0.3));
      float sheet = 0.3+0.7*a*a*2.4;
      reflectedLight.directSpecular *= mix(sheet,0.2+7.*flash/max(even,0.05),smoothstep(0.1,0.34,uSunDirW.y));
    }`

export const HONG_KONG = {
  light,
  detail,
  facade: facade + marks,
  ground,
  storey: '3.2',
  select: `
  #ifdef CITY_PLAIN
    fm = hkFacade(pc,nWorld,vBake.y,vTop);
  #else
    fm = hkMark(pc,nWorld,vBake.y);
  #endif`,
  afterNight: '',
  relief: ['30.0', 28],
  slope: '',
  facing: 'if(ctxWall<0.5) nW = normalize(mix(shoreN, wvn, water));',
  country: 'mix(landC,street,closeIn)',
  wet: SYDNEY.wet,
  glint,
  banks: '// (waterfront.js)\n',
  waves: harbourWaves(FERRIES, { swell, arms: '0.42*smoothstep(0.3,0.8,vnoise(q*0.13-dir*uTime*0.4)+0.15)', shoal: 'vec3(0.022,0.05,0.044)', mottle: ['vec3(0.84,0.9,0.98)', 'vec3(1.1,1.08,1.0)'] }),
  wakes,
}
