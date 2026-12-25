import { LAND_GLSL, LIGHTS, POOLS } from './cityLight.js'
import { minarets } from './minarets.js'

const f = (v) => v.toFixed(3)
const { lamps: MAP, relief, tower } = LIGHTS.mecca

// The lamps' light (haram.js), on the ground up to the arcades' height and, from the alpha, on the mosque's roofs and up
// its minarets.
const light = /* glsl */ `
  const vec3 MINARETS[${minarets.length}] = vec3[](${minarets.map(([x, z, h = 89]) => `vec3(${f(x)},${f(z)},${f(h)})`).join(',')});
  uniform sampler2D uPool;
  ${LAND_GLSL(relief)}
  vec4 lampField(vec2 q,float lod) {
    vec4 t = textureLod(uPool,(q-vec2(${f(MAP.x)},${f(MAP.z)}))/${f(MAP.span)},lod);
    return t*t*${f(POOLS)};
  }
  // Up a shaft from the lamps of the gallery below: bright at the foot of each tier, dim under the next. (The galleries'
  // heights are \`minaret\`'s in precinct.js; the four outer minarets are 139 m, the others 89.)
  float upMinaret(vec2 q,float up) {
    float s = up*98./(q.y<-200.||q.x<-300.?139.:89.);
    float foot = s>81.?81.:s>68.?68.:s>52.?52.:35.;
    return .1+.5*exp((foot-s)/5.);
  }
  vec3 pool(vec3 p) {
    vec4 t = lampField(p.xz,0.);
    float up = nyUp(p);
    float roof = smoothstep(17.,21.3,up);
    return t.rgb*(1.-smoothstep(9.,26.,up))*(1.-roof)
      + vec3(1.,.95,.86)*t.a*roof*mix(1.,upMinaret(p.xz,up),smoothstep(38.,43.,up))*(1.-smoothstep(125.,150.,up));
  }
  // What a wet roof mirrors after dark: the lit minarets and the clock. The screen's reflections are the ground's alone. A film
  // of water draws them out along the sight line, several times farther than across it. (No roof stands high enough to hide them.)
  vec3 wetMirror(vec3 p,vec3 v) {
    vec2 h = -v.xz/max(1e-4,length(v.xz));
    float rise = v.y/max(1e-4,length(v.xz));
    float sum = 0.;
    for(int i=0;i<${minarets.length};i++) {
      vec3 m = MINARETS[i];
      vec2 d = m.xy-p.xz;
      float far = dot(d,h);
      if(far<2.) continue;
      float wide = 3.6+.05*far, y = p.y+far*rise;
      float off = (d.x*h.y-d.y*h.x)/wide;
      sum += 3.6/wide*exp(-off*off)*(1.-smoothstep(.62*m.z,1.1*m.z,y));
    }
    vec2 d = vec2(${f(tower.points[0][0])},${f(tower.points[0][2])})-p.xz;
    float far = max(1.,dot(d,h));
    vec2 off = vec2(d.x*h.y-d.y*h.x,(p.y+far*rise-${f(tower.points[0][1])})/3.)/(21.+.03*far);
    float fresnel = .03+.97*pow(1.-clamp(v.y,0.,1.),5.);
    return fresnel*(vec3(.62,.58,.5)*sum+vec3(.12,1.5,.66)*exp(-dot(off,off)));
  }
  // White from the mosque's own marble, amber out in the town.
  vec3 haramGlow(vec2 q) {
    return mix(vec3(1.,.95,.86),vec3(1.,.68,.38),smoothstep(260.,520.,length(q+vec2(90.,90.))));
  }
`

// What stands on a piece of the precinct: the paint that stood in for the light round it gives way to that light. Bulbs,
// windows, the clock and what is green keep theirs, and the clock's own frame its floodlight.
const detail = () => /* glsl */ `
  #ifndef KIT_LAMP
    #define KIT_LAMP vLamp
  #endif
  vec3 lamp = KIT_LAMP;
  float most = max(lamp.r,max(lamp.g,lamp.b));
  float keep = smoothstep(.8,1.2,most);
  keep = max(keep,smoothstep(1.02,1.12,lamp.g/max(lamp.r,1e-4)));
  keep = max(keep,.55*smoothstep(400.,428.,nyP.y));
  #ifdef KIT_OWN
    keep = max(keep,KIT_OWN);
  #endif
  // A minaret's ring of lamps is a wide band, and seen from above mostly the marble beside them.
  if(vLamp.r>3. && nyP.y>30.) lamp *= .3;
  // (Through a louvre: the hall below, lit here and dim there.)
  if(vLamp.r<0.) { lamp = -vLamp*(.25+1.5*cNoise(nyP.xz/23.)); keep = 1.; }
  totalEmissiveRadiance = uNight*lamp*keep;
  if(uNight>.004 && uWetness>.02 && nyN.y>.98 && fwidth(nyN.x)+fwidth(nyN.z)<1e-4) {
    float pond = smoothstep(.3,.72,cNoise(nyP.xz/9.)*.7+cNoise(nyP.xz/2.7)*.3);
    totalEmissiveRadiance += uNight*uWetness*(1.-uSnow)*(.3+.75*pond)*wetMirror(nyP,normalize(cameraPosition-vPiece-uOrigin));
  }
  reflectedLight.indirectDiffuse += BRDF_Lambert(material.diffuseContribution)*uNight*nyLamps(nyP,nyN)*haramGlow(nyP.xz);`

