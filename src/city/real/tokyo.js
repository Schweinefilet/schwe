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
    if(tower) base = Mat(vec3(0.4,0.44,0.46),0.38,0.47,0.12);
    Mat pane = glassOf(tint+vec3(0.2,0.19,0.17)*shade,tower?0.126:0.065,0.12);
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
  const vec3 WATER_BODY = vec3(0.044,0.074,0.068);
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
export const TOKYO = {
  facade,
  ground,
  relief: ['30.0', 36],
  select: 'fm = tokyoSurface(pc,nWorld,vBake.y,vTop,vLandmark);',
  afterNight: '',
  reflection: /* glsl */ `
    if(water>0.1 && uSsr<0.5) {
      // Without the reflection buffer use local slopes to break up the sky.
      float ripple = clamp(0.85+3.5*wvn.z+2.9*wvn.x,0.48,1.4);
      diffuseColor.rgb *= ripple;
      roughnessFactor *= ripple;
    }
    if(water>0.1 && uNight>0.004) {
      vec2 q = vModel.xz-vec2(-368.,-12.);
      float path = exp(-abs(dot(q,vec2(-0.572,0.82)))*0.035);
      float along = dot(q,vec2(0.82,0.572))+wvn.z*78.;
      float glint = pow(max(0.,cos(along*0.49)),6.)*grain;
      totalEmissiveRadiance += vec3(1.,0.113,0.043)*water*uNight*path*
        (1.-smoothstep(60.,82.,abs(along)))*(0.006+0.55*glint);
      if(uSsr<0.5) {
        vec2 k = vModel.xz-vec2(-506.,191.);
        float crossK = dot(k,vec2(-0.513,0.858));
        float sweep = exp(-abs(crossK)*0.028)*(1.-smoothstep(57.,81.,abs(dot(k,vec2(0.858,0.513)))));
        totalEmissiveRadiance += vec3(0.08,0.32,1.)*water*uNight*sweep*(0.015+glint);
      }
    }`,
}
