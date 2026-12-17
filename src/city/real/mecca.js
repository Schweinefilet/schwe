// Local metres, including the court. Its surface stays in the ground pass so
// wet slabs can reflect the architecture in the buildings buffer.
export const MECCA = {
  relief: ['30.0', 24],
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
    void palLand(inout vec3 c,inout float r,vec2 world,float open,float soft,float wet) {
      vec2 p=vModel.xz;
      float road=smoothstep(.38,.61,texture2D(uGround,(p+uHalf)/(2.*uHalf)).b)*onTop;
      float slope=smoothstep(.005,.055,1.-rockNormal.y);
      float rock=max(slope,smoothstep(20.,85.,vModel.y));
      vec2 strata=vec2(dot(p,vec2(.53,.82)),vModel.y*2.+p.x*.21);
      float k=.55*vnoise(strata/55.)+.3*vnoise(strata/13.)+.15*vnoise(strata/3.);
      float seam=vnoise(strata/7.+k*3.);
      rockNormal=normalize(rockNormal+rock*vec3(.37*(k-.5),.05,.36*(seam-.5)));
      k=clamp(1.4*k-.21+.32*(seam-.5),0.,1.);
      vec3 ridge=mix(vec3(.059,.043,.04),vec3(.35,.245,.153),k);
      c=mix(mix(c,ridge,rock),vec3(.062,.058,.054),road);
    }
  `,
  marble: /* glsl */ `
    // Broad forecourts around the galleries, with large cut stone modules.
    vec2 apron=abs(vModel.xz+vec2(72.,34.));
    if(max(apron.x/363.,apron.y/282.)<1. && abs(vModel.y)<12.) {
      vec2 paving=vModel.xz/7.;
      float trim=max(pulse(paving.x,fwidth(paving.x),.045),pulse(paving.y,fwidth(paving.y),.045));
      landC=mix(vec3(.47,.43,.37),vec3(.16,.13,.09),trim);
      totalEmissiveRadiance+=uNight*landC*.37;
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
      float polish=(.85+.08*grainStone+.095*panel-.25*grout)*shade;
      landC=vec3(.71,.70,.66)*polish;
      landR=mix(.38,.095,uWetness)+.05*grainStone;
      totalEmissiveRadiance+=uNight*vec3(.78,.76,.72)*polish*(.73+.28*smoothstep(8.,70.,length(court)))*(1.-.28*uWetness);
    }
  `,
}