// Rain on marble and paving at night: the lamps drawn out toward the lens in the film of water.
const wet = /* glsl */ `
  if(uNight>0.004 && uWetness>0.02 && onTop>0.5 && water<0.5) {
    vec2 q = vModel.xz;
    vec2 fwd = normalize(vWorld.xz-cameraPosition.xz);
    #ifdef NY_LITE
    vec3 lamps = lampField(q+fwd*17.,1.).rgb*1.25;
    #else
    vec3 lamps = max(lampField(q+fwd*9.,0.).rgb,lampField(q+fwd*24.,0.).rgb);
    #endif
    float broken = vnoise(vec2(dot(q,fwd)/11.,dot(q,vec2(-fwd.y,fwd.x))/1.9));
    totalEmissiveRadiance += uNight*uWetness*(1.-uSnow)*(1.-max(green,trees))*(1.-courtF)*lamps*(0.02+0.3*broken*broken);
  }
`

// Local metres, including the court. Its surface stays in the ground pass so
// wet slabs can reflect the architecture in the buildings buffer.
export const MECCA = {
  relief: ['30.0', 24],
  slope: 'rockNormal=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix));',
  facing: 'if(ctxWall<0.5) nW = rockNormal;',
  // Bare hillside between the blocks of the country round the model.
  country: 'mix(mix(landC,street,closeIn), grassC, hc.b)',
  light,
  detail,
  wet,
  banks: '//\n',
  // The Kaaba, the Hijr's wall and the shrine stand on the slabs and hide the sky from them.
  // Broken rock shows a lens that looks into the sun mostly its own shadows, and no sheen (Oren and Nayar, "Generalization of
  // Lambert's reflectance model", 1994).
  seen: `nySeen *= courtSeen;
    reflectedLight.directSpecular *= 1.0-0.9*rockF;
    reflectedLight.directDiffuse *= mix(1.0, 0.8+0.3*dot(normalize(cameraPosition.xz-vWorld.xz), normalize(uSunDirW.xz+1e-5)), rockF*(1.0-smoothstep(0.7,0.95,uSunDirW.y)));
    reflectedLight.indirectDiffuse += BRDF_Lambert(material.diffuseContribution)*uNight*nyLamps(nyP,nyN)*haramGlow(nyP.xz)*(1.0-waterF);`,
  afterNight: '',
  select: 'fm = valleyWall(pc,nWorld,vBake.y);',
  facade: /* glsl */ `
    Mat valleyWall(vec3 p,vec3 n,float seed) {
      float k=fract(seed*43.91);
      vec3 stone=mix(vec3(.27,.20,.14),vec3(.64,.56,.45),k);
      float soot=vnoise(p.xz/7.+p.y*.016);
      if(abs(n.y)>.5) return Mat(mix(stone,vec3(.31,.29,.26),.52)*(.74+.37*soot),.84,0.,.4);
      float along=dot(p.xz,normalize(vec2(-n.z,n.x)));
      vec2 q=vec2(along/3.1,p.y/3.65), w=fwidth(q);
      float rib=pulse(q.x/3.,w.x/3.,.12);
      float parapet=pulse(q.y,w.y,.16);
      float frame=max(pulse(q.x,w.x,.24+.29*seed),pulse(q.y,w.y,.27+.24*k));
      vec3 facade=stone*(.83+.22*soot+.23*rib-.19*parapet);
      vec3 pane=mix(vec3(.018,.034,.041),vec3(.079,.113,.116),fract(seed*19.));
      return mixMat(glassOf(pane,.13,.11),Mat(facade,.68,0.,.4),max(frame,rib));
    }
  `,
  ground: /* glsl */ `
    vec3 rockNormal;
    float courtSeen = 1.;
    float courtF = 0.;
    float rockF = 0.;
    vec3 palPaving(float k,float g){return mix(vec3(.065,.059,.053),vec3(.28,.235,.19),k)*(.78+.36*g);}
    vec3 palGrass(vec2 p){return vec3(.11,.127,.052);}
    vec3 palCanopy(vec2 p){return vec3(.04,.072,.035);}
    vec3 palCtxStreet(float k){return vec3(.14,.119,.106);}
    vec3 palCtxRoof(float k,float h){return mix(vec3(.18,.15,.13),vec3(.46,.41,.36),k);}
    vec3 palCtxWall(float k,float h){return mix(vec3(.27,.23,.2),vec3(.55,.48,.4),k);}
    vec3 palStreetLamp(vec2 p){return valleyLamp(p);}
    const float CTX_NIGHT=.68;
    const vec3 WATER_BODY=vec3(.027,.073,.072);
    float palFetchWind(float speed){return min(speed,4.);}
    // Weathered granite: ridged noise in three sizes, each gone before it is finer than two pixels.
    float crag(vec2 p,float px) {
      // (Rounded crests: a crease lit on one side only runs over the slope like a zebra's stripe.)
      vec2 n=2.*vec2(vnoise(p/46.+.35*vnoise(p/19.)),vnoise(p/17.+9.))-1.;
      n=1.-sqrt(n*n+.05);
      float h=11.*n.x+4.8*n.y*(1.-smoothstep(4.,9.,px));
      #ifndef NY_LITE
        float c=2.*vnoise(p/5.7+31.)-1.;
        h+=1.9*(1.-sqrt(c*c+.05))*(1.-smoothstep(1.4,3.2,px));
      #endif
      return h;
    }
    void palLand(inout vec3 c,inout float r,vec2 world,float open,float soft,float wet) {
      vec2 p=vModel.xz;
      float road=smoothstep(.38,.61,texture2D(uGround,(p+uHalf)/(2.*uHalf)).b)*onTop;
      float slope=smoothstep(.015,.075,1.-rockNormal.y);
      float rock=max(slope,smoothstep(20.,85.,vModel.y));
      vec2 strata=vec2(dot(p,vec2(.53,.82)),vModel.y*2.+p.x*.21);
      float k=.55*vnoise(strata/55.)+.3*vnoise(strata/13.)+.15*vnoise(strata/3.);
      float seam=vnoise(strata/7.+k*3.);
      rockF=rock;
      if(rock>.01) {
        float px=length(fwidth(p));
        float e=max(1.2,px);
        float h=crag(p,px);
        vec2 g=vec2(crag(p+vec2(e,0.),px),crag(p+vec2(0.,e),px))-h;
        rockNormal=normalize(rockNormal+rock*vec3(-g.x,0.,-g.y)/e);
        // Gullies see less of the sky.
        courtSeen=mix(1.,.45+.55*smoothstep(2.,12.,h),rock);
        k=clamp(1.4*k-.21+.32*(seam-.5)+.025*(h-8.),0.,1.);
      }
      vec3 ridge=mix(vec3(.062,.052,.046),vec3(.235,.18,.133),k);
      c=mix(mix(c,ridge,rock),vec3(.062,.058,.054),road);
    }
  `,
  marble: /* glsl */ `
    // Water runs off a slope: wet rock is darker, and never a mirror.
    landR=mix(landR,.72,rockF*uWetness);
    landR=max(landR,.24*uWetness);
    // Broad forecourts around the galleries, with large cut stone modules.
    vec2 apron=abs(vModel.xz+vec2(72.,34.));
    if(max(apron.x/363.,apron.y/282.)<1. && abs(vModel.y)<12.) {
      vec2 paving=vModel.xz/7.;
      float trim=max(pulse(paving.x,fwidth(paving.x),.045),pulse(paving.y,fwidth(paving.y),.045));
      landC=mix(vec3(.47,.43,.37),vec3(.33,.29,.23),trim);
    }
    vec2 court=vModel.xz+vec2(1.8,2.9);
    if(length(court)<124.) {
      vec2 slab=mat2(.835,.55,-.55,.835)*court;
      vec2 tile=slab/vec2(1.2,.8);
      vec2 fw=fwidth(tile);
      float grout=max(pulse(tile.x,fw.x,.019),pulse(tile.y,fw.y,.026));
      float grainStone=vnoise(slab*.55)+.45*vnoise(slab*2.7);
      float panel=mix(hash21(floor(tile)),.5,smoothstep(.5,1.2,length(fw)));

      float contact=length(max(abs(slab)-vec2(5.15,6.08),0.));
      float shade=.27+.73*smoothstep(.0,2.5,contact);
      float hijr=abs(length(slab-vec2(0.,-8.2))-5.65);
      shade*=mix(1.,.54+.46*smoothstep(0.,1.45,hijr),step(slab.y,-8.2));
      shade*=.56+.44*smoothstep(.28,1.3,length(vModel.xz-vec2(10.9,-9.8)));
      courtSeen=shade;
      courtF=1.;
      float polish=.85+.08*grainStone+.095*panel-.25*grout;
      landC=vec3(.71,.70,.66)*polish;
      landR=mix(.38,.095,uWetness)+.05*grainStone;
    }
  `,
}
