// Sydney's surfaces: the harbour city's facades, its sandstone and bush, and the harbour itself
// (docs/sydney/rendering-research.md). The landmarks are geometry: opera.js, harbourBridge.js.
import { FLEET } from './fleet.js'

const N = FLEET.length
const list = (key) => `float[${N}](${FLEET.map((b) => b[key].toFixed(1)).join(',')})`

export const SYDNEY = {
  select: 'fm = harbourFacade(pc,nWorld,vBake.y,vTop);',
  afterNight: '',
  relief: ['30.0', 32],
  facade: /* glsl */ `
    // Five kinds of Sydney tower: blue-green curtain wall, pale vertical fins, white banded floors, bronze
    // glass, and the concrete of the older offices. One pane differs little from the next: what varies across
    // a glass wall is what it reflects, so the tone moves in broad, soft panels.
    Mat harbourTower(vec3 p, float u, float seed, float k, float h) {
      float kind = fract(seed*7.31)*5.;
      vec2 bay = vec2(u/1.5,p.y/3.9);
      vec2 px = fwidth(bay);
      float floors = pulse(bay.y,px.y,0.24);
      float fins = pulse(bay.x,px.x,0.1);
      float rise = clamp(p.y/max(h,1.),0.,1.);
      float broad = vnoise(vec2(u/13.,p.y/34.)+seed*31.);
      vec3 tint = vec3(0.021,0.041,0.05);
      float f0 = 0.12;
      vec3 frame = vec3(0.34,0.37,0.38);
      float solid = max(floors*0.34,fins*0.5);
      if(kind<1.6) { tint = mix(vec3(0.017,0.038,0.052),vec3(0.03,0.05,0.05),k); f0 = 0.15; }
      else if(kind<2.5) { // fins the height of the tower
        frame = mix(vec3(0.62,0.6,0.55),vec3(0.46,0.47,0.46),k);
        solid = max(pulse(u/3.1,fwidth(u/3.1),0.34),floors*0.3);
      } else if(kind<3.4) { // white spandrels, ribbon windows
        frame = mix(vec3(0.71,0.7,0.66),vec3(0.55,0.53,0.48),k);
        solid = pulse(bay.y,px.y,0.43);
      } else if(kind<4.1) { tint = vec3(0.045,0.034,0.024); frame = vec3(0.12,0.095,0.075); f0 = 0.1; }
      else { // a concrete frame, square windows
        frame = mix(vec3(0.43,0.39,0.33),vec3(0.58,0.55,0.49),k);
        solid = 1.-(1.-pulse(u/2.7,fwidth(u/2.7),0.36))*(1.-pulse(bay.y,px.y,0.4));
      }
      // Plant floors: a louvred band near the top and at mid height.
      float plant = step(abs(p.y-h+7.),2.6)+step(abs(p.y-h*0.52),2.)*step(90.,h);
      float pane = mix(0.5,hash21(floor(bay*vec2(0.5,1.))+seed*7.),1.-smoothstep(0.25,0.8,max(px.x*0.5,px.y)));
      tint *= (0.75+0.5*broad)*(0.88+0.24*pane)*mix(0.8,1.15,rise);
      Mat glass = glassOf(tint,f0*(0.82+0.36*broad),0.07);
      Mat face = Mat(frame*(0.93+0.14*broad),0.55,0.,0.3);
      face = mixMat(face,Mat(vec3(0.13,0.135,0.14),0.7,0.2,0.3),clamp(plant,0.,1.));
      return mixMat(glass,face,clamp(max(solid,plant),0.,1.));
    }
    Mat harbourFacade(vec3 p, vec3 n, float seed, float h) {
      float k = fract(seed*43.52), k2 = fract(seed*17.9);
      float weathering = vnoise(p.xz/5.2+p.y/16.);
      bool rocks = vLandmark==1; // the classifier's old stone quarter
      if(vBake.z<0.25) return Mat(vec3(0.3,0.275,0.24)*(0.85+0.3*weathering),0.75,0.,0.52); // bridges, quays
      if(abs(n.y)>0.55) {
        // Terracotta and slate over the old quarters and the north shore's houses; pale membrane, gravel
        // and weathered concrete on everything taller.
        vec3 tile = mix(vec3(0.26,0.085,0.045),vec3(0.42,0.2,0.12),k);
        vec3 flatRoof = mix(vec3(0.2,0.205,0.21),vec3(0.52,0.505,0.47),k2);
        bool pitched = h<15. && (rocks || k<0.55);
        vec3 roof = pitched ? mix(tile,vec3(0.13,0.135,0.145),step(0.78,k2)) : flatRoof;
        if(!pitched) roof *= 0.82+0.3*step(0.55,vnoise(p.xz/4.3+seed*9.));
        return Mat(roof*(0.82+0.32*weathering),0.82,0.,0.5);
      }
      float u = dot(p.xz,normalize(vec2(-n.z,n.x)+1e-6));
      if(h>46. && vKind.x>0.5) return harbourTower(p,u,seed,k,h);
      vec2 bay = vec2(u/(rocks?3.4:3.1)+seed*5.,p.y/(rocks?3.9:3.15));
      vec2 px = fwidth(bay);
      vec3 wall;
      float window, shade = 1.;
      if(rocks) {
        // Dressed Hawkesbury sandstone, courses and deep little windows; some brick stores.
        wall = k<0.62 ? mix(vec3(0.5,0.36,0.215),vec3(0.64,0.5,0.335),k2) : mix(vec3(0.27,0.115,0.07),vec3(0.4,0.22,0.14),k2);
        wall *= 0.9+0.16*pulse(p.y/0.46,fwidth(p.y/0.46),0.82);
        window = pulse(bay.x,px.x,0.36)*pulse(bay.y-0.2,px.y,0.5);
      } else if(h>13. && vKind.x<0.5) {
        // Harbour flats: pale render, long balconies with a dark recess behind each rail.
        wall = k<0.2 ? vec3(0.36,0.2,0.14) : mix(vec3(0.66,0.63,0.57),vec3(0.5,0.45,0.38),k2);
        float slab = pulse(bay.y,px.y,0.3);
        window = (1.-slab)*pulse(bay.x,px.x,0.8);
        shade = 0.82+0.3*slab;
      } else {
        wall = k<0.3 ? mix(vec3(0.32,0.16,0.1),vec3(0.42,0.27,0.18),k2) : mix(vec3(0.45,0.42,0.37),vec3(0.71,0.69,0.63),k2);
        window = pulse(bay.x,px.x,0.5)*pulse(bay.y-0.18,px.y,0.46);
      }
      wall *= shade*(0.88+0.2*weathering);
      vec3 pane = vec3(0.035,0.043,0.046)*(0.7+0.6*mix(0.5,hash21(floor(bay)),1.-smoothstep(0.3,0.9,max(px.x,px.y))));
      return mixMat(Mat(wall,0.8,0.,0.5),glassOf(pane,0.07,0.1),window);
    }
  `,
  ground: /* glsl */ `
    uniform vec4 uWakes[${N}];
    vec3 shoreN; // the land's own slope
    // Grey asphalt and concrete in town; the warm granite setts of the quays where it lies open.
    vec3 palPaving(float open,float grain){return mix(vec3(0.085,0.084,0.083),vec3(0.285,0.255,0.222),smoothstep(0.45,0.98,open))*(0.86+grain*0.26);}
    vec3 palGrass(vec2 p){return mix(vec3(0.088,0.128,0.04),vec3(0.135,0.15,0.062),vnoise(p/23.))*(0.8+0.36*vnoise(p/7.));}
    vec3 palCanopy(vec2 p){return vec3(0.035,0.066,0.032)*(0.62+0.75*vnoise(p/5.));}
    vec3 palCtxStreet(float c){return mix(vec3(0.11,0.125,0.085),vec3(0.14,0.143,0.145),c)*(1.-0.35*c);}
    vec3 palCtxRoof(float k,float h){return k<0.42?mix(vec3(0.2,0.085,0.05),vec3(0.3,0.15,0.095),k*2.3):vec3(0.42,0.41,0.385)*(0.45+0.6*k);}
    vec3 palCtxWall(float k,float h){return mix(vec3(0.3,0.23,0.18),vec3(0.62,0.6,0.54),k);}
    vec3 palStreetLamp(vec2 p){return quayStreet(p);}
    const float CTX_NIGHT = 0.87;
    const vec3 WATER_BODY = vec3(0.0135,0.077,0.096);
    float palFetchWind(float speed){return min(speed,8.);}
    // The water line at the half-covered texel, one pixel wide, instead of four metres of blur.
    float shoreline(float g){float w=clamp(fwidth(g)*0.8,0.015,0.5);return smoothstep(0.5-w,0.5+w,g);}
    void palLand(inout vec3 c,inout float r,vec2 p,float open,float soft,float wet) {
      vec2 uv = (p-uOrigin.xz+uHalf)/(2.*uHalf);
      float road = smoothstep(0.39,0.61,texture2D(uGround,uv).b)*onTop;
      c = mix(c,vec3(0.07,0.072,0.076),road*(1.-0.6*soft));
      // Where the ground falls away: banded sandstone, with bush holding on between the ledges.
      float steep = smoothstep(0.06,0.2,1.-shoreN.y)*onTop*(1.-road);
      vec3 rock = mix(vec3(0.21,0.145,0.085),vec3(0.4,0.3,0.185),vnoise(vec2(p.x+p.y,vModel.y*9.)/7.));
      c = mix(c,mix(rock,vec3(0.04,0.066,0.032),smoothstep(0.32,0.56,vnoise(p/9.))),steep*0.88);
      // The coping of the seawall: pale stone along the top, inside the mapped water line.
      float coping = smoothstep(0.02,0.16,groundMap.g)*onTop*(1.-smoothstep(2.5,6.,vModel.y));
      c = mix(c,vec3(0.34,0.295,0.235)*(0.85+0.3*vnoise(p/2.3)),coping*0.85);
    }
  `,
  // The harbour. Wind lanes hundreds of metres long set how ruffled each stretch is; three scales of chop
  // ride on the shared wave train, each leaving the picture as it drops below a pixel.
  waves: /* glsl */ `
    if (water>0.1) {
      vec2 q = vModel.xz;
      float foot = length(fwidth(q));
      vec2 across = vec2(-uWind.y,uWind.x);
      vec2 run = vec2(dot(q,uWind),dot(q,across))-vec2(uTime*0.55,0.);
      float gust = min(1.,uWindSpeed/9.);
      float lanes = vnoise(run*vec2(0.0035,0.013)+2.*vnoise(q*0.0045))*0.62+vnoise(run*vec2(0.011,0.027)+7.)*0.38;
      float ruffled = smoothstep(0.28,0.72,lanes);
      vec2 tilt = vec2(0.);
      float folded = 0.;
      for(int i=0;i<3;i++) {
        float f = i==0?0.17:i==1?0.43:1.05;
        float keep = 1.-smoothstep(0.3,0.75,foot*f);
        vec2 s = run*f*vec2(1.35,0.8)-uTime*vec2(0.34,0.05)*float(i+1);
        tilt += keep*(vec2(vnoise(s),vnoise(s.yx*1.13+19.+float(i)*5.))-0.5);
        folded += 1.-keep;
      }
      tilt *= (0.05+0.085*gust)*(0.45+0.95*ruffled);
      // Rain: rings too small to see one by one, a fast fine stipple close to.
      float ring = vnoise(q*2.6+uTime*vec2(2.3,-1.7))-0.5;
      tilt += uWetness*ring*0.12*(1.-smoothstep(0.2,0.8,foot*2.6));
      wvn = normalize(wvn+vec3(tilt.x*uWind.x+tilt.y*across.x,0.,tilt.x*uWind.y+tilt.y*across.y));
      // Clear harbour over sand and weed: greener towards the shore, deep blue-green in the channel.
      float shoal = onTop*(1.-smoothstep(0.82,1.,textureLod(uGround,clamp(plinthUv,0.,1.),4.).g));
      float depthMottle = vnoise(q/210.+3.);
      waterC *= mix(vec3(0.72,0.8,1.02),vec3(1.2,1.26,1.),smoothstep(0.2,0.8,depthMottle));
      waterC = mix(waterC,vec3(0.016,0.07,0.066),0.55*shoal);
      waterC *= mix(0.86,1.14,ruffled);
      // Facets leaning to the lens show the body, those leaning away the sky.
      vec3 look = normalize(cameraPosition-vWorld);
      waterC *= clamp(1.+4.2*dot(wvn.xz,look.xz),0.62,1.5);
      waveRough *= mix(0.62,1.04,ruffled)*(0.85+0.12*folded)+0.3*uWetness;
      // The seawall's foot: wet, dark stone and no open sky.
      waterC *= mix(0.5,1.,smoothstep(0.55,0.98,groundMap.g));
      const float HALF[${N}] = ${list('half')};
      const float BEAM[${N}] = ${list('beam')};
      for(int i=0;i<${N};i++) {
        vec4 boat = uWakes[i];
        float way = length(boat.zw);
        if(way<0.02) continue;
        vec2 rel = q-boat.xy;
        vec2 dir = boat.zw/way;
        float back = -dot(rel,dir);
        float side = abs(dot(rel,vec2(-dir.y,dir.x)));
        if(back<-HALF[i] || back>HALF[i]*9.+60. || side>HALF[i]*2.6+22.) continue;
        float b = BEAM[i], aft = back-HALF[i];
        float reach = HALF[i]*2.2+24.;
        // Churned water straight behind, and the bow wave's two arms opening at a narrow angle.
        float churn = exp(-pow(side/(b*0.9+0.035*max(aft,0.)),2.))*smoothstep(-2.,3.,aft)*exp(-max(aft,0.)/reach);
        float arm = back+HALF[i]*0.8;
        float gap = abs(side-b*0.8-0.2*max(arm,0.));
        float arms = exp(-gap/(0.5+0.011*max(arm,0.)))*smoothstep(0.,6.,arm)*exp(-max(arm,0.)/(reach*1.15));
        float froth = 0.35+0.9*vnoise(q*1.1+dir*uTime)*vnoise(q*0.37);
        float foam = way*froth*(churn*0.85+arms*0.7);
        waterC = mix(waterC,vec3(0.6,0.66,0.67),clamp(foam,0.,0.8));
        waveRough += 0.3*foam;
      }
    }`,
  reflection: '',
}
