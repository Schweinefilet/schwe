import { buildingTops } from './solids.js'
import { KIT_HEADER, KIT_FRAG, KIT_TRAFFIC, KIT_BEGIN, KIT_VERT } from './nightKit.js'

export const meccaTops = (g, m) =>
  buildingTops(g, m, ({ seed }) => ({
    flags: 0,
    kind: [0, 0, (seed * 37) % 251, seed],
  }))

const lamp = /* glsl */ `
  vec3 valleyLamp(vec2 p) {
    return mix(vec3(1.,0.50,0.19),vec3(1.,0.88,0.66),hash21(floor(p/100.)));
  }
`

export const MECCA_NIGHT = {
  plain: 'CITY_PLAIN',
  vert: KIT_VERT,
  begin: KIT_BEGIN,
  frag: /* glsl */ `
    ${KIT_HEADER}
    #define WIN_W 3.1
    #define WIN_H 3.65
    #define HOME_LO vec2(0.16,0.19)
    #define OFFICE_LO HOME_LO
    #define RUN 3.
    vec3 homeLamp(float k,float cool){return mix(vec3(1.,0.51,0.20),vec3(0.92,0.95,1.),k*k);}
    vec3 officeLamp(float k){return homeLamp(k,0.);}
    ${KIT_TRAFFIC}
    ${KIT_FRAG}
    ${lamp}
    vec3 hotelLight(vec3 n){
      if (abs(n.y)>.45 || uNight<.004) return vec3(0.);
      return uNight*kitWindows(n,vBake.y,(.19+uLit*.65)*(.3+vKind.z));
    }
  `,
  night: 'hotelLight(nWorld)',
  street: 'valleyLamp(vModel.xz - uOrigin.xz)',
  plinth: /* glsl */ `
    ${KIT_HEADER}
    varying vec3 vWorld;
    ${lamp}
    vec3 valleyRoad(vec2 p) {
      float mainRoad=smoothstep(.21,.65,texture2D(uGround,(p+uHalf)/(2.*uHalf)).b);
      vec2 off=fract(p/28.)-.5;
      #ifndef PHOTO_GROUND
      if(length(p)<111.) return vec3(.36,.34,.29);
      #endif
      #ifdef PHOTO_GROUND
        // Near the lens the lamps' light is thrown on whatever stands by them (haram.js in real/): only the bulbs are drawn.
        vec2 far=abs(p-vec2(0.,508.));
        float mapped=1.-smoothstep(1280.,1370.,max(far.x,far.y));
        return valleyLamp(p)*mainRoad*mix(.028+.24*exp(-dot(off,off)*26.),.3*exp(-dot(off,off)*170.),mapped);
      #endif
      return valleyLamp(p)*mainRoad*(.028+.24*exp(-dot(off,off)*26.));
    }
  `,
  ground: 'if(uNight>.004) totalEmissiveRadiance += uNight*onTop*valleyRoad(vModel.xz);',
}
